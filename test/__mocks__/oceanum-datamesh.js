// Mock @oceanum/datamesh for testing (module alias in vitest.config.js)
export class Dataset {
  constructor(dimensions, variables, attributes, coordkeys, root) {
    this.dimensions = dimensions;
    this.variables = variables;
    this.attributes = attributes;
    this.coordkeys = coordkeys;
    this.root = root;
  }

  static async zarr(url, authHeaders, options) {
    // Return a minimal mock dataset
    return new Dataset({}, {}, {}, {}, null);
  }
}
