import { Injectable, computed, signal } from '@angular/core';
import { AuthError, Session, User } from '@supabase/supabase-js';

import { supabase } from './supabase.client';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly _session = signal<Session | null>(null);
  private readonly _ready = signal(false);

  session = computed(() => this._session());
  user = computed<User | null>(() => this._session()?.user ?? null);
  ready = computed(() => this._ready());
  signedIn = computed(() => !!this.user());

  constructor() {
    supabase.auth.getSession().then(({ data }) => {
      this._session.set(data.session);
      this._ready.set(true);
    });

    supabase.auth.onAuthStateChange((_event, session) => {
      this._session.set(session);
      this._ready.set(true);
    });
  }

  async signUp(email: string, password: string) {
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
  }

  async signIn(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }

  formatError(err: unknown) {
    const e = err as Partial<AuthError> | null;
    return e?.message || 'Authentication failed. Please try again.';
  }
}

