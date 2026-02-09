import { CompositeLayer } from '@deck.gl/core';
import { Dataset } from '@oceanum/datamesh';
import { getVariableNames } from './utils/coordinates.js';
import {
  nearestTimeIndex,
  clampLevelIndex,
  indexRange,
  sliceDataset,
} from './utils/dataset-slice.js';
import { getViewportBbox, bboxContained, debounce } from './utils/viewport.js';

const DEFAULT_ERROR_HANDLERS = {
  onMetadataError: (err) => console.warn(`[DatameshLayer] ${err.message}`),
  onChunkError: (err) => console.warn(`[DatameshLayer] ${err.message}`),
  onVariableError: (err) => console.warn(`[DatameshLayer] ${err.message}`),
  onValidationError: (err) =>
    console.error(`[DatameshLayer] ${err.message}`),
};

const defaultProps = {
  serviceUrl: { type: 'string', value: null },
  authHeaders: { type: 'object', value: {} },
  datasource: { type: 'string', value: null },
  instance: { type: 'string', value: null },
  time: { type: 'object', value: null },
  level: { type: 'number', value: 0 },
  colormap: { type: 'object', value: null },
  opacity: { type: 'number', value: 1.0 },
  altitude: { type: 'number', value: 0.0 },
  globalWrap: { type: 'boolean', value: false },
  scale: { type: 'number', value: 1.0 },
  offset: { type: 'number', value: 0.0 },
  pickable: { type: 'boolean', value: false },
  visible: { type: 'boolean', value: true },
  viewportPadding: { type: 'number', value: 0.1 },
  debounceWait: { type: 'number', value: 100 },
  onDataLoad: { type: 'function', value: null },
  onError: { type: 'object', value: null },
};

export default class DatameshBaseLayer extends CompositeLayer {
  static layerName = 'DatameshBaseLayer';
  static defaultProps = defaultProps;

  initializeState() {
    this.setState({
      dataset: null,
      loading: false,
      slicing: false,
      error: null,
      instance: null,
      coordNames: null,
      times: null,
      nlevels: 0,
      lats: null,
      lons: null,
      timeIndex: 0,
      levelIndex: 0,
      latRange: [0, 0],
      lonRange: [0, 0],
      fetchedBbox: null,
      slicedData: null,
      datakeys: null,
    });

    this._debouncedSlice = debounce(
      () => this._requestSlice(),
      this.props.debounceWait,
    );

    this._openDataset();
  }

  updateState({ props, oldProps, changeFlags }) {
    // Rebuild debounce if wait changed
    if (props.debounceWait !== oldProps.debounceWait) {
      this._debouncedSlice.cancel();
      this._debouncedSlice = debounce(
        () => this._requestSlice(),
        props.debounceWait,
      );
    }

    // Re-open dataset if datasource, instance, serviceUrl, or variable props changed
    if (
      props.datasource !== oldProps.datasource ||
      props.instance !== oldProps.instance ||
      props.serviceUrl !== oldProps.serviceUrl ||
      this._variablePropsChanged(props, oldProps)
    ) {
      this._openDataset();
      return;
    }

    // If dataset not loaded yet, nothing else to do
    if (!this.state.dataset) return;

    let needsSlice = false;

    // Time changed
    if (props.time !== oldProps.time && this.state.times) {
      const timeIndex = props.time
        ? nearestTimeIndex(this.state.times, props.time)
        : 0;
      if (timeIndex !== this.state.timeIndex) {
        this.setState({ timeIndex });
        needsSlice = true;
      }
    }

    // Level changed
    if (props.level !== oldProps.level) {
      const levelIndex = clampLevelIndex(props.level || 0, this.state.nlevels);
      if (levelIndex !== this.state.levelIndex) {
        this.setState({ levelIndex });
        needsSlice = true;
      }
    }

    // Viewport changed
    if (changeFlags.viewportChanged && this.context.viewport) {
      const bbox = getViewportBbox(
        this.context.viewport,
        props.viewportPadding,
      );
      if (!bboxContained(bbox, this.state.fetchedBbox)) {
        const lonR = indexRange(this.state.lons, bbox.west, bbox.east);
        const latR = indexRange(this.state.lats, bbox.south, bbox.north);
        this.setState({ latRange: latR, lonRange: lonR, fetchedBbox: bbox });
        needsSlice = true;
      }
    }

    if (needsSlice) {
      this._debouncedSlice();
    }
  }

  finalizeState() {
    if (this._debouncedSlice) {
      this._debouncedSlice.cancel();
    }
  }

  /**
   * Subclasses must override to check if their specific variable props changed.
   */
  _variablePropsChanged(props, oldProps) {
    return false;
  }

  /**
   * Subclasses must override to validate their variable props.
   * Should return null if valid, or an error message string if invalid.
   */
  _validateVariableProps(props) {
    return null;
  }

  /**
   * Subclasses must override to build the datakeys object.
   */
  _buildDatakeys(coordNames) {
    return { x: coordNames.x, y: coordNames.y };
  }

  /**
   * Subclasses must override to return the inner @oceanum/deck-gl-grid layer.
   */
  _createInnerLayer(slicedData, datakeys) {
    return null;
  }

  _fireError(type, fields) {
    const err = { type, ...fields };
    this.setState({ error: err });

    const hooks = this.props.onError || {};
    const hookName = `on${type.charAt(0).toUpperCase() + type.slice(1)}Error`;
    const handler = hooks[hookName] || DEFAULT_ERROR_HANDLERS[hookName];
    if (handler) handler(err);
  }

