# @oceanum/layers

Deck.gl composite layers for visualising gridded ocean and atmospheric data from [Oceanum](https://oceanum.io) datamesh services.

Each layer connects to a remote zarr service, opens a dataset, and automatically slices data based on the current viewport, time step, and vertical level. Rendering is delegated to the low-level [@oceanum/deck-gl-grid](https://github.com/oceanum/deck-gl-grid) layers.

## Features

- **Automatic viewport slicing** — only fetches data visible in the current map view
- **Time and level selection** — snaps to the nearest available time step
- **Instance discovery** — automatically resolves the latest forecast run
- **Debounced updates** — configurable debounce prevents excessive fetches during pan/zoom
- **Error handling** — structured error callbacks for metadata, chunk, and variable errors
- **Colormaps** — flexible colour mapping via [chroma-js](https://gka.github.io/chroma.js/) scales

## Installation

```bash
npm install @oceanum/layers
```

### Peer dependencies

```bash
npm install @deck.gl/core @deck.gl/layers @luma.gl/core
```

## Quick start

```js
import DeckGL from "@deck.gl/react";
import { OceanumPcolorLayer } from "@oceanum/layers";

const layer = new OceanumPcolorLayer({
  id: "sst",
  serviceUrl: "https://layers.oceanum.io",
  authHeaders: { Authorization: `Bearer ${token}` },
  layerId: "sst_global",
  magnitude: "sst",
  time: new Date(),
  colormap: {
    scale: ["#0000ff", "#00ff00", "#ff0000"],
    domain: [0, 15, 30],
  },
});

<DeckGL layers={[layer]} />;
```

## Layers

| Layer | Description | Variable props |
| --- | --- | --- |
| `OceanumPcolorLayer` | Pseudocolour heatmap | `magnitude` or `xvector` + `yvector` |
| `OceanumParticleLayer` | Animated particles following a vector field | `xvector` + `yvector` or `magnitude` + `direction` |
| `OceanumPartmeshLayer` | Instanced particle mesh (GPU-efficient) | `xvector` + `yvector` or `magnitude` + `direction` |
| `OceanumContourLayer` | Isolines with optional labels | `magnitude` or `xvector` + `yvector` |

See the **Tutorials** section for detailed usage of each layer.

## Colormap

All layers accept a `colormap` prop:

```js
colormap: {
  scale: ["#6271b7", "#53a553", "#a79d51", "#813a4e", "#754a93"],
  domain: [0, 5, 10, 15, 20],
}
```

- **`scale`** — array of CSS colour strings (hex, rgb, named) passed to chroma-js
- **`domain`** — breakpoint values corresponding to each colour stop

## Scale and offset

Data values are transformed before colour mapping as: `value * scale + offset`.

```js
scale: 1.94384,  // m/s → knots
offset: 0,
```

## Error handling

```js
errorHandlers: {
  onMetadataError: (err) => console.error("Metadata:", err.message),
  onChunkError: (err) => console.warn("Chunk:", err.message),
  onVariableError: (err) => console.warn("Variable:", err.message),
  onValidationError: (err) => console.error("Validation:", err.message),
}
```

## Data load callback

```js
onDataLoad: ({ dataset, times, nlevels, instance }) => {
  console.log(`Loaded ${times.length} time steps, ${nlevels} levels`);
  console.log(`Instance: ${instance}`);
}
```
