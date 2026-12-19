import { Component, computed, input } from '@angular/core';
import type { GarmentSpec } from '../shared/garment-spec';

let uid = 0;

/** Flat outlines of the four base shapes, drawn in a 100 × 150 box. */
function outline(spec: Pick<GarmentSpec, 'shape' | 'sleeve' | 'length' | 'leg'>): string {
  const hem = { waist: 70, hip: 92, knee: 128, ankle: 146 }[spec.length];
  if (spec.shape === 'trousers') {
    return spec.leg === 'wide' ? 'M28 8H72L86 146H56L50 52L44 146H14Z' : 'M28 8H72L76 146H54L50 52L46 146H24Z';
  }
  const sl = { none: 0, short: 18, elbow: 32, full: 56 }[spec.sleeve];
  const dx = Math.round(sl * 0.45);
  if (spec.shape === 'dress') {
    const caps = sl ? `L${70 + dx} ${10 + sl}L${62 + dx} ${16 + sl}L67 30` : '';
    const capsL = sl ? `L33 30L${38 - dx} ${16 + sl}L${30 - dx} ${10 + sl}` : '';
    return `M38 6Q50 14 62 6L70 10${caps}L66 52L88 ${hem}H12L34 52${capsL}L30 10Z`;
  }
  // Shirt and kurta: straight body, set-in sleeves, a collar notch.
  const right = sl ? `L${74 + dx} ${10 + sl}L${60 + dx} ${14 + sl}L74 34` : '';
  const left = sl ? `L26 34L${40 - dx} ${14 + sl}L${26 - dx} ${10 + sl}` : '';
  return `M40 4L50 14L60 4L74 10${right}L74 ${hem}H26${left}L26 10Z`;
}

/** A garment drawn on its hanger, filled with its fabric picture or its colour. */
@Component({
  selector: 'app-garment-art',
  template: `
    <svg viewBox="0 0 100 150" [attr.width]="width()" aria-hidden="true" style="display:block;overflow:visible">
      @if (fabric()) {
        <defs>
          <pattern [attr.id]="pid" patternUnits="userSpaceOnUse" [attr.width]="tile()" [attr.height]="tile()">
            <image [attr.href]="fabric()" [attr.width]="tile()" [attr.height]="tile()" preserveAspectRatio="xMidYMid slice" />
          </pattern>
        </defs>
      }
      <path [attr.d]="path()" [attr.fill]="fabric() ? 'url(#' + pid + ')' : spec().baseColor"
        stroke="#1a1d3a" stroke-width="2.5" stroke-linejoin="round" />
    </svg>`,
})
export class GarmentArt {
  readonly spec = input.required<GarmentSpec>();
  readonly fabric = input<string | null>(null);
  readonly width = input(110);
  readonly tileCm = input(0);
  readonly pid = `fab${++uid}`;
  readonly path = computed(() => outline(this.spec()));
  /** Plain and graphic pictures fill the garment; patterns repeat at their real size. */
  readonly tile = computed(() => (this.spec().surface === 'pattern' && this.tileCm() > 0 ? Math.max(12, Math.min(100, (this.tileCm() / 52) * 100)) : 150));
}
