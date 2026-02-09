/**
 * Deck.gl composite layers that connect to Oceanum datamesh zarr services.
 * Each layer handles dataset discovery, viewport-aware slicing, and delegates
 * rendering to the corresponding `@oceanum/deck-gl-grid` layer.
 *
 * @module layers
 *
 * @example
 * ```js
 * import { OceanumPcolorLayer } from "@oceanum/layers";
 *
 * const layer = new OceanumPcolorLayer({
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
export { default as OceanumPcolorLayer } from "./oceanum-pcolor-layer.js";
export { default as OceanumParticleLayer } from "./oceanum-particle-layer.js";
export { default as OceanumPartmeshLayer } from "./oceanum-partmesh-layer.js";
export { default as OceanumContourLayer } from "./oceanum-contour-layer.js";
export { default as OceanumBaseLayer } from "./oceanum-base-layer.js";
