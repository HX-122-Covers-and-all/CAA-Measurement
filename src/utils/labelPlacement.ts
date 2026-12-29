/** A point or direction on screen in pixels, y pointing down. */
export type ScreenVec = readonly [number, number];

/** Clear space in pixels between a line and its label. */
const GAP = 8;
/** Below this many pixels, something counts as being on the line rather than to one side of it. */
const ON_LINE = 4;

/**
 * How far to move a label, from being centred on a line to sitting beside it, in pixels.
 *
 * It moves at a right angle to the line, just far enough for the whole label to clear it at any angle. It goes to the
 * side facing away from `avoid`, or upwards (rightwards beside a vertical line) when there is nothing to avoid.
 *
 * @param direction The line's direction on screen, any length; zero when the line points straight at the viewer.
 * @param size The label's width and height.
 * @param avoid Where the thing to keep clear of is, relative to the label's point on the line.
 */
export function labelOffset(direction: ScreenVec, size: ScreenVec, avoid?: ScreenVec): [number, number] {
  const length = Math.hypot(direction[0], direction[1]);
  let normal: [number, number] = length > 0 ? [direction[1] / length, -direction[0] / length] : [0, -1];

  const side = avoid ? normal[0] * avoid[0] + normal[1] * avoid[1] : 0;
  const isVertical = Math.abs(normal[1]) < 1e-3;
  const flip = Math.abs(side) > ON_LINE ? side > 0 : isVertical ? normal[0] < 0 : normal[1] > 0;
  if (flip) normal = [-normal[0], -normal[1]];

  const reach = GAP + (Math.abs(normal[0]) * size[0] + Math.abs(normal[1]) * size[1]) / 2;
  return [normal[0] * reach, normal[1] * reach];
}
