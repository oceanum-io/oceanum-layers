/**
 * Coordinate and datakeys utilities for @oceanum/deck-gl-grid layers.
 *
 * The _coordinates attribute is parsed automatically by Dataset.zarr()
 * and made available as dataset.coordkeys. These utilities build the
 * datakeys object and extract variable names from layer props.
 */

/**
 * Build the datakeys object for a scalar layer (pcolor, contour).
 * @param {{ x: string, y: string }} coordNames - From dataset.coordkeys
 * @param {string} variable - The scalar variable name
 * @returns {object} datakeys for @oceanum/deck-gl-grid
 */
export function buildScalarDatakeys(coordNames, variable) {
  return {
    x: coordNames.x,
    y: coordNames.y,
    c: variable,
  };
}

/**
 * Build the datakeys object for a vector layer (particle, partmesh).
 * Supports either u/v components or magnitude/direction.
 * @param {{ x: string, y: string }} coordNames - From dataset.coordkeys
 * @param {object} vectorProps - { uVariable, vVariable } or { magnitudeVariable, directionVariable }
 * @returns {object} datakeys for @oceanum/deck-gl-grid
 */
export function buildVectorDatakeys(coordNames, vectorProps) {
  const datakeys = {
    x: coordNames.x,
    y: coordNames.y,
  };
  if (vectorProps.uVariable && vectorProps.vVariable) {
    datakeys.u = vectorProps.uVariable;
    datakeys.v = vectorProps.vVariable;
  } else if (
    vectorProps.magnitudeVariable &&
    vectorProps.directionVariable
  ) {
    datakeys.m = vectorProps.magnitudeVariable;
    datakeys.d = vectorProps.directionVariable;
  }
  return datakeys;
}

/**
 * Extract the list of data variable names from the layer's variable props.
 * @param {object} props - Layer props
 * @returns {string[]} Variable names to fetch
 */
export function getVariableNames(props) {
  const names = [];
  if (props.variable) names.push(props.variable);
  if (props.uVariable) names.push(props.uVariable);
  if (props.vVariable) names.push(props.vVariable);
  if (props.magnitudeVariable) names.push(props.magnitudeVariable);
  if (props.directionVariable) names.push(props.directionVariable);
  return names;
}
