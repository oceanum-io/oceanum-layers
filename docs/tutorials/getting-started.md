## Overview

`@oceanum/layers` provides four deck.gl composite layers that connect to Oceanum datamesh zarr services. All layers share a common base class (`OceanumBaseLayer`) that handles:

1. **Dataset discovery** — connects to a zarr proxy service and opens the dataset
2. **Instance resolution** — automatically selects the latest forecast run if not specified
3. **Coordinate loading** — reads longitude, latitude, time, and level coordinates
4. **Viewport slicing** — only fetches data tiles visible in the current map view
5. **Debounced updates** — prevents excessive fetches during rapid pan/zoom

You never interact with the base class directly. Instead, use one of the four concrete layers.

## Common props

All layers inherit these props from `OceanumBaseLayer`:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `serviceUrl` | `string` | — | Base URL of the zarr proxy service |
| `authHeaders` | `object` | `{}` | HTTP headers for authentication |
| `layerId` | `string` | — | Identifier of the cached dataset on the service |
| `instance` | `string` | `null` | Specific forecast run. If omitted, the latest is used |
| `time` | `Date\|string` | `null` | Target time step (nearest is selected) |
| `level` | `number` | `0` | Vertical level index (0-based) |
| `colormap` | `object` | `null` | `{ scale: string[], domain: number[] }` |
| `opacity` | `number` | `1.0` | Layer opacity |
| `scale` | `number` | `1.0` | Multiplicative scale for data values |
| `offset` | `number` | `0.0` | Additive offset for data values |
| `altitude` | `number` | `0.0` | Altitude offset in metres |
| `globalWrap` | `boolean` | `false` | Wrap data across the antimeridian |
| `pickable` | `boolean` | `false` | Enable pointer events |
| `visible` | `boolean` | `true` | Show/hide the layer |
| `viewportPadding` | `number` | `0.1` | Fractional padding for prefetching |
| `debounceWait` | `number` | `100` | Debounce delay in ms |
| `onDataLoad` | `function` | `null` | Callback after metadata loads |
| `errorHandlers` | `object` | `null` | Error handler callbacks |

### Variable props

Each layer requires data variable names to be specified. There are two conventions:

**Scalar layers** (Pcolor, Contour):
- `magnitude` — a single scalar variable name, **or**
- `xvector` + `yvector` — two vector component variable names (magnitude is computed)

**Vector layers** (Particle, Partmesh):
- `xvector` + `yvector` — u/v component variable names, **or**
- `magnitude` + `direction` — speed and direction variable names

## Connecting to a service

All layers connect to a zarr proxy service that serves cached datasets. The service URL and authentication headers are passed as props:

```js
import { OceanumPcolorLayer } from "@oceanum/layers";

const layer = new OceanumPcolorLayer({
  id: "my-layer",
  serviceUrl: "https://layers.oceanum.io",
  authHeaders: {
    Authorization: `Bearer ${myToken}`,
  },
  layerId: "ecmwf_wind",
  // ... other props
});
```

The layer will:
1. Fetch `.zmetadata` from `{serviceUrl}/zarr/{layerId}`
2. Discover available instances (forecast runs) if `instance` is not set
3. Open the dataset via `@oceanum/datamesh` `Dataset.zarr()`
4. Load coordinate arrays and fire `onDataLoad`
5. Slice data for the current viewport and render

## Time selection

Pass a `Date` object or ISO-8601 string. The layer snaps to the nearest available time step:

```js
time: new Date("2024-01-15T12:00:00Z")
// or
time: "2024-01-15T12:00:00Z"
```

Use the `onDataLoad` callback to discover available times:

```js
onDataLoad: ({ times }) => {
  console.log("Available times:", times);
  // times is an array of Date objects
}
```

## Error handling

Provide an `errorHandlers` object with callbacks for different error types:

```js
errorHandlers: {
  onMetadataError: (err) => {
    // Dataset could not be opened
    console.error(err.message, err.cause);
  },
  onChunkError: (err) => {
    // A data chunk failed to load
    console.warn(err.message, err.layerId);
  },
  onVariableError: (err) => {
    // Requested variable not found in dataset
    console.warn(err.variable, "not in", err.availableVariables);
  },
  onValidationError: (err) => {
    // Layer props are invalid
    console.error(err.message);
  },
}
```
