import { Component, input } from '@angular/core';

const PATHS: Record<string, string> = {
  back: 'M15 5l-7 7 7 7',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 100-8 4 4 0 000 8z',
  plus: 'M12 5v14M5 12h14',
  cycle: 'M4 12a8 8 0 0114-5l2 2M20 12a8 8 0 01-14 5l-2-2M20 4v5h-5M4 20v-5h5',
  photo: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01',
  hand: 'M8 13V5a1.5 1.5 0 013 0v6M11 11V4a1.5 1.5 0 013 0v7M14 11V5a1.5 1.5 0 013 0v8c0 4-3 7-6.5 7S5 17 5 14v-2a1.5 1.5 0 013 0',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 18h2v2M18 18h2v2',
  tablet: 'M6 3h12v18H6zM11 18h2',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  split: 'M4 4h16v16H4zM12 4v16',
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  send: 'M4 12l16-8-6 16-3-7z',
};

/** A stroked icon. Decorative unless given a label. */
@Component({
  selector: 'app-icon',
  template: `<svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" [attr.aria-hidden]="label() ? null : 'true'"
    [attr.role]="label() ? 'img' : null" [attr.aria-label]="label() || null"><path [attr.d]="d()" /></svg>`,
  host: { style: 'display:inline-flex' },
})
export class Icon {
  readonly name = input.required<string>();
  readonly size = input(24);
  readonly label = input('');
  d() {
    return PATHS[this.name()] ?? '';
  }
}
