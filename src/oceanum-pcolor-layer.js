import { PcolorLayer } from "@oceanum/deck-gl-grid";
import OceanumBaseLayer from "./oceanum-base-layer.js";
import { buildScalarDatakeys } from "./utils/coordinates.js";

const defaultProps = {
  ...OceanumBaseLayer.defaultProps,
  color: { type: "array", value: [200, 200, 200] },
  material: false,
};

/**
 * Pseudocolour (heatmap) layer for scalar gridded data from an Oceanum datamesh service.
 *
 * Renders a filled colour mesh where each grid cell is coloured according to
 * the data value and the configured {@link Colormap}.
 *
 * Provide either `magnitude` (scalar variable) or `xvector` + `yvector`
 * (vector components — magnitude is computed internally).
 *
 * @extends OceanumBaseLayer
 *
 * @property {number[]} [color=[200,200,200]] - Fallback RGB colour when no colormap is set.
 * @property {boolean} [material=false] - deck.gl material for lighting. Disabled by default.
 *
 * @example
 * ```js
 * new OceanumPcolorLayer({
 *   id: "sst",
 *   serviceUrl: "https://layers.oceanum.io",
 *   authHeaders: { Authorization: `Bearer ${token}` },
 *   layerId: "sst_global",
 *   magnitude: "sst",
 *   time: new Date(),
 *   colormap: { scale: ["#0000ff", "#ff0000"], domain: [0, 30] },
 * });
 * ```
 */
export default class OceanumPcolorLayer extends OceanumBaseLayer {
  static layerName = "OceanumPcolorLayer";
  static defaultProps = defaultProps;

  /** @protected */
  _validateVariableProps(props) {
    const hasMag = !!props.magnitude;
    const hasXY = props.xvector && props.yvector;
    if (!hasMag && !hasXY) {
      return 'OceanumPcolorLayer requires "magnitude" or "xvector" + "yvector"';
    }
    return null;
  }

  /** @protected */
  _buildDatakeys(coordNames) {
    return buildScalarDatakeys(coordNames, this.props);
  }

  /** @protected */
  _createInnerLayer(slicedData, datakeys) {
    return new PcolorLayer({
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
      material: this.props.material,
      pickable: this.props.pickable,
      visible: this.props.visible,
    });
  }
}
