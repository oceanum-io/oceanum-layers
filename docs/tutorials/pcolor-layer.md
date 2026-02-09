# OceanumPcolorLayer

Pseudocolour (heatmap) layer for scalar gridded data.

## Basic usage — scalar variable

```js
import { OceanumPcolorLayer } from "@oceanum/layers";

const layer = new OceanumPcolorLayer({
  id: "sst",
  serviceUrl: "https://layers.oceanum.io",
  authHeaders: { Authorization: `Bearer ${token}` },
  layerId: "sst_global",
  magnitude: "sst",
  time: new Date(),
  colormap: {
    scale: ["#0000ff", "#00ff00", "#ffff00", "#ff0000"],
    domain: [0, 10, 20, 30],
  },
  opacity: 0.8,
  pickable: true,
});
```

## Vector magnitude

When using vector components, the layer computes magnitude internally:

```js
const layer = new OceanumPcolorLayer({
  id: "wind-speed",
  serviceUrl: "https://layers.oceanum.io",
  authHeaders: { Authorization: `Bearer ${token}` },
  layerId: "ecmwf_wind",
  xvector: "u10",
  yvector: "v10",
  time: new Date(),
  scale: 1.94384, // m/s → knots
  colormap: {
    scale: ["#6271b7", "#53a553", "#a79d51", "#813a4e", "#754a93"],
    domain: [0, 5, 10, 15, 20],
  },
});
```

## Layer-specific props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `color` | `number[]` | `[200,200,200]` | Fallback RGB colour when no colormap is set |
| `material` | `boolean` | `false` | deck.gl material for lighting |
