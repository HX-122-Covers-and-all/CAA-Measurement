import { makeAutoObservable, observableRef, observableShallow } from 'mobx';
import type { Annotation } from '@/types/annotation';
import type { Vec3 } from '@/types/geometry';
import { makeId } from '@/utils/ids';
import type { RootStore } from './RootStore';

/**
 * Notes pinned in the 3D view. Adding one takes two steps: click where it goes, then type its text there.
 * Items are replaced (never mutated) on change.
 */
export class AnnotationStore {
  items: Annotation[] = [];
  /** Whether notes, including the comments on measurements, are shown in the 3D view. */
  visible = true;
  /** Waiting for a click that says where the new note goes. */
  isPlacing = false;
  /** Where the new note goes, while its text is being typed. */
  draftPoint: Vec3 | null = null;
  /** The note whose text is being changed. */
  editingId: string | null = null;

  private readonly root: RootStore;

  constructor(root: RootStore) {
    this.root = root;
    makeAutoObservable<this, 'root'>(
      this,
      { root: false, items: observableShallow, draftPoint: observableRef },
      { autoBind: true },
    );
  }

  /** Waits for a click to pin a new note. Shows the notes, or the new one would vanish once it is typed. */
  startAdding() {
    this.root.measurements.cancelPlacing();
    this.root.measurements.select(null);
    this.cancel();
    this.visible = true;
    this.isPlacing = true;
  }

  placePoint(point: Vec3) {
    if (!this.isPlacing) return;
    this.isPlacing = false;
    this.draftPoint = point;
  }

  /** Adds the note being typed; with no text there is none. */
  finishAdding(text: string) {
    const point = this.draftPoint;
    this.draftPoint = null;
    const trimmed = text.trim();
    if (!point || !trimmed) return;
    const annotation: Annotation = { id: makeId(), text: trimmed, point };
    this.items.push(annotation);
    this.root.history.push(() => {
      this.items = this.items.filter((item) => item.id !== annotation.id);
    });
  }

  startEditing(id: string) {
    this.cancel();
    this.visible = true;
    this.editingId = id;
  }

  /** Saves the text being changed; an empty one keeps the old text. */
  finishEditing(text: string) {
    const before = this.items.find((item) => item.id === this.editingId);
    this.editingId = null;
    const trimmed = text.trim();
    if (!before || !trimmed || trimmed === before.text) return;
    this.replace({ ...before, text: trimmed });
    this.root.history.push(() => this.replace(before));
  }

  /** Stops adding or editing without saving. */
  cancel() {
    this.isPlacing = false;
    this.draftPoint = null;
    this.editingId = null;
  }

  remove(id: string) {
    const index = this.items.findIndex((item) => item.id === id);
    if (index < 0) return;
    const [removed] = this.items.splice(index, 1);
    if (this.editingId === id) this.editingId = null;
    this.root.history.push(() => {
      this.items.splice(index, 0, removed);
    });
  }

  toggleVisible() {
    this.visible = !this.visible;
    if (!this.visible) this.cancel();
  }

  load(saved: Annotation[]) {
    this.reset();
    this.items = saved;
  }

  reset() {
    this.cancel();
    this.items = [];
    this.visible = true;
  }

  private replace(next: Annotation) {
    this.items = this.items.map((item) => (item.id === next.id ? next : item));
  }
}
