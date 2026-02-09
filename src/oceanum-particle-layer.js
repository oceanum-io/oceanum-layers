import { ParticleLayer } from "@oceanum/deck-gl-grid";
import OceanumBaseLayer from "./oceanum-base-layer.js";
import { buildVectorDatakeys } from "./utils/coordinates.js";

const defaultProps = {
  ...OceanumBaseLayer.defaultProps,
  speed: { type: "number", value: 1.0 },
  npart: { type: "number", value: 1000 },
  size: { type: "number", value: 3 },
  length: { type: "number", value: 12 },
  color: { type: "array", value: [200, 200, 200] },
};

/**
 * Animated particle layer for vector gridded data from an Oceanum datamesh service.
 *
 * Renders animated particles that follow the vector field, with optional
 * colour mapping based on magnitude.
 *
 * Provide either `xvector` + `yvector` (u/v components) or
 * `magnitude` + `direction`.
 *
 * @extends OceanumBaseLayer
 *
 * @property {number} [speed=1.0] - Animation speed multiplier.
 * @property {number} [npart=1000] - Number of particles.
 * @property {number} [size=3] - Particle size in pixels.
 * @property {number} [length=12] - Particle trail length in frames.
 * @property {number[]} [color=[200,200,200]] - Fallback RGB colour when no colormap is set.
 *
 * @example
 * ```js
 * new OceanumParticleLayer({
 *   id: "wind",
 *   serviceUrl: "https://layers.oceanum.io",
 *   authHeaders: { Authorization: `Bearer ${token}` },
 *   layerId: "ecmwf_wind",
 *   xvector: "u10",
 *   yvector: "v10",
 *   time: new Date(),
 *   npart: 5000,
 *   speed: 2.0,
 *   colormap: { scale: ["#0000ff", "#ff0000"], domain: [0, 20] },
 * });
 * ```
 */
export default class OceanumParticleLayer extends OceanumBaseLayer {
  static layerName = "OceanumParticleLayer";
  static defaultProps = defaultProps;

  /** @protected */
  _validateVariableProps(props) {
    const hasXY = props.xvector && props.yvector;
    const hasMagDir = props.magnitude && props.direction;

    if (!hasXY && !hasMagDir) {
      return 'OceanumParticleLayer requires "xvector" + "yvector" or "magnitude" + "direction"';
    }
    if (hasXY && hasMagDir) {
      return 'OceanumParticleLayer: provide "xvector" + "yvector" or "magnitude" + "direction", not both';
    }
    return null;
  }

  /** @protected */
  _buildDatakeys(coordNames) {
    return buildVectorDatakeys(coordNames, this.props);
  }

  /** @protected */
  _createInnerLayer(slicedData, datakeys) {
    return new ParticleLayer({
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
      npart: this.props.npart,
      size: this.props.size,
      length: this.props.length,
      pickable: this.props.pickable,
      visible: this.props.visible,
    });
  }
}
