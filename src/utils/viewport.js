/**
 * Utilities for mapping deck.gl viewport bounds to zarr coordinate index ranges.
 */

/**
 * Extract a bounding box from a deck.gl viewport, with optional padding.
 * @param {object} viewport - deck.gl Viewport instance
 * @param {number} padding - Fraction of extent to pad (e.g. 0.1 = 10%)
 * @returns {{ west: number, south: number, east: number, north: number }}
 */
export function getViewportBbox(viewport, padding = 0.1) {
  // deck.gl WebMercatorViewport provides getBounds()
  // which returns [[west, south], [east, north]]
  const bounds = viewport.getBounds();
  const west = bounds[0][0];
  const south = bounds[0][1];
  const east = bounds[1][0];
  const north = bounds[1][1];

  const lonSpan = east - west;
  const latSpan = north - south;
  const lonPad = lonSpan * padding;
  const latPad = latSpan * padding;

  return {
    west: west - lonPad,
    south: Math.max(-90, south - latPad),
    east: east + lonPad,
    north: Math.min(90, north + latPad),
  };
}

/**
 * Check whether two bounding boxes overlap (AABB intersection test).
 * Returns false if either bbox is null/undefined.
 * @param {{ west, south, east, north }} a
 * @param {{ west, south, east, north }} b
 * @returns {boolean}
 */
export function bboxIntersects(a, b) {
  if (!a || !b) return false;
  return (
    a.west < b.east && a.east > b.west && a.south < b.north && a.north > b.south
  );
}

/**
 * Check whether a new bbox is fully contained within a previously fetched bbox.
 * If so, no new fetch is needed.
 * @param {{ west, south, east, north }} current - Currently requested bbox
 * @param {{ west, south, east, north }} fetched - Previously fetched bbox
 * @returns {boolean}
 */
export function bboxContained(current, fetched) {
  if (!fetched) return false;
  return (
    current.west >= fetched.west &&
    current.south >= fetched.south &&
    current.east <= fetched.east &&
    current.north <= fetched.north
  );
}

/**
 * Recursively find min/max of any numeric value in a nested array / typed array.
 * @param {unknown} value
 * @param {{ min: number, max: number }} acc
 * @private
 */
function minMaxRecursive(value, acc) {
  if (value == null) return;
  if (typeof value === "number") {
    if (Number.isFinite(value)) {
      if (value < acc.min) acc.min = value;
      if (value > acc.max) acc.max = value;
    }
    return;
  }
  if (typeof value.length !== "number") return;
  for (let i = 0; i < value.length; i++) {
    minMaxRecursive(value[i], acc);
  }
}

/**
 * Compute a geographic bounding box from longitude and latitude coordinate arrays.
 * Supports 1D typed arrays (rectilinear grids) and 2D nested arrays (curvilinear grids).
 * Uses CF-convention attributes if present.
 * @param {unknown} lons - Longitude coordinate array
 * @param {unknown} lats - Latitude coordinate array
 * @param {Record<string, unknown>|null} [attributes] - Dataset attributes (CF-convention)
 * @returns {{ west, south, east, north }|null}
 */
export function computeDataExtent(lons, lats, attributes) {
  if (attributes) {
    const w = Number(attributes.geospatial_lon_min);
    const e = Number(attributes.geospatial_lon_max);
    const s = Number(attributes.geospatial_lat_min);
    const n = Number(attributes.geospatial_lat_max);
    if (
      Number.isFinite(w) &&
      Number.isFinite(e) &&
      Number.isFinite(s) &&
      Number.isFinite(n)
    ) {
      return { west: w, east: e, south: s, north: n };
    }
  }

  if (lons == null || lats == null) return null;

  const lonAcc = { min: Infinity, max: -Infinity };
  const latAcc = { min: Infinity, max: -Infinity };
  minMaxRecursive(lons, lonAcc);
  minMaxRecursive(lats, latAcc);

  if (
    !Number.isFinite(lonAcc.min) ||
    !Number.isFinite(lonAcc.max) ||
    !Number.isFinite(latAcc.min) ||
    !Number.isFinite(latAcc.max)
  ) {
    return null;
  }

  return {
    west: lonAcc.min,
    east: lonAcc.max,
    south: latAcc.min,
    north: latAcc.max,
  };
}

/**
 * Create a debounced version of a function.
 * @param {Function} fn - Function to debounce
 * @param {number} wait - Delay in ms
 * @returns {Function} Debounced function with a .cancel() method
 */
export function debounce(fn, wait) {
  let timer = null;
  const debounced = (...args) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      fn(...args);
    }, wait);
  };
  debounced.cancel = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };
  return debounced;
}
