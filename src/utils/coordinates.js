/**
 * Coordinate and datakeys utilities for @oceanum/deck-gl-grid layers.
 *
 * The _coordinates attribute is parsed automatically by Dataset.zarr()
 * and made available as dataset.coordkeys. These utilities build the
 * datakeys object and extract variable names from layer props.
 *
 * Variable prop conventions:
 *   magnitude  – scalar magnitude variable name
 *   xvector    – x-component variable name
 *   yvector    – y-component variable name
 *   direction  – direction variable name
 */

/**
 * Build datakeys for a scalar layer (pcolor, contour).
 * Accepts magnitude (scalar) or xvector+yvector (vector components).
 *
 * @param {object} coordNames - Coordinate key mappings from `dataset.coordkeys`.
 * @param {string} coordNames.x - Longitude coordinate name.
 * @param {string} coordNames.y - Latitude coordinate name.
 * @param {object} props - Layer props containing variable name references.
 * @param {string} [props.xvector] - X-component variable name.
 * @param {string} [props.yvector] - Y-component variable name.
 * @param {string} [props.magnitude] - Scalar magnitude variable name.
 * @returns {object} Datakeys mapping with keys `x`, `y`, and either `c` or `u`+`v`.
 */
export function buildScalarDatakeys(coordNames, props) {
  const datakeys = { x: coordNames.x, y: coordNames.y };
  if (props.xvector && props.yvector) {
    datakeys.u = props.xvector;
    datakeys.v = props.yvector;
  } else {
    datakeys.c = props.magnitude;
  }
  return datakeys;
}

/**
 * Build datakeys for a vector layer (particle, partmesh).
 * Accepts xvector+yvector or magnitude+direction.
 *
 * @param {object} coordNames - Coordinate key mappings from `dataset.coordkeys`.
 * @param {string} coordNames.x - Longitude coordinate name.
 * @param {string} coordNames.y - Latitude coordinate name.
 * @param {object} props - Layer props containing variable name references.
 * @param {string} [props.xvector] - X-component variable name.
 * @param {string} [props.yvector] - Y-component variable name.
 * @param {string} [props.magnitude] - Magnitude variable name.
 * @param {string} [props.direction] - Direction variable name.
 * @returns {object} Datakeys mapping with keys `x`, `y`, and either `u`+`v` or `m`+`d`.
 */
export function buildVectorDatakeys(coordNames, props) {
  const datakeys = { x: coordNames.x, y: coordNames.y };
  if (props.xvector && props.yvector) {
    datakeys.u = props.xvector;
    datakeys.v = props.yvector;
  } else {
    datakeys.m = props.magnitude;
    datakeys.d = props.direction;
  }
  return datakeys;
}

/**
 * Extract the list of data variable names from the layer's variable props.
 *
 * @param {object} props - Layer props.
 * @param {string} [props.magnitude] - Scalar magnitude variable name.
 * @param {string} [props.xvector] - X-component variable name.
 * @param {string} [props.yvector] - Y-component variable name.
 * @param {string} [props.direction] - Direction variable name.
 * @returns {string[]} Array of variable names to fetch from the dataset.
 */
export function getVariableNames(props) {
  const names = [];
  if (props.magnitude) names.push(props.magnitude);
  if (props.xvector) names.push(props.xvector);
  if (props.yvector) names.push(props.yvector);
  if (props.direction) names.push(props.direction);
  return names;
}
