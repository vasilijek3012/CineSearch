import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { AuthService } from './auth.service';

@Component({
  selector: 'cs-sign-up-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="min-h-dvh">
      <header class="border-b border-white/5 bg-surface-950/80 backdrop-blur">
        <div class="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 lg:max-w-[75vw]">
          <a routerLink="/" class="text-sm font-semibold text-zinc-100">CineSearch</a>
          <a routerLink="/auth/sign-in" class="text-sm text-zinc-300 hover:text-zinc-100">Sign in</a>
        </div>
      </header>

      <main class="mx-auto w-full max-w-6xl px-4 py-10 lg:max-w-[75vw]">
        <div class="mx-auto max-w-md rounded-2xl bg-surface-900 p-6 ring-1 ring-white/10">
          <div class="text-xl font-bold text-zinc-100">Create account</div>
          <div class="mt-1 text-sm text-zinc-400">Start tracking movies.</div>

          @if (notice(); as n) {
            <div class="mt-4 rounded-xl bg-green-500/10 p-3 text-sm text-green-200 ring-1 ring-green-500/20">
              {{ n }}
            </div>
          }

          @if (error(); as err) {
            <div class="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-200 ring-1 ring-red-500/20">
              {{ err }}
            </div>
          }

          <form class="mt-5 space-y-3" (submit)="onSubmit($event)">
            <div>
              <label class="block text-xs font-medium text-zinc-400">Email</label>
              <input
                class="mt-1 w-full rounded-xl bg-black/30 px-3 py-2 text-sm text-zinc-100 ring-1 ring-white/10 focus:outline-none focus:ring-2 focus:ring-red-500/60"
                type="email"
                [(ngModel)]="email"
                name="email"
                autocomplete="email"
                required
              />
            </div>

            <div>
              <label class="block text-xs font-medium text-zinc-400">Password</label>
              <input
                class="mt-1 w-full rounded-xl bg-black/30 px-3 py-2 text-sm text-zinc-100 ring-1 ring-white/10 focus:outline-none focus:ring-2 focus:ring-red-500/60"
                type="password"
                [(ngModel)]="password"
                name="password"
                autocomplete="new-password"
                minlength="6"
                required
              />
              <div class="mt-1 text-xs text-zinc-500">Min 6 characters.</div>
            </div>

            <button
              type="submit"
              [disabled]="busy()"
              class="mt-2 inline-flex w-full items-center justify-center rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {{ busy() ? 'Creating…' : 'Sign up' }}
            </button>
          </form>

          <div class="mt-4 text-center text-xs text-zinc-400">
            Already have an account?
            <a routerLink="/auth/sign-in" class="text-zinc-200 hover:text-white">Sign in</a>
          </div>
        </div>
      </main>
    </div>
  `,
})
export class SignUpPageComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  email = '';
  password = '';
  busy = signal(false);
  error = signal<string | null>(null);
  notice = signal<string | null>(null);

  async onSubmit(ev: Event) {
    ev.preventDefault();
    this.error.set(null);
    this.notice.set(null);
    this.busy.set(true);
    try {
      await this.auth.signUp(this.email, this.password);
      this.notice.set('Account created. Check your email to confirm (if enabled), then sign in.');
      await this.router.navigateByUrl('/auth/sign-in');
    } catch (e) {
      this.error.set(this.auth.formatError(e));
    } finally {
      this.busy.set(false);
    }
  }
}

