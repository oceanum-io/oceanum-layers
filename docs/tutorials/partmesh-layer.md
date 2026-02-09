# OceanumPartmeshLayer

Animated particle-mesh layer for vector gridded data. Similar to `OceanumParticleLayer` but uses instanced mesh rendering, which can be more performant for large particle counts.

## Basic usage

```js
import { OceanumPartmeshLayer } from "@oceanum/layers";

const layer = new OceanumPartmeshLayer({
  id: "wind-partmesh",
  serviceUrl: "https://layers.oceanum.io",
  authHeaders: { Authorization: `Bearer ${token}` },
  layerId: "ecmwf_wind",
  xvector: "u10",
  yvector: "v10",
  time: new Date(),
  speed: 2.0,
  size: 3,
  colormap: {
    scale: ["#6271b7", "#53a553", "#a79d51", "#813a4e", "#754a93"],
    domain: [0, 5, 10, 15, 20],
  },
});
```

## Magnitude + direction

```js
const layer = new OceanumPartmeshLayer({
  id: "current-partmesh",
  serviceUrl: "https://layers.oceanum.io",
  authHeaders: { Authorization: `Bearer ${token}` },
  layerId: "ocean_currents",
  magnitude: "speed",
  direction: "dir",
  directionConvention: "NAUTICAL_FROM",
  time: new Date(),
  speed: 1.0,
  colormap: {
    scale: ["#0000ff", "#00ffff", "#ff0000"],
    domain: [0, 0.5, 1.5],
  },
});
```

## Layer-specific props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `speed` | `number` | `1.0` | Animation speed multiplier |
| `size` | `number` | `3` | Particle size in pixels |
| `color` | `number[]` | `[200,200,200]` | Fallback RGB colour when no colormap is set |

## Particle vs Partmesh

Both layers visualise vector fields with animated particles. The key differences:

- **OceanumParticleLayer** — renders particles as WebGL points with trails. Supports `npart` and `length` props for controlling density and trail length.
- **OceanumPartmeshLayer** — renders particles as instanced meshes. Can be more GPU-efficient for very large particle counts but does not support trail length.

Choose `OceanumPartmeshLayer` when you need high particle density with good GPU performance, and `OceanumParticleLayer` when you want smooth flow-line trails.
