# OceanumParticleLayer

Animated particle layer for vector gridded data. Particles follow the vector field and can be coloured by magnitude.

## Basic usage — u/v components

```js
import { OceanumParticleLayer } from "@oceanum/layers";

const layer = new OceanumParticleLayer({
  id: "wind-particles",
  serviceUrl: "https://layers.oceanum.io",
  authHeaders: { Authorization: `Bearer ${token}` },
  layerId: "ecmwf_wind",
  xvector: "u10",
  yvector: "v10",
  time: new Date(),
  npart: 5000,
  speed: 2.0,
  size: 2,
  length: 16,
  colormap: {
    scale: ["#6271b7", "#53a553", "#a79d51", "#813a4e", "#754a93"],
    domain: [0, 5, 10, 15, 20],
  },
});
```

## Magnitude + direction

```js
const layer = new OceanumParticleLayer({
  id: "current-particles",
  serviceUrl: "https://layers.oceanum.io",
  authHeaders: { Authorization: `Bearer ${token}` },
  layerId: "ocean_currents",
  magnitude: "speed",
  direction: "dir",
  directionConvention: "NAUTICAL_FROM",
  time: new Date(),
  npart: 3000,
  speed: 1.5,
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
| `npart` | `number` | `1000` | Number of particles |
| `size` | `number` | `3` | Particle size in pixels |
| `length` | `number` | `12` | Particle trail length in frames |
| `color` | `number[]` | `[200,200,200]` | Fallback RGB colour when no colormap is set |

## Tips

- Increase `npart` for denser coverage at the cost of performance
- Use `speed` to match the visual animation to the data magnitude
- `length` controls how long the particle trails are — higher values give smoother-looking flow lines
- The `directionConvention` prop controls how direction values are interpreted (default `"NAUTICAL_FROM"`)
