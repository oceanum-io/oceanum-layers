# OceanumContourLayer

Contour (isoline) layer for scalar gridded data. Renders isolines at specified data values with optional labels and colour mapping.

## Basic usage

```js
import { OceanumContourLayer } from "@oceanum/layers";

const layer = new OceanumContourLayer({
  id: "pressure-contours",
  serviceUrl: "https://layers.oceanum.io",
  authHeaders: { Authorization: `Bearer ${token}` },
  layerId: "ecmwf_pressure",
  magnitude: "msl",
  time: new Date(),
  levels: [990, 995, 1000, 1005, 1010, 1015, 1020, 1025, 1030],
  colormap: {
    scale: ["#0000ff", "#00ff00", "#ff0000"],
    domain: [990, 1010, 1030],
  },
  labelSize: 14,
  labelColor: [255, 255, 255, 255],
  numLabels: 2,
});
```

## Smoothed contours

Enable smoothing for visually cleaner isolines:

```js
const layer = new OceanumContourLayer({
  id: "wave-contours",
  serviceUrl: "https://layers.oceanum.io",
  authHeaders: { Authorization: `Bearer ${token}` },
  layerId: "wave_height",
  magnitude: "hs",
  time: new Date(),
  levels: [0.5, 1, 1.5, 2, 3, 4, 5, 6, 8],
  smoothing: true,
  colormap: {
    scale: ["#00ff00", "#ffff00", "#ff0000"],
    domain: [0, 4, 8],
  },
});
```

## Vector magnitude contours

Use vector components to contour the computed magnitude:

```js
const layer = new OceanumContourLayer({
  id: "wind-speed-contours",
  serviceUrl: "https://layers.oceanum.io",
  authHeaders: { Authorization: `Bearer ${token}` },
  layerId: "ecmwf_wind",
  xvector: "u10",
  yvector: "v10",
  time: new Date(),
  levels: [5, 10, 15, 20, 25, 30],
  scale: 1.94384, // m/s → knots
  colormap: {
    scale: ["#6271b7", "#53a553", "#a79d51", "#813a4e"],
    domain: [0, 10, 20, 30],
  },
});
```

## Layer-specific props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `levels` | `number[]` | `[]` | Data values at which to draw contour lines |
| `labelSize` | `number` | `12` | Font size for contour labels in pixels |
| `labelColor` | `number[]` | `[255,255,255,255]` | RGBA colour for contour labels |
| `smoothing` | `boolean` | `false` | Apply smoothing to contour lines |
| `numLabels` | `number` | `1` | Number of labels per contour line |
| `color` | `number[]` | `[200,200,200]` | Fallback RGB colour when no colormap is set |

## Tips

- The `levels` array defines which data values get contour lines — choose values that make sense for your data range
- Use `scale` and `offset` to convert units before contouring (e.g. m/s to knots)
- Combine with `OceanumPcolorLayer` for a filled heatmap with contour lines overlaid
