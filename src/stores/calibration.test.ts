import { describe, expect, it } from 'vitest';
import { referencesFor } from '@/config/products';
import { parseProjectFile } from '@/utils/projectFile';
import { referenceLength } from './CalibrationStore';
import { RootStore } from './RootStore';

function placed() {
  const root = new RootStore();
  root.calibration.placePoint([0, 0, 0]);
  root.calibration.placePoint([3, 2, 6]);
  return root;
}

describe('setting the scale', () => {
  it('uses the height of a reference object, in any unit', () => {
    for (const unit of ['in', 'ft', 'cm', 'm', 'mm'] as const) {
      const { calibration, workspace } = placed();
      workspace.setDisplayUnit(unit);
      calibration.chooseReference('door');
      calibration.apply();
      // 80 in over a height of 2 units.
      expect(calibration.metersPerSceneUnit).toBeCloseTo(1.016, 1);
      expect(calibration.mode).toBe('y');
    }
    expect([referenceLength('door', 'in'), referenceLength('door', 'cm'), referenceLength('counter', 'ft')]).toEqual(['80', '203.2', '3']);
  });

  it('converts a reference when the unit changes, but not a typed length', () => {
    const { calibration, workspace } = placed();
    calibration.chooseReference('counter');
    workspace.setDisplayUnit('ft');
    expect(calibration.lengthInput).toBe('3');
    calibration.toggleCustom();
    calibration.setLengthInput('5');
    workspace.setDisplayUnit('cm');
    expect(calibration.lengthInput).toBe('5');
  });

  it.each([['euclidean', 7], ['x', 3], ['y', 2], ['z', 6]] as const)('scales a custom length by %s', (mode, sceneLength) => {
    const { calibration, workspace } = placed();
    workspace.setDisplayUnit('m');
    calibration.toggleCustom();
    calibration.setDraftMode(mode);
    calibration.setLengthInput('42');
    calibration.apply();
    expect(calibration.metersPerSceneUnit).toBeCloseTo(42 / sceneLength);
  });

  it('knows when there is something to apply', () => {
    const { calibration } = placed();
    calibration.chooseReference('door');
    expect([calibration.canApply, calibration.isDraftApplied]).toEqual([true, false]);
    calibration.apply();
    expect([calibration.canApply, calibration.isDraftApplied]).toEqual([false, true]);
    calibration.chooseReference('counter');
    expect([calibration.canApply, calibration.isDraftApplied]).toEqual([true, false]);
  });

  it('shows the scale in use in the unit on screen, so applying it again changes nothing', () => {
    const { calibration, workspace } = placed();
    calibration.toggleCustom();
    calibration.setLengthInput('80');
    calibration.apply();
    const before = calibration.metersPerSceneUnit;
    workspace.setDisplayUnit('cm');
    calibration.beginEdit();
    expect(calibration.lengthInput).toBe('203.2');
    expect(calibration.isDraftApplied).toBe(true);
    calibration.moveDraftPoint('b', [3, 2, 6]);
    calibration.apply();
    expect(calibration.metersPerSceneUnit).toBeCloseTo(before!, 6);
  });
});

describe('saved scales', () => {
  const file = (calibration: object) => ({ measurementData: { calibration: { calA: [0, 0, 0], calB: [0, 1, 0], calUnit: 'in', ...calibration } } });

  it('opens older saves as custom', () => {
    expect(parseProjectFile(file({ calLength: 30 }))?.data.calibration.calReference).toBe('custom');
    expect(parseProjectFile(file({}))?.data.calibration.calReference).toBeNull();
    expect(parseProjectFile(file({ calLength: 30, calReference: 'toString' }))?.data.calibration.calReference).toBe('custom');
  });

  it('keeps the reference object, and always offers it', () => {
    const { calibration } = placed();
    calibration.chooseReference('stool');
    calibration.apply();
    const saved = parseProjectFile({ measurementData: { calibration: calibration.toJSON() } })!;
    calibration.reset();
    calibration.load(saved.data.calibration);
    expect(calibration.draftReference).toBe('stool');
    expect(calibration.isDraftApplied).toBe(true);
    expect(referencesFor(null, 'stool')).toContain('stool');
  });
});
