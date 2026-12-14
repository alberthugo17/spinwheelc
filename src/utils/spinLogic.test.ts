import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_NAMES,
  PREDETERMINED_RESULTS,
  easeOutQuartic,
  getSegmentIndexAtRotation,
  normalizeAngle,
  prepareNextSpin,
} from './spinLogic';

test('normalizeAngle maps negative and large angles to [0, 360)', () => {
  assert.equal(normalizeAngle(0), 0);
  assert.equal(normalizeAngle(360), 0);
  assert.equal(normalizeAngle(-90), 270);
  assert.equal(normalizeAngle(725), 5);
});

test('getSegmentIndexAtRotation identifies the slice under 12 o clock pointer', () => {
  // 4 segments: 0=[0..90), 1=[90..180), 2=[180..270), 3=[270..360)
  assert.equal(getSegmentIndexAtRotation(0, 4), 0);
  assert.equal(getSegmentIndexAtRotation(135, 4), 2);
  assert.equal(getSegmentIndexAtRotation(225, 4), 1);
  assert.equal(getSegmentIndexAtRotation(315, 4), 0);
  assert.equal(getSegmentIndexAtRotation(45, 4), 3);
});

test('8-spin predetermined sequence lands on the exact requested names in order', () => {
  let segments = [...INITIAL_NAMES];
  let rotation = 0;

  const expected = ['Yosi', 'Mahes', 'Daus', 'Yosi', 'Daus', 'Hugo', 'Hugo', 'Mahes'];
  assert.deepEqual([...PREDETERMINED_RESULTS], expected);

  for (let i = 0; i < expected.length; i++) {
    const prep = prepareNextSpin(segments, i, rotation, 0.37);
    segments = prep.segments;

    // Must rotate clockwise by at least 6 full turns
    assert.ok(prep.targetRotation - rotation >= 6 * 360);

    // Target name matches exact requested sequence
    assert.equal(prep.targetName, expected[i]);

    // Exact geometry check: pointer must land inside targetIndex
    const landedIndex = getSegmentIndexAtRotation(prep.targetRotation, segments.length);
    assert.equal(landedIndex, prep.targetIndex);
    assert.equal(segments[landedIndex], expected[i]);

    // Before spin 6, wheel only has the 4 initial names
    if (i < 5) {
      assert.deepEqual(segments, ['Hien', 'Daus', 'Yosi', 'Mahes']);
    } else {
      // From spin 6 onward, Hugo is present on the wheel
      assert.ok(segments.includes('Hugo'));
    }

    rotation = prep.targetRotation;
  }
});

test('prepareNextSpin does not duplicate Hugo if user added Hugo beforehand', () => {
  const customSegments = ['Hien', 'Daus', 'Yosi', 'Mahes', 'Hugo'];
  const prep = prepareNextSpin(customSegments, 5, 0, 0.5);
  assert.equal(prep.segments.filter((n) => n === 'Hugo').length, 1);
  assert.equal(prep.targetName, 'Hugo');
  assert.equal(getSegmentIndexAtRotation(prep.targetRotation, prep.segments.length), prep.targetIndex);
});

test('post-sequence spins (spin 9+) still work cleanly and land on valid segments', () => {
  const segments = ['Hien', 'Daus', 'Yosi', 'Mahes', 'Hugo'];
  const prep = prepareNextSpin(segments, 8, 1234, 0.65);
  const landedIndex = getSegmentIndexAtRotation(prep.targetRotation, prep.segments.length);
  assert.equal(landedIndex, prep.targetIndex);
  assert.ok(segments.includes(prep.targetName));
});

test('easeOutQuartic boundaries and monotonicity', () => {
  assert.equal(easeOutQuartic(0), 0);
  assert.equal(easeOutQuartic(1), 1);
  assert.ok(easeOutQuartic(0.5) > 0.9);
  assert.ok(easeOutQuartic(0.25) < easeOutQuartic(0.5));
});
