import { describe, it, expect } from 'vitest';
import {
  buildScalarDatakeys,
  buildVectorDatakeys,
  getVariableNames,
} from '../src/utils/coordinates.js';

describe('buildScalarDatakeys', () => {
  it('builds datakeys for a scalar variable', () => {
    const result = buildScalarDatakeys(
      { x: 'longitude', y: 'latitude' },
      'temperature',
    );
    expect(result).toEqual({
      x: 'longitude',
      y: 'latitude',
      c: 'temperature',
    });
  });
});

describe('buildVectorDatakeys', () => {
  it('builds datakeys for u/v components', () => {
    const result = buildVectorDatakeys(
      { x: 'lon', y: 'lat' },
      { uVariable: 'u10', vVariable: 'v10' },
    );
    expect(result).toEqual({ x: 'lon', y: 'lat', u: 'u10', v: 'v10' });
  });

  it('builds datakeys for magnitude/direction', () => {
    const result = buildVectorDatakeys(
      { x: 'lon', y: 'lat' },
      { magnitudeVariable: 'wspd', directionVariable: 'wdir' },
    );
    expect(result).toEqual({ x: 'lon', y: 'lat', m: 'wspd', d: 'wdir' });
  });
});

describe('getVariableNames', () => {
  it('returns scalar variable', () => {
    expect(getVariableNames({ variable: 'hs' })).toEqual(['hs']);
  });

  it('returns u/v variables', () => {
    expect(
      getVariableNames({ uVariable: 'u10', vVariable: 'v10' }),
    ).toEqual(['u10', 'v10']);
  });

  it('returns magnitude/direction variables', () => {
    expect(
      getVariableNames({
        magnitudeVariable: 'wspd',
        directionVariable: 'wdir',
      }),
    ).toEqual(['wspd', 'wdir']);
  });

  it('returns empty for no variable props', () => {
    expect(getVariableNames({})).toEqual([]);
  });
});
