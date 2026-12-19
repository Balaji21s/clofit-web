import type { GarmentSpec, Shape } from '../shared/garment-spec';
import { encode, type CutOut } from './cut-out';
import { crop, findFlatPatch, makeSeamless, solid, type Pixels } from './pixels';

export const FABRIC_MAX_SIDE = 512;
export const FABRIC_MAX_BYTES = 150 * 1024;
/** Above this, the best patch has shadows or folds in it. */
export const MAX_UNEVENNESS = 25;

/** Rough flat width of each garment, used to show a print at its real size. */
const GARMENT_WIDTH_CM: Record<Shape, number> = { shirt: 52, kurta: 52, dress: 46, trousers: 42 };

export class ClothError extends Error {
  constructor(
    readonly code: 'uneven' | 'too_small',
    message: string,
  ) {
    super(message);
  }
}

export interface ClothPlan {
  pixels: Pixels;
  /** How many centimetres of real cloth one tile covers (0 for plain cloth and graphics). */
  tileCm: number;
}

/**
 * Turns a cut-out into the fabric picture the Lens wears:
 * plain → the main colour; pattern → a flat patch made to repeat; graphic → the chest print.
 */
export function planCloth(cut: CutOut, spec: GarmentSpec): ClothPlan {
  if (spec.surface === 'plain') return { pixels: solid(spec.baseColor, 64), tileCm: 0 };

  const garment = crop(cut.pixels, cut.box);

  if (spec.surface === 'graphic') {
    // The chest: the middle of the garment, a little below the collar.
    const top = spec.shape === 'trousers' ? 0.1 : 0.15;
    const chest = {
      x: Math.round(garment.width * 0.2),
      y: Math.round(garment.height * top),
      width: Math.max(1, Math.round(garment.width * 0.6)),
      height: Math.max(1, Math.round(garment.height * 0.4)),
    };
    return { pixels: crop(garment, chest), tileCm: 0 };
  }

  const side = Math.min(garment.width, garment.height);
  const size = Math.min(256, Math.max(48, Math.round(side * 0.35)));
  if (side < 48) throw new ClothError('too_small', 'The clothing is too small in this photo. Take a closer photo.');
  const patch = findFlatPatch(garment, size);
  if (!patch || patch.unevenness > MAX_UNEVENNESS) {
    throw new ClothError('uneven', 'Take a flatter photo: lay the clothing flat in even light, without folds or shadows.');
  }
  const tile = makeSeamless(crop(garment, patch.box));
  return { pixels: tile, tileCm: (size / garment.width) * GARMENT_WIDTH_CM[spec.shape] };
}

/** Encodes under 512 × 512 and 150 KB, lowering quality until it fits. */
export async function encodeFabric(p: Pixels): Promise<Blob> {
  for (const q of [0.9, 0.8, 0.7, 0.6, 0.5, 0.4]) {
    const webp = await encode(p, 'image/webp', FABRIC_MAX_SIDE, q);
    // Browsers that cannot write WebP fall back to PNG; use JPEG then.
    const blob = webp.type === 'image/webp' ? webp : await encode(p, 'image/jpeg', FABRIC_MAX_SIDE, q);
    if (blob.size <= FABRIC_MAX_BYTES) return blob;
  }
  return encode(p, 'image/jpeg', 256, 0.6);
}

export async function makeClothDetailed(cut: CutOut, spec: GarmentSpec): Promise<{ blob: Blob; tileCm: number }> {
  const plan = planCloth(cut, spec);
  return { blob: await encodeFabric(plan.pixels), tileCm: plan.tileCm };
}

export async function makeCloth(cut: CutOut, spec: GarmentSpec): Promise<Blob> {
  return (await makeClothDetailed(cut, spec)).blob;
}
