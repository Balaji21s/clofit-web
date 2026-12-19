import { Component, computed, input, output } from '@angular/core';
import { SHAPES, SHAPE_OPTIONS, fitToShape, type GarmentSpec, type Length, type Shape, type Sleeve } from '../shared/garment-spec';
import { Icon } from './icons';

const SHAPE_WORD: Record<Shape, string> = { shirt: 'Shirt or T-shirt', kurta: 'Kurta', dress: 'Dress', trousers: 'Trousers' };
const SLEEVE_WORD: Record<Sleeve, string> = { none: 'No sleeve', short: 'Short sleeve', elbow: 'Elbow sleeve', full: 'Full sleeve' };
const LENGTH_WORD: Record<Length, string> = { waist: 'Waist length', hip: 'Hip length', knee: 'Knee length', ankle: 'Ankle length' };
const SURFACE_WORD = { plain: 'Plain', pattern: 'Pattern', graphic: 'Picture on chest' } as const;

export function garmentWord(shape: Shape): string {
  return { shirt: 'shirt', kurta: 'kurta', dress: 'dress', trousers: 'pair of trousers' }[shape];
}

/** "Tap anything that is wrong": each chip moves to the next option the Lens can show. */
@Component({
  selector: 'app-spec-editor',
  imports: [Icon],
  template: `
    <div class="chips" role="group" aria-label="Garment details">
      <button type="button" class="pill" [class.unsure]="isUnsure('shape')" (click)="next('shape')" [attr.aria-label]="'Type: ' + words.shape[spec().shape] + '. Tap to change'">
        {{ words.shape[spec().shape] }}<app-icon name="cycle" [size]="18" />
      </button>
      @if (opts().sleeves.length > 1) {
        <button type="button" class="pill" [class.unsure]="isUnsure('sleeve')" (click)="next('sleeve')" [attr.aria-label]="'Sleeve: ' + words.sleeve[spec().sleeve] + '. Tap to change'">
          {{ words.sleeve[spec().sleeve] }}<app-icon name="cycle" [size]="18" />
        </button>
      }
      @if (opts().lengths.length > 1) {
        <button type="button" class="pill" [class.unsure]="isUnsure('length')" (click)="next('length')" [attr.aria-label]="'Length: ' + words.length[spec().length] + '. Tap to change'">
          {{ words.length[spec().length] }}<app-icon name="cycle" [size]="18" />
        </button>
      }
      @if (spec().shape === 'trousers') {
        <button type="button" class="pill" (click)="next('leg')" [attr.aria-label]="'Leg: ' + (spec().leg ?? 'straight') + '. Tap to change'">
          {{ spec().leg === 'wide' ? 'Wide leg' : 'Straight leg' }}<app-icon name="cycle" [size]="18" />
        </button>
      }
      <button type="button" class="pill" (click)="next('surface')" [attr.aria-label]="'Surface: ' + words.surface[spec().surface] + '. Tap to change'">
        {{ words.surface[spec().surface] }}<app-icon name="cycle" [size]="18" />
      </button>
      <label class="pill colour">
        <span class="swatch" [style.background]="spec().baseColor"></span>Colour
        <input type="color" [value]="spec().baseColor" (input)="colour($any($event.target).value)" class="sr-only" />
      </label>
    </div>
  `,
  styles: `
    .unsure { box-shadow: inset 0 0 0 3px #f0a53b; }
    .colour { position: relative; cursor: pointer; }
    .swatch { width: 22px; height: 22px; border-radius: 11px; border: 2px solid #1a1d3a; }
  `,
})
export class SpecEditor {
  readonly spec = input.required<GarmentSpec>();
  readonly changed = output<GarmentSpec>();
  readonly words = { shape: SHAPE_WORD, sleeve: SLEEVE_WORD, length: LENGTH_WORD, surface: SURFACE_WORD };
  readonly opts = computed(() => SHAPE_OPTIONS[this.spec().shape]);

  isUnsure(f: 'shape' | 'sleeve' | 'length') {
    return this.spec().unsure.includes(f);
  }

  next(field: 'shape' | 'sleeve' | 'length' | 'leg' | 'surface') {
    const s = this.spec();
    const cycle = <T>(list: readonly T[], v: T) => list[(list.indexOf(v) + 1) % list.length]!;
    let out: GarmentSpec = { ...s, unsure: s.unsure.filter((u) => u !== field), confidence: 1 };
    if (field === 'shape') out = fitToShape({ ...out, shape: cycle(SHAPES, s.shape), unsure: [] });
    if (field === 'sleeve') out.sleeve = cycle(this.opts().sleeves, s.sleeve);
    if (field === 'length') out.length = cycle(this.opts().lengths, s.length);
    if (field === 'leg') out.leg = s.leg === 'wide' ? 'straight' : 'wide';
    if (field === 'surface') out.surface = cycle(['plain', 'pattern', 'graphic'] as const, s.surface);
    // A choice the user made is no longer a doubt.
    this.changed.emit({ ...out, unsure: field === 'shape' ? [] : out.unsure });
  }

  colour(hex: string) {
    if (/^#[0-9a-f]{6}$/i.test(hex)) this.changed.emit({ ...this.spec(), baseColor: hex.toLowerCase() });
  }
}
