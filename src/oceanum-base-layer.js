import { CompositeLayer } from "@deck.gl/core";
import { Dataset } from "@oceanum/datamesh";
import { getVariableNames } from "./utils/coordinates.js";
import {
  nearestTimeIndex,
  clampLevelIndex,
  indexRange,
  sliceDataset,
} from "./utils/dataset-slice.js";
import {
  getViewportBbox,
  bboxContained,
  bboxIntersects,
  computeDataExtent,
  debounce,
} from "./utils/viewport.js";

/**
 * Colormap configuration for data-driven colour mapping.
 *
 * @typedef {object} Colormap
 * @property {string[]} scale - Array of CSS colour strings (hex, rgb, named) passed to chroma-js.
 * @property {number[]} domain - Breakpoint values corresponding to each colour stop.
 */

/**
 * Callback fired when the dataset has been opened and coordinate arrays loaded.
 *
 * @callback OnDataLoadCallback
 * @param {object} info
 * @param {Dataset} info.dataset - The opened {@link Dataset} instance.
 * @param {Date[]} info.times - Available time steps as Date objects.
 * @param {number} info.nlevels - Number of vertical levels.
 * @param {string|null} info.instance - Resolved instance name, or null.
 */

/**
 * Error object passed to error handler callbacks.
 *
 * @typedef {object} LayerError
 * @property {string} type - Error category: "metadata", "chunk", "variable", or "validation".
 * @property {string} message - Human-readable error description.
 * @property {string} [layerId] - The layer ID that caused the error.
 * @property {Error} [cause] - The underlying Error, if any.
 */

/**
 * Error handler callbacks.
 *
 * @typedef {object} ErrorHandlers
 * @property {function(LayerError): void} [onMetadataError] - Called when dataset metadata cannot be loaded.
 * @property {function(LayerError): void} [onChunkError] - Called when a data chunk fetch fails.
 * @property {function(LayerError): void} [onVariableError] - Called when a requested variable is missing.
 * @property {function(LayerError): void} [onValidationError] - Called when layer prop validation fails.
 */

/** @ignore */
const DEFAULT_ERROR_HANDLERS = {
  onMetadataError: (err) => console.warn(`[OceanumLayer] ${err.message}`),
  onChunkError: (err) => console.warn(`[OceanumLayer] ${err.message}`),
  onVariableError: (err) => console.warn(`[OceanumLayer] ${err.message}`),
  onValidationError: (err) => console.error(`[OceanumLayer] ${err.message}`),
};

const defaultProps = {
  serviceUrl: { type: "string", value: null },
  authHeaders: { type: "object", value: {} },
  layerId: { type: "string", value: null },
  instance: { type: "string", value: null },
  time: { type: "string", value: null },
  level: { type: "number", value: 0 },
  colormap: { type: "object", value: null },
  opacity: { type: "number", value: 1.0 },
  altitude: { type: "number", value: 0.0 },
  globalWrap: { type: "boolean", value: false },
  scale: { type: "number", value: 1.0 },
  offset: { type: "number", value: 0.0 },
  pickable: { type: "boolean", value: false },
  visible: { type: "boolean", value: true },
  viewportPadding: { type: "number", value: 0.1 },
  debounceWait: { type: "number", value: 100 },
  minZoom: { type: "number", value: null },
  maxZoom: { type: "number", value: null },
  onDataLoad: { type: "function", value: null },
  errorHandlers: { type: "object", value: null },
  xvector: { type: "string", value: null },
  yvector: { type: "string", value: null },
  magnitude: { type: "string", value: null },
  direction: { type: "string", value: null },
  directionConvention: { type: "string", value: "NAUTICAL_FROM" },
};

