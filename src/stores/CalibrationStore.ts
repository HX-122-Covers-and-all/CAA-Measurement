import { makeAutoObservable } from 'mobx';
import type { PointEnd, Vec3 } from '@/types/geometry';
import { REFERENCES } from '@/config/products';
import type { CalibrationPoints, CalibrationReference, MeasureMode, ReferenceId, Unit } from '@/types/measurement';
import type { SavedCalibration } from '@/types/projectFile';
import { segmentLength } from '@/utils/geometry';
import { convertLength, toMeters } from '@/utils/units';
import type { RootStore } from './RootStore';

/** A reference object's height in `unit`, as shown and typed into the length field. */
export function referenceLength(id: ReferenceId, unit: Unit): string {
  return String(Math.round(convertLength(REFERENCES[id].inches, 'in', unit) * 100) / 100);
}

const EMPTY_POINTS: CalibrationPoints = { a: null, b: null };

/**
 * Scale calibration: two points on the model plus a real-world length for one chosen measure
 * (direct distance, or the ΔX / ΔY / ΔZ component between them).
 * `applied` is the scale in use; `draft` is what the user is editing in the Calibration step.
 */
export class CalibrationStore {
  applied: CalibrationPoints = EMPTY_POINTS;
  length: number | null = null;
  unit: Unit = 'in';
  mode: MeasureMode = 'euclidean';
  reference: CalibrationReference | null = null;

  draft: CalibrationPoints = EMPTY_POINTS;
  lengthInput = '';
  draftMode: MeasureMode = 'euclidean';
  draftReference: CalibrationReference | null = null;

  private readonly root: RootStore;

  constructor(root: RootStore) {
    this.root = root;
    makeAutoObservable<this, 'root'>(this, { root: false }, { autoBind: true });
  }

  /** Real-world metres per scene unit, from the chosen measure between the applied A and B. */
  get metersPerSceneUnit(): number | null {
    const { a, b } = this.applied;
    if (!a || !b || !this.length) return null;
    const sceneLength = segmentLength(a, b, this.mode);
    return sceneLength === 0 ? null : toMeters(this.length, this.unit) / sceneLength;
  }

  /** Scene length of the draft pair for `mode`, or null until both points are placed. */
  draftSceneLength(mode: MeasureMode): number | null {
    const { a, b } = this.draft;
    return a && b ? segmentLength(a, b, mode) : null;
  }

  get isCalibrated(): boolean {
    return this.metersPerSceneUnit !== null;
  }

  /** The next draft point a click will place, or null when both are placed. */
  get nextPoint(): PointEnd | null {
    if (!this.draft.a) return 'a';
    if (!this.draft.b) return 'b';
    return null;
  }

  pointStatus(end: PointEnd): 'placed' | 'next' | 'waiting' {
    if (this.draft[end]) return 'placed';
    return this.nextPoint === end ? 'next' : 'waiting';
  }

  get isPicking(): boolean {
    return this.root.workspace.step === 'calibrate' && this.nextPoint !== null;
  }

  get parsedLength(): number | null {
    const value = Number.parseFloat(this.lengthInput);
    return Number.isFinite(value) && value > 0 ? value : null;
  }

  get canApply(): boolean {
    return this.nextPoint === null && !this.isDraftApplied && this.parsedLength !== null && !!this.draftSceneLength(this.draftMode);
  }

  /** The draft is exactly the scale in use, so there is nothing to apply. */
  get isDraftApplied(): boolean {
    return (
      this.isCalibrated &&
      this.draft.a === this.applied.a &&
      this.draft.b === this.applied.b &&
      this.draftMode === this.mode &&
      this.draftReference === this.reference &&
      this.lengthInput === this.appliedLengthInput
    );
  }

  /** The length in use, in the unit shown on screen. */
  private get appliedLengthInput(): string {
    const { displayUnit } = this.root.workspace;
    if (this.length === null) return '';
    if (this.unit === displayUnit) return String(this.length);
    if (this.reference && this.reference !== 'custom') return referenceLength(this.reference, displayUnit);
    return String(Number(convertLength(this.length, this.unit, displayUnit).toFixed(4)));
  }

  get summary(): string | null {
    return this.length === null ? null : `${this.length} ${this.unit}`;
  }

  /** A reference object is stood on the floor, so its height is the vertical distance between A and B. */
  chooseReference(id: ReferenceId) {
    this.draftReference = id;
    this.draftMode = 'y';
    this.lengthInput = referenceLength(id, this.root.workspace.displayUnit);
  }

  toggleCustom() {
    if (this.draftReference === 'custom') {
      this.draftReference = null;
      this.lengthInput = '';
    } else {
      this.draftReference = 'custom';
    }
  }

  /** A reference object's height is converted; a typed length keeps its number and is read in the new unit. */
  onDisplayUnitChanged(unit: Unit) {
    if (this.draftReference && this.draftReference !== 'custom') {
      this.lengthInput = referenceLength(this.draftReference, unit);
    }
  }

  setDraftMode(mode: MeasureMode) {
    this.draftMode = mode;
  }

  placePoint(point: Vec3) {
    const end = this.nextPoint;
    if (!end) return;
    this.recordDraftForUndo();
    this.draft = { ...this.draft, [end]: point };
  }

  repick(end: PointEnd) {
    this.recordDraftForUndo();
    this.draft = { ...this.draft, [end]: null };
  }

  moveDraftPoint(end: PointEnd, point: Vec3) {
    if (this.draft[end]) this.draft = { ...this.draft, [end]: point };
  }

  setLengthInput(value: string) {
    this.lengthInput = value;
  }

  apply() {
    if (!this.canApply) return;
    this.applied = { ...this.draft };
    this.length = this.parsedLength;
    this.unit = this.root.workspace.displayUnit;
    this.mode = this.draftMode;
    this.reference = this.draftReference;
  }

  /** Starts editing from the scale currently in use. */
  beginEdit() {
    this.draft = { ...this.applied };
    this.lengthInput = this.appliedLengthInput;
    this.draftMode = this.mode;
    this.draftReference = this.reference;
  }

  reset() {
    this.applied = EMPTY_POINTS;
    this.length = null;
    this.unit = 'in';
    this.mode = 'euclidean';
    this.reference = null;
    this.draft = EMPTY_POINTS;
    this.lengthInput = '';
    this.draftMode = 'euclidean';
    this.draftReference = null;
  }

  /** Moves both the applied and the draft points with `remap`. */
  remapPoints(remap: (point: Vec3) => Vec3) {
    const map = (point: Vec3 | null) => (point ? remap(point) : null);
    this.applied = { a: map(this.applied.a), b: map(this.applied.b) };
    this.draft = { a: map(this.draft.a), b: map(this.draft.b) };
  }

  toJSON(): SavedCalibration {
    return {
      calA: this.applied.a,
      calB: this.applied.b,
      calLength: this.length,
      calUnit: this.unit,
      calMode: this.mode,
      calReference: this.reference,
    };
  }

  load(saved: SavedCalibration) {
    this.applied = { a: saved.calA, b: saved.calB };
    this.length = saved.calLength;
    this.unit = saved.calUnit;
    this.mode = saved.calMode ?? 'y';
    this.reference = saved.calReference ?? (saved.calLength === null ? null : 'custom');
    this.beginEdit();
  }

  private recordDraftForUndo() {
    const previous = this.draft;
    this.root.history.push(() => {
      this.draft = previous;
    });
  }
}
