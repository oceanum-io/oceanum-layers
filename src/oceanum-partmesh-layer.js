import { PartmeshLayer } from "@oceanum/deck-gl-grid";
import OceanumBaseLayer from "./oceanum-base-layer.js";
import { buildVectorDatakeys } from "./utils/coordinates.js";

const defaultProps = {
  ...OceanumBaseLayer.defaultProps,

  speed: { type: "number", value: 1.0 },
  size: { type: "number", value: 3 },
  color: { type: "array", value: [200, 200, 200] },
  meshShape: { type: "string", value: "cone" },
  meshLength: { type: "number", value: 4 },
  meshWidth: { type: "number", value: 1 },
  meshSize: { type: "number", value: 1 },
};

/**
 * Animated particle-mesh layer for vector gridded data from an Oceanum datamesh service.
 *
 * Similar to {@link OceanumParticleLayer} but uses an instanced mesh for
 * rendering, which can be more performant for large particle counts.
 *
 * Provide either `xvector` + `yvector` (u/v components) or
 * `magnitude` + `direction`.
 *
 * @extends OceanumBaseLayer
 *
 * @property {number} [speed=1.0] - Animation speed multiplier.
 * @property {number} [size=3] - Particle size in pixels.
 * @property {number[]} [color=[200,200,200]] - Fallback RGB colour when no colormap is set.
 * @property {string} [meshShape="cone"] - Mesh shape: `"cone"`, `"arrow"`, or `"quiver"`.
 * @property {number} [meshLength=4] - Mesh length along the flow direction.
 * @property {number} [meshWidth=1] - Mesh width perpendicular to the flow direction.
 * @property {number} [meshSize=1] - Overall mesh scale factor.
 *
 * @example
 * ```js
 * new OceanumPartmeshLayer({
 *   id: "wind",
 *   serviceUrl: "https://layers.oceanum.io",
 *   authHeaders: { Authorization: `Bearer ${token}` },
 *   layerId: "ecmwf_wind",
 *   xvector: "u10",
 *   yvector: "v10",
 *   time: new Date(),
 *   speed: 2.0,
 *   colormap: { scale: ["#0000ff", "#ff0000"], domain: [0, 20] },
 * });
 * ```
 */
export default class OceanumPartmeshLayer extends OceanumBaseLayer {
  static layerName = "OceanumPartmeshLayer";
  static defaultProps = defaultProps;

  /** @protected */
  _validateVariableProps(props) {
    const hasXY = props.xvector && props.yvector;
    const hasMagDir = props.magnitude && props.direction;

    if (!hasXY && !hasMagDir) {
      return 'OceanumPartmeshLayer requires "xvector" + "yvector" or "magnitude" + "direction"';
    }
    if (hasXY && hasMagDir) {
      return 'OceanumPartmeshLayer: provide "xvector" + "yvector" or "magnitude" + "direction", not both';
    }
    return null;
  }

  /** @protected */
  _buildDatakeys(coordNames) {
    return buildVectorDatakeys(coordNames, this.props);
  }

  /** @protected */
  _createInnerLayer(slicedData, datakeys) {
    return new PartmeshLayer({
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
      direction: this.props.directionConvention,
      speed: this.props.speed,
      size: this.props.size,
      mesh: {
        shape: this.props.meshShape,
        length: this.props.meshLength,
        width: this.props.meshWidth,
        size: this.props.meshSize,
      },
      pickable: this.props.pickable,
      visible: this.props.visible,
    });
  }
}
