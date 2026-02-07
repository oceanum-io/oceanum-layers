/**
 * Example application demonstrating @oceanum/deck-gl-datamesh-layers.
 *
 * Prerequisites:
 *   - A running zarr service with accessible datamesh datasources
 *   - A valid auth token (if required)
 *
 * To run:
 *   npm run example
 */

import React, { useState, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import DeckGL from '@deck.gl/react';
import { MapView } from '@deck.gl/core';
import {
  DatameshPcolorLayer,
  DatameshParticleLayer,
  DatameshContourLayer,
} from '../src/index.js';

// Replace with your zarr service URL and auth token
const SERVICE_URL = null; // e.g. 'https://zarr.datamesh.oceanum.io'
const AUTH_HEADERS = {}; // e.g. { Authorization: 'Bearer YOUR_TOKEN' }

const INITIAL_VIEW_STATE = {
  longitude: 174,
  latitude: -41,
  zoom: 5,
  pitch: 0,
  bearing: 0,
};

function App() {
  const [time, setTime] = useState('2024-01-15T00:00:00Z');
  const [level, setLevel] = useState(0);
  const [availableTimes, setAvailableTimes] = useState([]);
  const [nlevels, setNlevels] = useState(0);
  const [activeLayer, setActiveLayer] = useState('pcolor');

  const handleDataLoad = useCallback(({ times, nlevels, instance }) => {
    setAvailableTimes(times);
    setNlevels(nlevels);
    console.log(`Loaded instance: ${instance}, ${times.length} time steps, ${nlevels} levels`);
  }, []);

  const errorHooks = {
    onMetadataError: (err) => console.error('Metadata error:', err.message),
    onChunkError: (err) => console.warn('Chunk error:', err.message),
    onVariableError: (err) => console.error('Variable error:', err.message, 'Available:', err.availableVariables),
    onValidationError: (err) => console.error('Validation error:', err.message),
  };

  if (!SERVICE_URL) {
    return (
      <div style={{ padding: 40, fontFamily: 'sans-serif' }}>
        <h2>deck-gl-datamesh-layers Example</h2>
        <p>
          To run this example, edit <code>examples/app.jsx</code> and set
          the <code>SERVICE_URL</code> to your zarr service endpoint.
        </p>
        <pre>{`const SERVICE_URL = 'https://zarr.datamesh.oceanum.io';
const AUTH_HEADERS = { Authorization: 'Bearer YOUR_TOKEN' };`}</pre>
      </div>
    );
  }

  const layers = [];

  if (activeLayer === 'pcolor') {
    layers.push(
      new DatameshPcolorLayer({
        id: 'wave-height',
        serviceUrl: SERVICE_URL,
        authHeaders: AUTH_HEADERS,
        datasource: 'oceanum_wave_glob05',
        variable: 'hs',
        time,
        level,
        colormap: {
          scale: [
            '#313695', '#4575b4', '#74add1', '#abd9e9',
            '#fee090', '#fdae61', '#f46d43', '#d73027',
          ],
          domain: [0, 1, 2, 3, 4, 5, 6, 8],
        },
        opacity: 0.8,
        pickable: true,
        onDataLoad: handleDataLoad,
        onError: errorHooks,
      }),
    );
  }

  if (activeLayer === 'particle') {
    layers.push(
      new DatameshParticleLayer({
        id: 'wind',
        serviceUrl: SERVICE_URL,
        authHeaders: AUTH_HEADERS,
        datasource: 'oceanum_era5_wind10m',
        uVariable: 'u10',
        vVariable: 'v10',
        time,
        npart: 5000,
        speed: 2.0,
        colormap: {
          scale: ['#f7fbff', '#6baed6', '#08306b'],
          domain: [0, 10, 25],
        },
        onDataLoad: handleDataLoad,
        onError: errorHooks,
      }),
    );
  }

  if (activeLayer === 'contour') {
    layers.push(
      new DatameshContourLayer({
        id: 'pressure',
        serviceUrl: SERVICE_URL,
        authHeaders: AUTH_HEADERS,
        datasource: 'oceanum_era5_msl',
        variable: 'msl',
        time,
        levels: [990, 995, 1000, 1005, 1010, 1015, 1020, 1025, 1030],
        colormap: {
          scale: ['#313695', '#74add1', '#fee090', '#d73027'],
          domain: [990, 1000, 1015, 1030],
        },
        onDataLoad: handleDataLoad,
        onError: errorHooks,
      }),
    );
  }

  const timeIndex = availableTimes.findIndex(
    (t) => t.toISOString() === new Date(time).toISOString(),
  );

  return (
    <>
      <div className="controls">
        <label>
          Layer:
          <select value={activeLayer} onChange={(e) => setActiveLayer(e.target.value)}>
            <option value="pcolor">Pcolor (scalar)</option>
            <option value="particle">Particle (vector)</option>
            <option value="contour">Contour (scalar)</option>
          </select>
        </label>

        {availableTimes.length > 0 && (
          <label>
            Time: {new Date(time).toISOString().slice(0, 16)}
            <br />
            <input
              type="range"
              min={0}
              max={availableTimes.length - 1}
              value={Math.max(0, timeIndex)}
              onChange={(e) =>
                setTime(availableTimes[e.target.value].toISOString())
              }
            />
          </label>
        )}

        {nlevels > 1 && (
          <label>
            Level: {level}
            <br />
            <input
              type="range"
              min={0}
              max={nlevels - 1}
              value={level}
              onChange={(e) => setLevel(Number(e.target.value))}
            />
          </label>
        )}
      </div>

      <DeckGL
        initialViewState={INITIAL_VIEW_STATE}
        controller={true}
        layers={layers}
        views={new MapView({ repeat: true })}
      />
    </>
  );
}

const root = createRoot(document.getElementById('app'));
root.render(<App />);
