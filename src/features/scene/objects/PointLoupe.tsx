import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useStores } from '@/hooks/useStores';
import type { Vec3 } from '@/types/geometry';
import { crosshairSvg } from './crosshair';

/** Size of the magnifier on screen, in CSS pixels. */
const SIZE = 150;
/** The zoomed view is drawn at up to this many times the screen resolution, then scaled down, for crisp edges. */
const SUPERSAMPLE = 2;

const ZOOM = 4;   // this is the default zoom i.e 4x zoom and its range is [1x- 4x] 
const MIN_ZOOM = 1;
/**
 * Once the main view shows less than this many model radii (top to bottom, at the point), the magnifiers stop getting
 * closer: they keep showing the same amount of the model, down to their least zoom.
 */
const FULL_ZOOM_VIEW = 0.8;
/** Space between the point and the round magnifier's rim, along the diagonal the magnifier sits on (CSS pixels). */
const RIM_GAP = 32;
/** How far the magnifier's box is offset from the point on each axis, so its rim is RIM_GAP from the point. */
const GAP = Math.max(0, (SIZE / 2 + RIM_GAP) / Math.SQRT2 - SIZE / 2);
/** Space between the magnifier and the viewport edge. */
const EDGE = 8;

/** The rectangular magnifier in the viewport's corner (CSS pixels). It zooms less, so it shows more around the point. */
const AREA_WIDTH = 300;
const AREA_HEIGHT = 200;
const AREA_ZOOM = 2;
/** Below 1 it shows more than the main view does, so there is still something to recognise close up. */
const AREA_MIN_ZOOM = 0.5;
/** It sits against the viewport's left edge, this far above the bottom (clear of the camera tools). */
const AREA_BOTTOM = 88;
/** The closest the point may get before it is hidden. */
const AREA_CLEARANCE = 16;

/** Drawn this wide in a magnifier's centre. */
const CROSSHAIR_SIZE = 48;

interface LoupeProps {
  point: Vec3;
  width: number;
  height: number;
  /** How much closer it looks than the main view, and the least it drops to as the main view zooms in. */
  zoom: number;
  minZoom: number;
  /** Its top-left corner for a point at (sx, sy) in a w × h viewport, or null when there is no room for it. */
  place: (sx: number, sy: number, w: number, h: number) => { left: number; top: number; borderRadius: string } | null;
}

/** Above-right of the point; flipped to the other side when there is no room. */
const placeBeside: LoupeProps['place'] = (sx, sy, w, h) => {
  if (w < SIZE + 2 * EDGE || h < SIZE + 2 * EDGE) return null;
  let left = sx + GAP;
  if (left + SIZE > w - EDGE) left = sx - GAP - SIZE;
  let top = sy - GAP - SIZE;
  if (top < EDGE) top = sy + GAP;
  return {
    left: Math.min(Math.max(left, EDGE), w - SIZE - EDGE),
    top: Math.min(Math.max(top, EDGE), h - SIZE - EDGE),
    borderRadius: '50%',
  };
};

/** Against the left edge, near the bottom; hidden while it would cover the point. Left out of small viewports. */
const placeAtSide: LoupeProps['place'] = (sx, sy, w, h) => {
  if (w < 2 * AREA_WIDTH || h < 2 * AREA_HEIGHT) return null;
  const top = h - AREA_HEIGHT - AREA_BOTTOM;
  const covered =
    sx < AREA_WIDTH + AREA_CLEARANCE && sy > top - AREA_CLEARANCE && sy < top + AREA_HEIGHT + AREA_CLEARANCE;
  // Only the corners away from the edge it is attached to are rounded.
  // Right side preview, switched off for now: it moved to the right edge instead of hiding.
  // if (covered) return { left: w - AREA_WIDTH, top, borderRadius: '12px 0 0 12px' };
  return covered ? null : { left: 0, top, borderRadius: '0 12px 12px 0' };
};

/** A small round close-up beside `point` that moves with it. */
export function PointLoupe({ point }: { point: Vec3 }) {
  return <Loupe point={point} width={SIZE} height={SIZE} zoom={ZOOM} minZoom={MIN_ZOOM} place={placeBeside} />;
}

/** A rectangular, less zoomed view of the area around `point`, attached to the viewport's left edge. */
export function AreaLoupe({ point }: { point: Vec3 }) {
  return (
    <Loupe
      point={point}
      width={AREA_WIDTH}
      height={AREA_HEIGHT}
      zoom={AREA_ZOOM}
      minZoom={AREA_MIN_ZOOM}
      place={placeAtSide}
    />
  );
}

const _projected = new THREE.Vector3();

