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