  async _openDataset() {
    const { serviceUrl, datasource, authHeaders } = this.props;

    // Validate required props
    if (!serviceUrl || !datasource) return;

    // Validate variable props
    const validationError = this._validateVariableProps(this.props);
    if (validationError) {
      this._fireError('validation', { message: validationError });
      return;
    }

    this.setState({ loading: true, error: null });

    try {
      // Resolve instance
      let url = `${serviceUrl}/${datasource}`;
      let resolvedInstance = this.props.instance;

      if (!resolvedInstance) {
        const instances = await this._discoverInstances(url, authHeaders || {});
        if (instances.length > 0) {
          instances.sort();
          resolvedInstance = instances[instances.length - 1];
        }
      }

      if (resolvedInstance) {
        url = `${url}/${resolvedInstance}`;
      }

      // Open dataset via Dataset.zarr
      const dataset = await Dataset.zarr(url, authHeaders || {});

      // Use coordkeys from dataset (parsed from _coordinates in .zattrs)
      const coordNames = dataset.coordkeys;
      if (!coordNames || !coordNames.x || !coordNames.y) {
        throw new Error(
          'Dataset is missing required coordinate mappings (x, y) in _coordinates',
        );
      }

      // Validate that requested variables exist in the dataset
      const variableNames = getVariableNames(this.props);
      for (const varName of variableNames) {
        if (!dataset.variables[varName]) {
          const available = Object.keys(dataset.variables);
          this._fireError('variable', {
            datasource,
            variable: varName,
            availableVariables: available,
            message: `Variable "${varName}" not found in dataset. Available: ${available.join(', ')}`,
          });
          this.setState({ loading: false });
          return;
        }
      }

      // Fetch coordinate arrays
      const [lons, lats, times] = await Promise.all([
        dataset.variables[coordNames.x]?.get(),
        dataset.variables[coordNames.y]?.get(),
        coordNames.t && dataset.variables[coordNames.t]
          ? dataset.variables[coordNames.t].get()
          : null,
      ]);

      const nlevels =
        coordNames.z && dataset.dimensions[coordNames.z]
          ? dataset.dimensions[coordNames.z]
          : 0;

      // Resolve initial indices
      const timeIndex =
        this.props.time && times
          ? nearestTimeIndex(times, this.props.time)
          : 0;
      const levelIndex = clampLevelIndex(this.props.level || 0, nlevels);

      // Build datakeys
      const datakeys = this._buildDatakeys(coordNames);

      // Compute initial viewport range
      let latRange = [0, lats ? lats.length - 1 : 0];
      let lonRange = [0, lons ? lons.length - 1 : 0];
      let fetchedBbox = null;

      if (this.context.viewport) {
        const bbox = getViewportBbox(
          this.context.viewport,
          this.props.viewportPadding,
        );
        if (lons) lonRange = indexRange(lons, bbox.west, bbox.east);
        if (lats) latRange = indexRange(lats, bbox.south, bbox.north);
        fetchedBbox = bbox;
      }

      this.setState({
        dataset,
        loading: false,
        instance: resolvedInstance,
        coordNames,
        times,
        nlevels,
        lats,
        lons,
        timeIndex,
        levelIndex,
        latRange,
        lonRange,
        fetchedBbox,
        datakeys,
      });

      // Fire onDataLoad
      if (this.props.onDataLoad) {
        const timeDates = times
          ? Array.from(times, (t) => new Date(t * 1000))
          : [];
        this.props.onDataLoad({
          dataset,
          times: timeDates,
          nlevels,
          instance: resolvedInstance,
        });
      }

      // Request initial slice
      this._requestSlice();
    } catch (e) {
      this._fireError('metadata', {
        datasource,
        message: `Failed to open dataset: ${e.message}`,
        cause: e,
      });
      this.setState({ loading: false });
    }
  }

  /**
   * Discover instance groups by fetching the root .zmetadata.
   * Returns an array of group names or empty if no instances.
   */
  async _discoverInstances(rootUrl, authHeaders) {
    try {
      const resp = await fetch(`${rootUrl}/.zmetadata`, {
        headers: authHeaders,
      });
      if (!resp.ok) return [];
      const meta = await resp.json();
      if (!meta.metadata) return [];

      // Find top-level groups by looking for <name>/.zgroup entries
      const groups = new Set();
      for (const key of Object.keys(meta.metadata)) {
        const parts = key.split('/');
        if (parts.length === 2 && parts[1] === '.zgroup') {
          groups.add(parts[0]);
        }
      }
      return Array.from(groups);
    } catch {
      return [];
    }
  }

  async _requestSlice() {
    const {
      dataset,
      coordNames,
      timeIndex,
      levelIndex,
      latRange,
      lonRange,
    } = this.state;

    if (!dataset || !coordNames) return;

    const variableNames = getVariableNames(this.props);
    if (variableNames.length === 0) return;

    this.setState({ slicing: true });

    try {
      const slicedData = await sliceDataset(
        dataset,
        coordNames,
        variableNames,
        timeIndex,
        levelIndex,
        latRange,
        lonRange,
      );

      this.setState({ slicedData, slicing: false, error: null });
    } catch (e) {
      this._fireError('chunk', {
        datasource: this.props.datasource,
        time: this.state.times ? new Date(this.state.times[timeIndex] * 1000) : null,
        level: levelIndex,
        message: `Chunk fetch failed: ${e.message}`,
        cause: e,
      });
      this.setState({ slicing: false });
    }
  }

  renderLayers() {
    const { slicedData, datakeys } = this.state;
    if (!slicedData || !datakeys) return [];
    return this._createInnerLayer(slicedData, datakeys);
  }
}
