import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

import { ApiService } from './api.service';
import { LoginResponse, Preferences, TenantSummary, UserSummary } from './models';

const TOKEN_KEY = 'aquafacture.token';
const USER_KEY = 'aquafacture.user';
const TENANT_KEY = 'aquafacture.tenant';
const PREFS_KEY = 'aquafacture.preferences';

export interface StoredPreferences extends Preferences {
  sidebarCollapsed?: boolean;
}

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly api = inject(ApiService);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  readonly token = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  readonly user = signal<UserSummary | null>(readJson<UserSummary>(USER_KEY));
  readonly tenant = signal<TenantSummary | null>(readJson<TenantSummary>(TENANT_KEY));
  readonly preferences = signal<StoredPreferences>(readJson<StoredPreferences>(PREFS_KEY) ?? {});

  readonly isAuthenticated = computed(() => !!this.token());
  readonly role = computed(() => this.user()?.role ?? 'VIEWER');
  readonly canManage = computed(() => ['SUPER_ADMIN', 'TENANT_ADMIN'].includes(this.role()));
  readonly canBill = computed(() => ['SUPER_ADMIN', 'TENANT_ADMIN', 'ACCOUNTANT'].includes(this.role()));
  readonly canCapture = computed(() => ['SUPER_ADMIN', 'TENANT_ADMIN', 'ACCOUNTANT'].includes(this.role()));

  login(tenantCode: string, username: string, password: string): Observable<unknown> {
    return this.api.login(tenantCode, username, password).pipe(
      tap((response) => this.adopt(response)),
    );
  }

  /** Installe une session déjà authentifiée (connexion ou inscription). */
  adopt(response: LoginResponse): void {
    localStorage.setItem(TOKEN_KEY, response.token);
    localStorage.setItem(USER_KEY, JSON.stringify(response.user));
    if (response.tenant) {
      localStorage.setItem(TENANT_KEY, JSON.stringify(response.tenant));
    }
    this.token.set(response.token);
    this.user.set(response.user);
    this.tenant.set(response.tenant ?? null);
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TENANT_KEY);
    this.token.set(null);
    this.user.set(null);
    this.tenant.set(null);
    void this.router.navigateByUrl('/login');
  }

  refreshProfile(): void {
    if (!this.token()) {
      return;
    }
    this.http.get<UserSummary>('/api/auth/me').subscribe({
      next: (user) => {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
        this.user.set(user);
      },
      error: () => undefined,
    });
  }

  savePreferences(patch: StoredPreferences): void {
    const merged = { ...this.preferences(), ...patch };
    this.preferences.set(merged);
    localStorage.setItem(PREFS_KEY, JSON.stringify(merged));
  }

  /** Enregistre les préférences côté serveur, sans bloquer l'interface en cas d'échec. */
  syncPreferences(): void {
    if (!this.token()) {
      return;
    }
    const prefs = this.preferences();
    this.api
      .updatePreferences({
        theme: prefs.theme,
        accentColor: prefs.accentColor,
        language: prefs.language,
        density: prefs.density,
      })
      .subscribe({ error: () => undefined });
  }

  displayName(): string {
    return this.user()?.fullName || this.user()?.username || '';
  }
}
