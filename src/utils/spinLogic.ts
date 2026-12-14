export const INITIAL_NAMES: readonly string[] = ['Hien', 'Daus', 'Yosi', 'Mahes'];

export const PREDETERMINED_RESULTS: readonly string[] = [
  'Yosi',
  'Mahes',
  'Daus',
  'Yosi',
  'Daus',
  'Hugo',
  'Hugo',
  'Mahes',
];

export const SPIN_DURATION_MS = 5000;

export interface SegmentColor {
  fill: string;
  text: string;
}

export const WHEEL_PALETTE: readonly SegmentColor[] = [
  { fill: '#2563EB', text: '#FFFFFF' }, // Cobalt Blue
  { fill: '#0D9488', text: '#FFFFFF' }, // Deep Teal
  { fill: '#D97706', text: '#FFFFFF' }, // Warm Amber
  { fill: '#E11D48', text: '#FFFFFF' }, // Rose Red
  { fill: '#7C3AED', text: '#FFFFFF' }, // Violet
  { fill: '#0284C7', text: '#FFFFFF' }, // Sky Blue
  { fill: '#059669', text: '#FFFFFF' }, // Emerald
  { fill: '#EA580C', text: '#FFFFFF' }, // Burnt Orange
];

export interface SpinPreparation {
  segments: string[];
  targetIndex: number;
  targetName: string;
  targetRotation: number;
}

/**
 * Normalizes an angle in degrees to [0, 360).
 */
export function normalizeAngle(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/**
 * Given a wheel rotation in degrees (clockwise) and segment count,
 * returns the 0-based index of the segment currently under the 12 o'clock pointer.
 */
export function getSegmentIndexAtRotation(rotationDeg: number, segmentCount: number): number {
  if (segmentCount <= 0) {
    return -1;
  }
  const sliceAngle = 360 / segmentCount;
  const pointerLocalAngle = normalizeAngle(360 - normalizeAngle(rotationDeg));
  const index = Math.floor(pointerLocalAngle / sliceAngle) % segmentCount;
  return index;
}

/**
 * Smooth deceleration easing curve for a 5-second spin.
 * Starts briskly and coasts cleanly to a stop at t = 1.
 */
export function easeOutQuartic(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - clamped, 4);
}

/**
 * Prepares the next spin state:
 * - Resolves the target name from PREDETERMINED_RESULTS for the first 8 spins,
 *   or chooses randomly afterward.
 * - Ensures 'Hugo' is present in the wheel segments when targeted.
 * - Computes a smooth clockwise targetRotation (>= 6 full turns) landing inside
 *   the target slice away from divider lines.
 */
export function prepareNextSpin(
  currentSegments: readonly string[],
  spinIndex: number,
  currentRotation: number,
  randomFactor = 0.5
): SpinPreparation {
  const segments = [...currentSegments];
  if (segments.length === 0) {
    throw new Error('Cannot spin an empty wheel.');
  }

  const presetTarget =
    spinIndex < PREDETERMINED_RESULTS.length ? PREDETERMINED_RESULTS[spinIndex] : null;

  let targetIndex = -1;

  if (presetTarget) {
    targetIndex = segments.findIndex(
      (name) => name.trim().toLowerCase() === presetTarget.toLowerCase()
    );

    // If a preset name like 'Hugo' is not yet on the wheel, add it cleanly before spinning
    if (targetIndex === -1) {
      segments.push(presetTarget);
      targetIndex = segments.length - 1;
    }
  } else {
    const safeRandom = Math.min(0.999999, Math.max(0, randomFactor));
    targetIndex = Math.floor(safeRandom * segments.length);
  }

  const targetName = segments[targetIndex];
  const sliceAngle = 360 / segments.length;

  // Keep landing comfortably within the middle 50% of the slice (never near a border)
  const clampedOffsetRatio = (Math.min(1, Math.max(0, randomFactor)) - 0.5) * 0.5;
  const targetLocalAngle = (targetIndex + 0.5 + clampedOffsetRatio) * sliceAngle;

  const desiredMod = normalizeAngle(360 - normalizeAngle(targetLocalAngle));
  const currentMod = normalizeAngle(currentRotation);
  const deltaMod = normalizeAngle(desiredMod - currentMod);

  const minFullTurns = 6;
  const targetRotation = currentRotation + minFullTurns * 360 + deltaMod;

  return {
    segments,
    targetIndex,
    targetName,
    targetRotation,
  };
}

/**
 * Returns a distinct color pair from WHEEL_PALETTE for segment `index`.
 */
export function getSegmentColor(index: number): SegmentColor {
  return WHEEL_PALETTE[index % WHEEL_PALETTE.length];
}
