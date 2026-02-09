/**
 * Utilities for slicing zarr dataset variables along time, level,
 * and spatial dimensions using DataVar.get() for on-demand chunk fetching.
 */

/**
 * Find the nearest index in a monotonically increasing time coordinate array.
 * Uses binary search for efficiency.
 * Time coordinate values are expected in unix seconds (from DataVar.get()).
 * @param {Float64Array|number[]} timeCoords - Timestamps in seconds since epoch
 * @param {string|Date} target - ISO 8601 string or Date
 * @returns {number} Nearest index
 */
export function nearestTimeIndex(timeCoords, target) {
  if (!timeCoords || timeCoords.length === 0) return 0;
  const t =
    target instanceof Date
      ? target.getTime() / 1000
      : new Date(target).getTime() / 1000;
  let lo = 0;
  let hi = timeCoords.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (timeCoords[mid] < t) lo = mid + 1;
    else hi = mid;
  }
  if (
    lo > 0 &&
    Math.abs(timeCoords[lo - 1] - t) < Math.abs(timeCoords[lo] - t)
  ) {
    return lo - 1;
  }
  return lo;
}

/**
 * Clamp a level index to valid range.
 * @param {number} index - Requested 0-based index
 * @param {number} nlevels - Total number of levels
 * @returns {number} Clamped index
 */
export function clampLevelIndex(index, nlevels) {
  if (nlevels <= 0) return 0;
  return Math.max(0, Math.min(index, nlevels - 1));
}

/**
 * Find the index range in a coordinate array that covers [min, max].
 * Assumes the coordinate array is monotonically sorted (ascending or descending).
 * Returns inclusive indices [startIndex, endIndex].
 * @param {Float64Array|number[]} coords - Coordinate values
 * @param {number} min - Lower bound
 * @param {number} max - Upper bound
 * @returns {Array.<number>} [startIndex, endIndex]
 */
export function indexRange(coords, min, max) {
  if (!coords || coords.length === 0) return [0, 0];

  const ascending = coords.length < 2 || coords[1] >= coords[0];
  let start = 0;
  let end = coords.length - 1;

  if (ascending) {
    // Find first index >= min
    let lo = 0,
      hi = coords.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (coords[mid] < min) lo = mid + 1;
      else hi = mid;
    }
    start = Math.max(0, lo - 1);

    // Find last index <= max
    lo = start;
    hi = coords.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (coords[mid] > max) hi = mid - 1;
      else lo = mid;
    }
    end = Math.min(coords.length - 1, lo + 1);
  } else {
    // Descending — first index has the largest value
    // Find first index <= max
    let lo = 0,
      hi = coords.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (coords[mid] > max) lo = mid + 1;
      else hi = mid;
    }
    start = Math.max(0, lo - 1);

    // Find last index >= min
    lo = start;
    hi = coords.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (coords[mid] < min) hi = mid - 1;
      else lo = mid;
    }
    end = Math.min(coords.length - 1, lo + 1);
  }

  return [start, end];
}

/**
 * Build a slice spec object for DataVar.get().
 * @param {number} start - Start index (inclusive)
 * @param {number} stop - Stop index (exclusive)
 * @returns {{ start: number, stop: number, step: null }}
 */
function zarrSlice(start, stop) {
  return { start, stop, step: null };
}

/**
 * Slice a dataset at the given time index, level index, and spatial ranges.
 * Uses DataVar.get() which handles zarr chunk fetching and reshaping
 * (returns nested JS arrays for 2D data, flat arrays for 1D).
 *
 * @param {object} dataset - Dataset from Dataset.zarr()
 * @param {object} coordNames - { x, y, t?, z? } from dataset.coordkeys
 * @param {string[]} variableNames - Data variable names to slice
 * @param {number} timeIndex - Index into time dimension
 * @param {number} levelIndex - Index into level dimension
 * @param {Array.<number>} latRange - [start, end] inclusive index range for latitude
 * @param {Array.<number>} lonRange - [start, end] inclusive index range for longitude
 * @returns {Promise<object>} { coords: { x: { data }, y: { data } }, data_vars: { [name]: { data } } }
 */
export async function sliceDataset(
  dataset,
  coordNames,
  variableNames,
  timeIndex,
  levelIndex,
  latRange,
  lonRange,
) {
  const coords = {};
  const dataVars = {};

  // Slice coordinate arrays (1D spatial subset)
  const xVar = dataset.variables[coordNames.x];
  const yVar = dataset.variables[coordNames.y];

  const [xData, yData] = await Promise.all([
    xVar.get([zarrSlice(lonRange[0], lonRange[1] + 1)]),
    yVar.get([zarrSlice(latRange[0], latRange[1] + 1)]),
  ]);

  coords[coordNames.x] = { data: xData };
  coords[coordNames.y] = { data: yData };

  // Slice each data variable using its dimension order
  const varPromises = variableNames.map(async (varName) => {
    const variable = dataset.variables[varName];
    if (!variable) return;

    const dims = variable.dimensions;

    // Build index spec based on dimension order
    // Scalar index for time/level, string slice for spatial dims
    const indexSpec = dims.map((dim) => {
      if (coordNames.t && dim === coordNames.t) return timeIndex;
      if (coordNames.z && dim === coordNames.z) return levelIndex;
      if (dim === coordNames.y) return zarrSlice(latRange[0], latRange[1] + 1);
      if (dim === coordNames.x) return zarrSlice(lonRange[0], lonRange[1] + 1);
      return null;
    });

    // DataVar.get() returns properly shaped data:
    // - 1D coords: flat array
    // - 2D gridded: nested array (array of row arrays)
    const data = await variable.get(indexSpec);
    dataVars[varName] = { data };
  });

  await Promise.all(varPromises);

  return { coords, data_vars: dataVars };
}