/**
 * Abstract base class for Oceanum datamesh deck.gl layers.
 *
 * Handles the full lifecycle of connecting to a zarr service, opening a
 * {@link Dataset}, resolving time/level/viewport indices, and slicing data
 * on demand. Subclasses implement {@link _createInnerLayer} to delegate
 * rendering to a concrete {@link @oceanum/deck-gl-grid} layer.
 *
 * @extends CompositeLayer
 *
 * @property {string} serviceUrl - Base URL of the zarr proxy service (e.g. `"https://layers.oceanum.io"`).
 * @property {Record<string, string>} [authHeaders={}] - HTTP headers for authentication.
 * @property {string} layerId - Identifier of the cached query / dataset on the service.
 * @property {string} [instance] - Specific instance (forecast run) to load. If omitted the latest is used.
 * @property {Date|string} [time] - Target time step as a Date or ISO-8601 string. Nearest available step is selected.
 * @property {number} [level=0] - Vertical level index (0-based).
 * @property {Colormap} [colormap] - Colour mapping configuration.
 * @property {number} [opacity=1.0] - Layer opacity.
 * @property {number} [altitude=0.0] - Altitude offset in metres.
 * @property {boolean} [globalWrap=false] - Whether to wrap data across the antimeridian.
 * @property {number} [scale=1.0] - Multiplicative scale applied to data values before colour mapping.
 * @property {number} [offset=0.0] - Additive offset applied to data values before colour mapping.
 * @property {boolean} [pickable=false] - Whether the layer responds to pointer events.
 * @property {boolean} [visible=true] - Whether the layer is rendered.
 * @property {number} [viewportPadding=0.1] - Fractional padding around the viewport bbox for prefetching.
 * @property {number} [debounceWait=100] - Debounce delay in ms for viewport-triggered slicing.
 * @property {number|null} [minZoom=null] - Minimum zoom level at which data is loaded. Below this zoom data is cleared.
 * @property {number|null} [maxZoom=null] - Maximum zoom level at which data is loaded. Above this zoom data is cleared.
 * @property {OnDataLoadCallback} [onDataLoad] - Callback fired after dataset metadata is loaded.
 * @property {ErrorHandlers} [errorHandlers] - Custom error handler callbacks.
 * @property {string} [xvector] - Name of the x-component variable (e.g. `"u10"`).
 * @property {string} [yvector] - Name of the y-component variable (e.g. `"v10"`).
 * @property {string} [magnitude] - Name of the scalar magnitude variable.
 * @property {string} [direction] - Name of the direction variable.
 * @property {string} [directionConvention="NAUTICAL_FROM"] - Convention for direction values.
 */
export default class OceanumBaseLayer extends CompositeLayer {
  static layerName = "OceanumBaseLayer";
  static defaultProps = defaultProps;