/**
 * A magnifier for `point`: the scene re-rendered up to `zoom` times closer around it (supersampled for sharpness),
 * with a fine crosshair on the point itself, so it can be placed precisely.
 *
 * Each frame the zoomed view is drawn into a corner of the WebGL canvas and copied into the
 * magnifier's own 2D canvas, before the main view is drawn over that corner. Being a DOM element
 * above the point markers, the magnifier is never covered by them.
 */
function Loupe({ point, width, height, zoom, minZoom, place }: LoupeProps) {
  const { model } = useStores();
  const { gl, scene, camera, size } = useThree();
  const loupeCamera = useMemo(() => new THREE.PerspectiveCamera(), []);
  const frame = useRef<{ box: HTMLDivElement; canvas: HTMLCanvasElement } | null>(null);

  useEffect(() => {
    const parent = gl.domElement.parentElement;
    if (!parent) return;
    const box = document.createElement('div');
    box.setAttribute('aria-hidden', 'true');
    Object.assign(box.style, {
      position: 'absolute',
      left: '0',
      top: '0',
      width: `${width}px`,
      height: `${height}px`,
      zIndex: '200',
      pointerEvents: 'none',
      overflow: 'hidden',
      border: '2px solid white',
      boxShadow: '0 0 0 1px rgb(0 0 0 / 0.12), 0 6px 18px rgb(0 0 0 / 0.22)',
      background: '#eef0f3',
      visibility: 'hidden',
    });
    const canvas = document.createElement('canvas');
    Object.assign(canvas.style, { position: 'absolute', inset: '0', width: `${width}px`, height: `${height}px` });
    box.appendChild(canvas);
    box.insertAdjacentHTML('beforeend', crosshairSvg(
      CROSSHAIR_SIZE,
      `position:absolute;left:${(width - CROSSHAIR_SIZE) / 2}px;top:${(height - CROSSHAIR_SIZE) / 2}px`,
    ));
    parent.appendChild(box);
    frame.current = { box, canvas };
    return () => {
      box.remove();
      frame.current = null;
    };
  }, [gl, width, height]);

  // Before the main render (priority 1, from the axes gizmo's HUD), which then paints over the corner used here.
  useFrame(() => {
    const current = frame.current;
    if (!current || !(camera instanceof THREE.PerspectiveCamera)) return;
    const { width: w, height: h } = size;
    // Where the point is on screen, in CSS pixels from the top-left.
    _projected.set(point[0], point[1], point[2]).project(camera);
    const sx = ((_projected.x + 1) / 2) * w;
    const sy = ((1 - _projected.y) / 2) * h;

    const corner = place(sx, sy, w, h);
    if (!corner) {
      current.box.style.visibility = 'hidden';
      return;
    }
    current.box.style.borderRadius = corner.borderRadius;
    current.box.style.transform = `translate(${corner.left}px, ${corner.top}px)`;
    current.box.style.visibility = 'visible';

    // The same view, cropped to the area around the point.
    const depth = -_projected.set(point[0], point[1], point[2]).applyMatrix4(camera.matrixWorldInverse).z;
    const viewHeight = (2 * depth * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / camera.zoom;
    const closeness = Math.min(1, viewHeight / (model.boundingRadius * FULL_ZOOM_VIEW));
    const zoomNow = Math.max(minZoom, zoom * closeness);
    const cropW = width / zoomNow;
    const cropH = height / zoomNow;
    loupeCamera.copy(camera);
    loupeCamera.setViewOffset(w, h, sx - cropW / 2, sy - cropH / 2, cropW, cropH);

    // Drawn larger than shown when the canvas has room, then scaled down: smoother edges, finer detail.
    const scale = Math.max(1, Math.min(SUPERSAMPLE, Math.floor(Math.min(w / width, h / height))));
    const regionW = width * scale;
    const regionH = height * scale;

    // The main render leaves autoClear off (the HUD turns it off), so clear the corner to the background first.
    gl.setScissorTest(true);
    gl.setScissor(0, 0, regionW, regionH);
    gl.setViewport(0, 0, regionW, regionH);
    if (scene.background instanceof THREE.Color) gl.setClearColor(scene.background);
    gl.clear();
    gl.render(scene, loupeCamera);
    gl.setScissorTest(false);
    gl.setViewport(0, 0, w, h);

    // Copy that corner (the bottom-left of the drawing buffer) into the magnifier, scaling it down to fit.
    const dpr = gl.getPixelRatio();
    const pxW = Math.round(width * dpr);
    const pxH = Math.round(height * dpr);
    const sourceW = Math.round(regionW * dpr);
    const sourceH = Math.round(regionH * dpr);
    const { canvas } = current;
    if (canvas.width !== pxW) canvas.width = pxW;
    if (canvas.height !== pxH) canvas.height = pxH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(gl.domElement, 0, gl.domElement.height - sourceH, sourceW, sourceH, 0, 0, pxW, pxH);
  }, 0.5);

  return null;
}
