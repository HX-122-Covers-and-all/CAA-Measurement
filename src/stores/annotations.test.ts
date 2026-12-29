import { beforeEach, describe, expect, it } from 'vitest';
import { buildProjectFile, parseProjectFile } from '@/utils/projectFile';
import { RootStore } from './RootStore';

describe('Annotations', () => {
  let root: RootStore;
  beforeEach(() => {
    root = new RootStore();
  });

  const add = (text: string) => {
    root.annotations.startAdding();
    root.annotations.placePoint([1, 0, 2]);
    root.annotations.finishAdding(text);
  };

  it('a click and a text add a note there, and it can be undone', () => {
    add('  points of confusion ');
    expect(root.annotations.items).toMatchObject([{ text: 'points of confusion', point: [1, 0, 2] }]);
    expect(root.annotations.isPlacing).toBe(false);
    expect(root.annotations.draftPoint).toBeNull();
    root.history.undo();
    expect(root.annotations.items).toHaveLength(0);
  });

  it('adds nothing without text, or after cancelling', () => {
    add('   ');
    root.annotations.startAdding();
    root.annotations.placePoint([1, 0, 2]);
    root.annotations.cancel();
    root.annotations.finishAdding('typed'); // the field losing focus as it closes
    expect(root.annotations.items).toHaveLength(0);
    expect(root.history.canUndo).toBe(false);
  });

  it('edits and deletes, each undoable; an empty edit keeps the text', () => {
    add('one');
    const { id } = root.annotations.items[0];
    root.annotations.startEditing(id);
    root.annotations.finishEditing('two');
    expect(root.annotations.items[0].text).toBe('two');
    root.history.undo();
    expect(root.annotations.items[0].text).toBe('one');
    root.annotations.startEditing(id);
    root.annotations.finishEditing(' ');
    expect(root.annotations.items[0].text).toBe('one');
    root.annotations.remove(id);
    expect(root.annotations.items).toHaveLength(0);
    root.history.undo();
    expect(root.annotations.items[0].text).toBe('one');
  });

  it('deleting a note while its text is being changed drops the change, and one undo brings the old text back', () => {
    add('one');
    const { id } = root.annotations.items[0];
    root.annotations.startEditing(id);
    root.annotations.remove(id);
    root.annotations.finishEditing('typed'); // the field losing focus as it closes
    expect(root.annotations.items).toHaveLength(0);
    expect(root.annotations.editingId).toBeNull();
    root.history.undo();
    expect(root.annotations.items).toMatchObject([{ id, text: 'one' }]);
  });

  it('adding a note and placing a measurement replace each other', () => {
    root.measurements.startNew();
    root.annotations.startAdding();
    expect(root.measurements.isPlacing).toBe(false);
    root.measurements.startNewCircle();
    expect(root.annotations.isPlacing).toBe(false);
  });

  it('hiding keeps the notes, and adding another shows them again', () => {
    add('one');
    root.annotations.toggleVisible();
    expect(root.annotations.visible).toBe(false);
    expect(root.annotations.items).toHaveLength(1);
    root.annotations.startAdding();
    expect(root.annotations.visible).toBe(true);
  });

  it('notes and measurement comments are kept after saving and opening the project', () => {
    add('one');
    root.measurements.startNew();
    root.measurements.placePoint([0, 0, 0]);
    root.measurements.placePoint([1, 0, 0]);
    const { id } = root.measurements.items[0];
    root.measurements.setNote(id, ' check again ');
    const data = {
      version: 2 as const,
      calibration: root.calibration.toJSON(),
      ...root.measurements.toJSON(),
      annotations: root.annotations.items,
    };
    const parsed = parseProjectFile(JSON.parse(JSON.stringify(buildProjectFile('test', data, 'cm'))))!;
    expect(parsed.data.annotations).toEqual(root.annotations.items);
    expect(parsed.data.measurements[0].note).toBe('check again');
  });

  it('opens saves without notes, and skips broken ones', () => {
    const open = (annotations: unknown) => parseProjectFile({ measurementData: { version: 2, annotations } })!.data.annotations;
    expect(open(undefined)).toEqual([]);
    expect(open([null, { text: 'no point' }, { id: 'a', text: 'ok', point: [0, 0, 0] }])).toEqual([
      { id: 'a', text: 'ok', point: [0, 0, 0] },
    ]);
  });

  it('a measurement comment can be changed, cleared and undone', () => {
    root.measurements.startNew();
    root.measurements.placePoint([0, 0, 0]);
    root.measurements.placePoint([1, 0, 0]);
    const note = () => root.measurements.items[0].note;
    const { id } = root.measurements.items[0];
    root.measurements.setNote(id, 'first');
    root.measurements.setNote(id, 'first'); // no change: no undo step
    root.measurements.setNote(id, '');
    expect(note()).toBeUndefined();
    root.history.undo();
    expect(note()).toBe('first');
    root.history.undo();
    expect(note()).toBeUndefined();
  });
});
