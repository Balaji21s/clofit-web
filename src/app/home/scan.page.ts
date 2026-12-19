import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Icon } from '../ui/icons';

/** Phones open a shop's QR code with their own camera app; this screen says so, and takes a pasted link. */
@Component({
  selector: 'app-scan',
  imports: [FormsModule, RouterLink, Icon],
  template: `
    <main class="screen bg-amber">
      <div class="row"><a class="icon-btn" routerLink="/" aria-label="Back"><app-icon name="back" /></a></div>
      <h1 class="h-l" style="margin-top:20px">Scan the shop’s code</h1>
      <p class="lead">Open your phone’s camera and point it at the code on the shop’s counter. The shop’s clothes list opens here.</p>
      <form class="stack" style="margin-top:12px" (submit)="$event.preventDefault(); open()">
        <label class="field">Or paste the shop’s link
          <input name="link" [(ngModel)]="link" inputmode="url" autocomplete="off" placeholder="https://…/r/…" />
        </label>
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
        <button class="btn" type="submit">Open the clothes list</button>
      </form>
    </main>
  `,
})
export class ScanPage {
  private router = inject(Router);
  link = '';
  readonly error = signal('');

  open() {
    const m = this.link.trim().match(/\/r\/([A-Za-z0-9_-]{8,})/) ?? this.link.trim().match(/^([A-Za-z0-9_-]{16,})$/);
    if (!m) {
      this.error.set('That does not look like a shop’s link.');
      return;
    }
    void this.router.navigate(['/r', m[1]]);
  }
}
