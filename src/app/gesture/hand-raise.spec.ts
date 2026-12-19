import { describe, expect, it } from 'vitest';
import { RaiseDetector, handRaised, type Landmark } from './hand-raise';

function pose(wristY: number, visibility = 0.9): Landmark[] {
  const p: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.8, visibility: 0.9 }));
  p[0] = { x: 0.5, y: 0.3, visibility: 0.9 };
  p[16] = { x: 0.6, y: wristY, visibility };
  return p;
}

describe('raised hand', () => {
  it('sees a wrist above the head, and ignores one at the side or hidden', () => {
    expect(handRaised(pose(0.1))).toBe(true);
    expect(handRaised(pose(0.6))).toBe(false);
    expect(handRaised(pose(0.1, 0.2))).toBe(false);
    expect(handRaised(undefined)).toBe(false);
  });

  it('fires once per raise, after a short hold', () => {
    const d = new RaiseDetector(500, 2000);
    expect(d.update(true, 0)).toBe(false);
    expect(d.update(true, 300)).toBe(false);
    expect(d.update(true, 520)).toBe(true);
    // Still up: no repeat during the cool-down.
    expect(d.update(true, 1200)).toBe(false);
    expect(d.update(true, 1900)).toBe(false);
    d.update(false, 2100);
    expect(d.update(true, 2600)).toBe(false);
    expect(d.update(true, 3200)).toBe(true);
  });
});