  /** @ignore */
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
      dataExtent: null,
      slicedData: null,
      datakeys: null,
      debouncedSlice: debounce(
        () => this._requestSlice(),
        this.props.debounceWait,
      ),
    });

    this._openDataset();
  }

  /** @ignore */
  shouldUpdateState({ changeFlags }) {
    return changeFlags.somethingChanged;
  }

  /** @ignore */
  updateState({ props, oldProps, changeFlags }) {
    // Rebuild debounce if wait changed
    if (props.debounceWait !== oldProps.debounceWait) {
      if (this.state.debouncedSlice) this.state.debouncedSlice.cancel();
      this.setState({
        debouncedSlice: debounce(
          () => this._requestSlice(),
          props.debounceWait,
        ),
      });
    }

    // Re-open dataset if   layerId, instance, serviceUrl, or variable props changed
    if (
      props.layerId !== oldProps.layerId ||
      props.instance !== oldProps.instance ||
      props.serviceUrl !== oldProps.serviceUrl ||
      this._variablePropsChanged(props, oldProps)
    ) {
      this._openDataset();
      return;
    }

    // If dataset not loaded yet, nothing else to do
    if (!this.state.dataset) return;

    // Layer just became visible — ensure we have a current slice
    if (props.visible && !oldProps.visible) {
      this._requestSlice();
      return;
    }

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

    // Time/level changes: slice immediately (discrete user-driven changes)
    if (needsSlice) {
      this._requestSlice();
      return;
    }

    // Viewport changed: debounce (rapid continuous changes)
    if (changeFlags.viewportChanged && this.context.viewport) {
      this._handleViewportChange(props);
    }
  }

  /**
   * Handle a viewport change: check zoom guards and data-extent intersection,
   * then debounce a slice request if new data is needed.
   *
   * @param {object} props - Current layer props.
   * @private
   */
  _handleViewportChange(props) {
    const { viewport } = this.context;
    const { minZoom, maxZoom, viewportPadding } = props;

    // Zoom-level guards
    if (minZoom !== null && viewport.zoom < minZoom) {
      this._clearData();
      return;
    }
    if (maxZoom !== null && viewport.zoom > maxZoom) {
      this._clearData();
      return;
    }

    const bbox = getViewportBbox(viewport, viewportPadding);

    // Skip fetch when viewport doesn't overlap this layer's data extent
    if (this.state.dataExtent && !bboxIntersects(bbox, this.state.dataExtent)) {
      this._clearData();
      return;
    }

    if (!bboxContained(bbox, this.state.fetchedBbox)) {
      const lonR = indexRange(this.state.lons, bbox.west, bbox.east);
      const latR = indexRange(this.state.lats, bbox.south, bbox.north);
      this.setState({ latRange: latR, lonRange: lonR, fetchedBbox: bbox });
      if (this.state.debouncedSlice) {
        this.state.debouncedSlice();
      }
    }
  }

  /**
   * Cancel any pending debounced slice and reset the fetched bbox.
   * Called when the viewport moves outside the layer's data extent or zoom range.
   * Does NOT clear slicedData — destroying the inner layer triggers a luma.gl
   * PipelineFactory error on finalization. Viewport clipping hides out-of-view
   * data, and clearing fetchedBbox forces a re-fetch when the viewport returns.
   *
   * @private
   */
  _clearData() {
    if (this.state.debouncedSlice) this.state.debouncedSlice.cancel();
    if (this.state.fetchedBbox !== null) {
      this.setState({ fetchedBbox: null });
    }
  }

  /** @ignore */
  finalizeState() {
    if (this.state.debouncedSlice) {
      this.state.debouncedSlice.cancel();
    }
  }

  /**
   * Check whether variable-related props changed between updates.
   * Subclasses may override to add layer-specific variable props.
   *
   * @param {object} props - Current props.
   * @param {object} oldProps - Previous props.
   * @returns {boolean} True if any variable prop changed.
   * @protected
   */
  _variablePropsChanged(props, oldProps) {
    return (
      props.magnitude !== oldProps.magnitude ||
      props.direction !== oldProps.direction ||
      props.xvector !== oldProps.xvector ||
      props.yvector !== oldProps.yvector ||
      props.directionConvention !== oldProps.directionConvention
    );
  }

  /**
   * Validate variable-related props. Subclasses must override.
   *
   * @param {object} props - Layer props to validate.
   * @returns {string|null} An error message if invalid, or null if valid.
   * @protected
   * @abstract
   */
  _validateVariableProps(props) {
    return null;
  }

  /**
   * Build the datakeys mapping for the inner grid layer. Subclasses must override.
   *
   * @param {object} coordNames - Coordinate key mappings from `dataset.coordkeys`.
   * @param {string} coordNames.x - Longitude coordinate name.
   * @param {string} coordNames.y - Latitude coordinate name.
   * @returns {object} Datakeys object for the inner layer.
   * @protected
   * @abstract
   */
  _buildDatakeys(coordNames) {
    return { x: coordNames.x, y: coordNames.y };
  }

  /**
   * Create the inner {@link @oceanum/deck-gl-grid} layer for rendering.
   * Subclasses must override.
   *
   * @param {object} slicedData - Sliced dataset in `{ coords, data_vars }` format.
   * @param {object} datakeys - Datakeys mapping built by {@link _buildDatakeys}.
   * @returns {object|null} The inner layer instance.
   * @protected
   * @abstract
   */
  _createInnerLayer(slicedData, datakeys) {
    return null;
  }

  /**
   * Dispatch an error to the configured error handlers.
   *
   * @param {string} type - Error category ("metadata", "chunk", "variable", "validation").
   * @param {object} fields - Additional error fields merged into the {@link LayerError}.
   * @private
   */
  _fireError(type, fields) {
    const err = { type, ...fields };
    this.setState({ error: err });

    const hooks = this.props.errorHandlers || {};
    const hookName = `on${type.charAt(0).toUpperCase() + type.slice(1)}Error`;
    const handler = hooks[hookName] || DEFAULT_ERROR_HANDLERS[hookName];
    if (handler) handler(err);
  }

  /**
   * Open the remote zarr dataset, resolve coordinates, and trigger the first slice.
   *
   * @private
   */
  async _openDataset() {
    const { serviceUrl, layerId, authHeaders } = this.props;

    // Validate required props
    if (!serviceUrl || !layerId) return;

    // Validate variable props
    const validationError = this._validateVariableProps(this.props);
    if (validationError) {
      this._fireError("validation", { message: validationError });
      return;
    }

    this.setState({ loading: true, error: null });

    try {
      // Resolve instance
      let url = `${serviceUrl}/zarr/${layerId}`;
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
          "Dataset is missing required coordinate mappings (x, y) in _coordinates",
        );
      }

      // Validate that requested variables exist in the dataset
      const variableNames = getVariableNames(this.props);
      for (const varName of variableNames) {
        if (!dataset.variables[varName]) {
          const available = Object.keys(dataset.variables);
          this._fireError("variable", {
            layerId,
            variable: varName,
            availableVariables: available,
            message: `Variable "${varName}" not found in dataset. Available: ${available.join(", ")}`,
          });
          this.setState({ loading: false });
          return;
        }
      }

      // Fetch coordinate arrays using explicit full-range slice specs so that
      // DataVar.get() returns a plain typed array usable for indexRange/computeDataExtent.
      const xDim = dataset.dimensions[coordNames.x];
      const yDim = dataset.dimensions[coordNames.y];
      const [lons, lats, times] = await Promise.all([
        dataset.variables[coordNames.x]?.get([
          { start: 0, stop: xDim, step: null },
        ]),
        dataset.variables[coordNames.y]?.get([
          { start: 0, stop: yDim, step: null },
        ]),
        coordNames.t && dataset.variables[coordNames.t]
          ? dataset.variables[coordNames.t].get()
          : null,
      ]);

      const nlevels =
        coordNames.z && dataset.dimensions[coordNames.z]
          ? dataset.dimensions[coordNames.z]
          : 0;

      // Compute the dataset's full geographic extent from coordinate arrays
      const dataExtent = computeDataExtent(
        lons,
        lats,
        dataset.attributes ?? null,
      );

      // Resolve initial indices
      const timeIndex =
        this.props.time && times ? nearestTimeIndex(times, this.props.time) : 0;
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
        dataExtent,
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

      this._requestSlice();
    } catch (e) {
      this._fireError("metadata", {
        layerId,
        message: `Failed to open dataset: ${e.message}`,
        cause: e,
      });
      this.setState({ loading: false });
    }
  }

  /**
   * Discover instance (forecast run) groups by inspecting the root `.zmetadata`.
   *
   * @param {string} rootUrl - Base URL of the zarr store.
   * @param {Record<string, string>} authHeaders - Authentication headers.
   * @returns {Promise<string[]>} Array of instance group names, or empty.
   * @private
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
        const parts = key.split("/");
        if (parts.length === 2 && parts[1] === ".zgroup") {
          groups.add(parts[0]);
        }
      }
      return Array.from(groups);
    } catch {
      return [];
    }
  }

  /**
   * Fetch a spatial/temporal slice of the dataset for the current viewport.
   *
   * @private
   */
  async _requestSlice() {
    const { dataset, coordNames, timeIndex, levelIndex, latRange, lonRange } =
      this.state;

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
      this._fireError("chunk", {
        layerId: this.props.layerId,
        time: this.state.times
          ? new Date(this.state.times[timeIndex] * 1000)
          : null,
        level: levelIndex,
        message: `Chunk fetch failed: ${e.message}`,
        cause: e,
      });
      this.setState({ slicing: false });
    }
  }

  /** @ignore */
  renderLayers() {
    const { slicedData, datakeys } = this.state;
    if (!slicedData || !datakeys) return [];
    return this._createInnerLayer(slicedData, datakeys);
  }
}
