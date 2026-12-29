# Point magnifier zoom

While a point is dragged, a round magnifier beside it shows a close-up of the model with a crosshair on the point.
The code is in `src/features/scene/objects/PointLoupe.tsx`.

## Zoom level

The zoom is relative to the main view. It is **4x** by default and drops smoothly to **1x** as the main view zooms in.
There are no fixed steps.

| Main view height at the point | Magnifier zoom |
|---|---|
| 0.8 × model radius or more (zoomed out) | 4x |
| 0.6 × model radius | 3x |
| 0.4 × model radius | 2x |
| 0.2 × model radius or less (very close) | 1x |

The zoom drops because the main view is already close by then, and staying at 4x would mostly show blurry texture.
Between 4x and 1x the magnifier keeps showing the same amount of the model.

## How it is calculated

```
viewHeight = height of the scene visible in the main view, at the point's distance
closeness  = min(1, viewHeight / (model radius × FULL_ZOOM_VIEW))
zoomNow    = max(MIN_ZOOM, ZOOM × closeness)
```

Each frame, an area of `SIZE / zoomNow` pixels around the point is rendered again to fill the magnifier. At 4x, a
37.5 px area fills the 150 px circle.

## Settings

| Constant | Value | Effect |
|---|---|---|
| `ZOOM` | 4 | The maximum zoom. |
| `MIN_ZOOM` | 1 | The lowest zoom. Set it equal to `ZOOM` for a constant zoom. |
| `FULL_ZOOM_VIEW` | 0.8 | When the zoom starts to drop. A smaller value keeps the maximum zoom for longer. |
| `SIZE` | 150 | Diameter of the magnifier in CSS pixels. |
| `SUPERSAMPLE` | 2 | Sharpness only. It does not change the zoom. |

## Rectangular preview (switched off)

`AreaLoupe`, the wider preview on the left edge of the viewport, uses the same formula with `AREA_ZOOM` (2x) and
`AREA_MIN_ZOOM` (0.5x). It is commented out in `src/features/scene/objects/DraggablePointMarker.tsx`. To bring it back,
uncomment both the import and the `<AreaLoupe />` line.
