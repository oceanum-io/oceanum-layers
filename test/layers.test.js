import { describe, it, expect } from 'vitest';

/**
 * Layer class tests — validate prop definitions, variable validation,
 * and datakeys construction. These don't require a GPU context since
 * we test the class methods directly without instantiating deck.gl.
 */

// Import the layer classes directly to test their static properties and methods
import DatameshPcolorLayer from '../src/datamesh-pcolor-layer.js';
import DatameshParticleLayer from '../src/datamesh-particle-layer.js';
import DatameshPartmeshLayer from '../src/datamesh-partmesh-layer.js';
import DatameshContourLayer from '../src/datamesh-contour-layer.js';

describe('DatameshPcolorLayer', () => {
  it('has correct layer name', () => {
    expect(DatameshPcolorLayer.layerName).toBe('DatameshPcolorLayer');
  });

  it('has required default props', () => {
    const props = DatameshPcolorLayer.defaultProps;
    expect(props.variable).toBeDefined();
    expect(props.serviceUrl).toBeDefined();
    expect(props.datasource).toBeDefined();
    expect(props.color).toBeDefined();
  });

  it('validates missing variable', () => {
    const layer = Object.create(DatameshPcolorLayer.prototype);
    const result = layer._validateVariableProps({});
    expect(result).toContain('variable');
  });

  it('validates valid variable', () => {
    const layer = Object.create(DatameshPcolorLayer.prototype);
    const result = layer._validateVariableProps({ variable: 'hs' });
    expect(result).toBeNull();
  });

  it('detects variable prop changes', () => {
    const layer = Object.create(DatameshPcolorLayer.prototype);
    expect(
      layer._variablePropsChanged({ variable: 'hs' }, { variable: 'tp' }),
    ).toBe(true);
    expect(
      layer._variablePropsChanged({ variable: 'hs' }, { variable: 'hs' }),
    ).toBe(false);
  });

  it('builds scalar datakeys', () => {
    const layer = Object.create(DatameshPcolorLayer.prototype);
    layer.props = { variable: 'temperature' };
    const dk = layer._buildDatakeys({ x: 'lon', y: 'lat' });
    expect(dk).toEqual({ x: 'lon', y: 'lat', c: 'temperature' });
  });
});

describe('DatameshParticleLayer', () => {
  it('has correct layer name', () => {
    expect(DatameshParticleLayer.layerName).toBe('DatameshParticleLayer');
  });

  it('validates: requires at least one variable pair', () => {
    const layer = Object.create(DatameshParticleLayer.prototype);
    const result = layer._validateVariableProps({});
    expect(result).toContain('uVariable');
  });

  it('validates: rejects both pairs', () => {
    const layer = Object.create(DatameshParticleLayer.prototype);
    const result = layer._validateVariableProps({
      uVariable: 'u',
      vVariable: 'v',
      magnitudeVariable: 'mag',
      directionVariable: 'dir',
    });
    expect(result).toContain('not both');
  });

  it('validates: accepts u/v pair', () => {
    const layer = Object.create(DatameshParticleLayer.prototype);
    const result = layer._validateVariableProps({
      uVariable: 'u10',
      vVariable: 'v10',
    });
    expect(result).toBeNull();
  });

  it('validates: accepts magnitude/direction pair', () => {
    const layer = Object.create(DatameshParticleLayer.prototype);
    const result = layer._validateVariableProps({
      magnitudeVariable: 'wspd',
      directionVariable: 'wdir',
    });
    expect(result).toBeNull();
  });

  it('builds vector datakeys for u/v', () => {
    const layer = Object.create(DatameshParticleLayer.prototype);
    layer.props = { uVariable: 'u10', vVariable: 'v10' };
    const dk = layer._buildDatakeys({ x: 'lon', y: 'lat' });
    expect(dk).toEqual({ x: 'lon', y: 'lat', u: 'u10', v: 'v10' });
  });

  it('builds vector datakeys for mag/dir', () => {
    const layer = Object.create(DatameshParticleLayer.prototype);
    layer.props = { magnitudeVariable: 'wspd', directionVariable: 'wdir' };
    const dk = layer._buildDatakeys({ x: 'lon', y: 'lat' });
    expect(dk).toEqual({ x: 'lon', y: 'lat', m: 'wspd', d: 'wdir' });
  });

  it('detects variable prop changes', () => {
    const layer = Object.create(DatameshParticleLayer.prototype);
    expect(
      layer._variablePropsChanged(
        { uVariable: 'u10', vVariable: 'v10' },
        { uVariable: 'u10', vVariable: 'v10' },
      ),
    ).toBe(false);
    expect(
      layer._variablePropsChanged(
        { uVariable: 'u10', vVariable: 'v10' },
        { uVariable: 'uas', vVariable: 'v10' },
      ),
    ).toBe(true);
  });
});

describe('DatameshPartmeshLayer', () => {
  it('has correct layer name', () => {
    expect(DatameshPartmeshLayer.layerName).toBe('DatameshPartmeshLayer');
  });

  it('validates same as ParticleLayer', () => {
    const layer = Object.create(DatameshPartmeshLayer.prototype);
    expect(layer._validateVariableProps({})).toContain('uVariable');
    expect(
      layer._validateVariableProps({ uVariable: 'u', vVariable: 'v' }),
    ).toBeNull();
  });
});

describe('DatameshContourLayer', () => {
  it('has correct layer name', () => {
    expect(DatameshContourLayer.layerName).toBe('DatameshContourLayer');
  });

  it('validates missing variable', () => {
    const layer = Object.create(DatameshContourLayer.prototype);
    expect(layer._validateVariableProps({})).toContain('variable');
  });

  it('validates valid variable', () => {
    const layer = Object.create(DatameshContourLayer.prototype);
    expect(layer._validateVariableProps({ variable: 'msl' })).toBeNull();
  });

  it('builds scalar datakeys', () => {
    const layer = Object.create(DatameshContourLayer.prototype);
    layer.props = { variable: 'msl' };
    const dk = layer._buildDatakeys({ x: 'longitude', y: 'latitude' });
    expect(dk).toEqual({ x: 'longitude', y: 'latitude', c: 'msl' });
  });

  it('has contour-specific default props', () => {
    const props = DatameshContourLayer.defaultProps;
    expect(props.levels).toBeDefined();
    expect(props.labelSize).toBeDefined();
    expect(props.smoothing).toBeDefined();
  });
});
