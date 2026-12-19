import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import type { Role } from '../core/models';
import { Icon } from '../ui/icons';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink, Icon],
  template: `
    <main class="screen" [class.bg-steel]="role === 'shop'" [class.bg-mint]="role === 'user'">
      <div class="row"><a class="icon-btn" routerLink="/" aria-label="Back"><app-icon name="back" /></a></div>
      <h1 class="h-l" style="margin-top:12px">{{ mode() === 'login' ? 'Log in' : role === 'shop' ? 'Set up your shop' : 'Make an account' }}</h1>
      <p class="body">{{ role === 'shop' ? 'Add your clothes once. Customers try them on and send you order requests.' : 'So you can save clothes and open them again later.' }}</p>
      <form class="stack" (submit)="$event.preventDefault(); submit()">
        <label class="field">Email <input name="email" type="email" [(ngModel)]="email" autocomplete="email" required /></label>
        <label class="field">Password <input name="password" type="password" [(ngModel)]="password" [attr.autocomplete]="mode() === 'login' ? 'current-password' : 'new-password'" minlength="8" required /></label>
        @if (mode() === 'register') {
          <label class="check"><input type="checkbox" name="adult" [(ngModel)]="adult" /> I am 18 or older</label>
          @if (role === 'user') {
            <p class="note">To read your clothing photos we send only the clothing cut-out, never your face or body, to Google’s Gemini. On its free plan Google may use that cut-out to improve its products.</p>
          }
          <label class="check"><input type="checkbox" name="agree" [(ngModel)]="agree" /> I agree to the above and the <a routerLink="/privacy" target="_blank">privacy policy</a></label>
        }
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
        <button class="btn" type="submit" [disabled]="busy() || (mode() === 'register' && (!adult || !agree))">
          {{ busy() ? 'Please wait…' : mode() === 'login' ? 'Log in' : 'Make my account' }}
        </button>
      </form>
      <button type="button" class="btn-link" (click)="mode.set(mode() === 'login' ? 'register' : 'login')">
        {{ mode() === 'login' ? 'New here? Make an account' : 'I already have an account' }}
      </button>
    </main>
  `,
})
export class LoginPage {
  private api = inject(ApiService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  readonly mode = signal<'login' | 'register'>('register');
  readonly role: Role = this.route.snapshot.queryParamMap.get('role') === 'shop' ? 'shop' : 'user';
  email = '';
  password = '';
  adult = false;
  agree = false;
  readonly busy = signal(false);
  readonly error = signal('');

  async submit() {
    this.error.set('');
    if (this.password.length < 8) return this.error.set('The password needs at least 8 characters.');
    this.busy.set(true);
    try {
      if (this.mode() === 'login') await this.api.login(this.email, this.password);
      else await this.api.register(this.email, this.password, this.role);
      const next = this.route.snapshot.queryParamMap.get('next') ?? '/';
      void this.router.navigateByUrl(next.startsWith('/') && !next.startsWith('//') ? next : '/');
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.busy.set(false);
    }
  }
}
