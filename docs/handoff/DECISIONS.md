# Decisions

## 2026-12-29: Annotations

- Add annotation: click the model or the floor (the grid around it), then type a short note there. Clicking a note edits it.
- A note is deleted from the 3D view with the ✕ shown on hover, or the trash button while editing it (or from the list). No confirmation: undo brings it back. In the 3D view, measurement comments have no ✕, so it is not mistaken for deleting the measurement.
- Adding and hiding notes are only in the bar beside the 3D view, not repeated in the panel.
- Each measurement can have a comment, shown under its value in the list and in the 3D view. It is optional: in the open row an Add annotation button below the distance turns into the text field, and the field's ✕ removes the comment and brings the button back.
- One Hide / Show annotations toggle covers both in the 3D view. It is not saved; a project always opens with them shown.
- Notes and comments are saved with the project. They are not in the CSV export.

## 2026-12-24: Diameter tool

- 3 points only, no 4th click.
- Show only the diameter, no radius anywhere.
- The last selected point is the one that can be moved.

## 2026-12-29: Diameter keeps its three points

- Replaces "the last selected point is the one that can be moved" above.
- All three clicked points stay visible, and each can be dragged over the model. The circle, its size and its centre follow.
- The centre is shown but cannot be dragged.
- Diameters saved after being resized the old way keep their saved size; their three points are placed evenly on the circle.

## 2026-12-29: Spline replaces Curve

- Works like a SolidWorks style spline: a start, an end and control points that sit off the curve and pull it, joined by dash-dot lines. All can be dragged.
- Any number of clicks along the curve; a right-click finishes it at the last one. The curve first passes through every click; its control points are worked out from them.
- The only value is the length along the curve, in the panel and in the CSV. The straight distance between the ends is not shown.
- The ends stay on the model. Control points move freely in the plane of the view.
- Curve measurements in saved projects still open and work, but new ones cannot be made.
