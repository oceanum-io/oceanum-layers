import { ContourLayer } from "@oceanum/deck-gl-grid";
import OceanumBaseLayer from "./oceanum-base-layer.js";
import { buildScalarDatakeys } from "./utils/coordinates.js";

const defaultProps = {
  ...OceanumBaseLayer.defaultProps,
  levels: { type: "array", value: [] },
  labelSize: { type: "number", value: 12 },
  labelColor: { type: "array", value: [255, 255, 255, 255] },
  smoothing: { type: "boolean", value: false },
  numLabels: { type: "number", value: 1 },
  color: { type: "array", value: [200, 200, 200] },
};

/**
 * Contour (isoline) layer for scalar gridded data from an Oceanum datamesh service.
 *
 * Renders isolines at the specified `levels`, optionally coloured by the
 * configured {@link Colormap}. Labels can be placed along contour lines.
 *
 * Provide either `magnitude` (scalar variable) or `xvector` + `yvector`
 * (vector components — magnitude is computed internally).
 *
 * @extends OceanumBaseLayer
 *
 * @property {number[]} [levels=[]] - Data values at which to draw contour lines.
 * @property {number} [labelSize=12] - Font size for contour labels in pixels.
 * @property {number[]} [labelColor=[255,255,255,255]] - RGBA colour for contour labels.
 * @property {boolean} [smoothing=false] - Whether to apply smoothing to contour lines.
 * @property {number} [numLabels=1] - Number of labels per contour line.
 * @property {number[]} [color=[200,200,200]] - Fallback RGB colour when no colormap is set.
 *
 * @example
 * ```js
 * new OceanumContourLayer({
 *   id: "pressure",
 *   serviceUrl: "https://layers.oceanum.io",
 *   authHeaders: { Authorization: `Bearer ${token}` },
 *   layerId: "ecmwf_pressure",
 *   magnitude: "msl",
 *   time: new Date(),
 *   levels: [990, 995, 1000, 1005, 1010, 1015, 1020],
 *   colormap: { scale: ["#0000ff", "#ff0000"], domain: [990, 1020] },
 * });
 * ```
 */
export default class OceanumContourLayer extends OceanumBaseLayer {
  static layerName = "OceanumContourLayer";
  static defaultProps = defaultProps;

  /** @protected */
  _validateVariableProps(props) {
    const hasMag = !!props.magnitude;
    const hasXY = props.xvector && props.yvector;
    if (!hasMag && !hasXY) {
      return 'OceanumContourLayer requires "magnitude" or "xvector" + "yvector"';
    }
    return null;
  }

  /** @protected */
  _buildDatakeys(coordNames) {
    return buildScalarDatakeys(coordNames, this.props);
  }

  /** @protected */
  _createInnerLayer(slicedData, datakeys) {
    return new ContourLayer({
      id: `${this.props.id}-inner`,
      data: slicedData,
      datakeys,
      opacity: this.props.opacity,
      altitude: this.props.altitude,
      globalWrap: this.props.globalWrap,
      colormap: this.props.colormap,
      scale: this.props.scale,
      offset: this.props.offset,
      color: this.props.color,
      levels: this.props.levels,
      labelSize: this.props.labelSize,
      labelColor: this.props.labelColor,
      smoothing: this.props.smoothing,
      numLabels: this.props.numLabels,
      pickable: this.props.pickable,
      visible: this.props.visible,
    });
  }
}
