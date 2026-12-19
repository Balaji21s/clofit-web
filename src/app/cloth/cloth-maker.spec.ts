import { describe, expect, it } from 'vitest';
import type { GarmentSpec } from '../shared/garment-spec';
import { ClothError, planCloth } from './cloth-maker';
import type { CutOut } from './cut-out';
import { blank, makeSeamless, type Pixels } from './pixels';

const SPEC: GarmentSpec = { shape: 'shirt', sleeve: 'short', length: 'hip', baseColor: '#2a4fb0', surface: 'pattern', confidence: 0.9, unsure: [] };

/** Vertical navy and white stripes, 7 pixels a period, so the patch size is never a whole number of stripes. */
function stripes(w: number, h: number, light = (_x: number, _y: number) => 1): Pixels {
  const p = blank(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const base = x % 7 < 3 ? [30, 40, 90] : [235, 235, 240];
      const k = light(x, y);
      p.data.set([base[0]! * k, base[1]! * k, base[2]! * k, 255], (y * w + x) * 4);
    }
  }
  return p;
}

const asCut = (p: Pixels): CutOut => ({ pixels: p, box: { x: 0, y: 0, width: p.width, height: p.height }, boxed: false });

function colourAt(p: Pixels, x: number, y: number) {
  const i = (y * p.width + x) * 4;
  return [p.data[i]!, p.data[i + 1]!, p.data[i + 2]!];
}
const step = (a: number[], b: number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);

describe('cloth maker', () => {
  it('a striped sample repeats with no visible edge', () => {
    const plan = planCloth(asCut(stripes(300, 400)), SPEC);
    const t = plan.pixels;
    let inside = 0, joinX = 0, joinY = 0, insideY = 0;
    for (let y = 0; y < t.height; y++) {
      for (let x = 0; x < t.width - 1; x++) inside = Math.max(inside, step(colourAt(t, x, y), colourAt(t, x + 1, y)));
      joinX = Math.max(joinX, step(colourAt(t, t.width - 1, y), colourAt(t, 0, y)));
    }
    for (let x = 0; x < t.width; x++) {
      for (let y = 0; y < t.height - 1; y++) insideY = Math.max(insideY, step(colourAt(t, x, y), colourAt(t, x, y + 1)));
      joinY = Math.max(joinY, step(colourAt(t, x, t.height - 1), colourAt(t, x, 0)));
    }
    // The colour step where one tile meets the next is no larger than inside the stripe pattern.
    expect(joinX).toBeLessThanOrEqual(inside + 1);
    // Stripes run top to bottom, so the vertical join should be almost invisible.
    expect(joinY).toBeLessThanOrEqual(Math.max(insideY, 2) + 1);
    expect(plan.tileCm).toBeGreaterThan(0);
  });

  it('makeSeamless wraps cleanly even when the patch edge cuts a stripe in half', () => {
    const src = stripes(96, 96);
    const raw = step(colourAt(src, 95, 10), colourAt(src, 0, 10));
    const t = makeSeamless(src);
    expect(raw).toBeGreaterThan(100); // the unprocessed patch has a hard edge
    expect(step(colourAt(t, 95, 10), colourAt(t, 0, 10))).toBeLessThanOrEqual(step(colourAt(src, 47, 10), colourAt(src, 48, 10)) + 1);
  });

  it('an uneven patch returns "take a flatter photo"', () => {
    // Folds and their shadows all over the garment: no flat patch anywhere.
    const shadowed = stripes(300, 400, (x, y) => 0.35 + 0.65 * Math.abs(Math.sin((x + 0.6 * y) / 40)));
    expect(() => planCloth(asCut(shadowed), SPEC)).toThrow(ClothError);
    expect(() => planCloth(asCut(shadowed), SPEC)).toThrow(/flatter photo/);
  });

  it('accepts gentle light from one side', () => {
    expect(() => planCloth(asCut(stripes(300, 400, (x) => 0.15 + 0.85 * (x / 300))), SPEC)).not.toThrow();
  });

  it('uses the main colour for plain cloth', () => {
    const plan = planCloth(asCut(stripes(100, 100)), { ...SPEC, surface: 'plain' });
    expect(colourAt(plan.pixels, 3, 3)).toEqual([0x2a, 0x4f, 0xb0]);
  });

  it('keeps the chest print as one picture for a graphic T-shirt', () => {
    const plan = planCloth(asCut(stripes(200, 240)), { ...SPEC, surface: 'graphic' });
    expect(plan.pixels.width).toBe(120);
    expect(plan.pixels.height).toBe(96);
    expect(plan.tileCm).toBe(0);
  });
});
