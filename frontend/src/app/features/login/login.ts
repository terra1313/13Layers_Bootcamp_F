import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { ApiService } from '../../core/api.service';
import { messageOf } from '../../core/http';
import { I18nService } from '../../core/i18n.service';
import { SessionService } from '../../core/session.service';
import { ThemeService } from '../../core/theme.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon';
import { TranslatePipe } from '../../shared/pipes';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, IconComponent, TranslatePipe],
  template: `
    <div class="auth-page">
      <section class="auth-visual">
        <div class="row between">
          <div class="brand" style="padding: 0; border: 0">
            <div class="brand-mark">AQ</div>
            <div class="brand-text">
              <strong>{{ 'app.name' | t }}</strong>
              <span>{{ 'app.tagline' | t }}</span>
            </div>
          </div>
          <button
            type="button"
            class="icon-btn"
            (click)="theme.toggle()"
            [attr.aria-label]="theme.resolved() === 'dark' ? ('common.light' | t) : ('common.dark' | t)"
          >
            <app-icon [name]="theme.resolved() === 'dark' ? 'sun' : 'moon'" [size]="18" />
          </button>
        </div>

        <div>
          <h1>L’eau se mesure.<br />La facturation se simplifie.</h1>
          <p class="lead">
            Clients, compteurs, relevés, factures et encaissements : un seul outil pour tenir les
            comptes de votre forage, sans tableur ni cahier.
          </p>
          <div class="auth-badges">
            <span class="chip"><app-icon name="droplet" [size]="14" /> Relevés au m³</span>
            <span class="chip"><app-icon name="invoice" [size]="14" /> Factures PDF</span>
            <span class="chip"><app-icon name="clock" [size]="14" /> Pénalités automatiques</span>
            <span class="chip"><app-icon name="chart" [size]="14" /> Rapports mensuels</span>
          </div>

          <div class="auth-art">
            <svg viewBox="0 0 420 220" role="presentation">
              <defs>
                <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.35" />
                  <stop offset="100%" stop-color="var(--accent)" stop-opacity="0.03" />
                </linearGradient>
              </defs>
              <path
                d="M0 150 C 60 120, 90 175, 150 150 S 250 110, 310 140 S 380 120, 420 138 L420 220 L0 220 Z"
                fill="url(#water)"
              />
              <path
                d="M0 168 C 70 145, 110 190, 170 168 S 280 140, 340 165 S 395 150, 420 160"
                fill="none"
                stroke="var(--accent)"
                stroke-width="2"
                stroke-linecap="round"
                opacity="0.6"
              />
              <g fill="var(--accent)">
                <circle cx="150" cy="74" r="26" opacity="0.13" />
                <path
                  d="M150 52c0 0 15 16 15 25.5A15 15 0 1 1 135 77.5C135 68 150 52 150 52z"
                  opacity="0.85"
                />
                <circle cx="265" cy="96" r="19" opacity="0.1" />
                <path
                  d="M265 81c0 0 10.5 11 10.5 17.5A10.5 10.5 0 1 1 254.5 98.5C254.5 92 265 81 265 81z"
                  opacity="0.55"
                />
              </g>
              <g stroke="var(--border-strong)" stroke-width="1.5" fill="none">
                <rect x="300" y="48" width="74" height="52" rx="7" />
                <path d="M312 64h50M312 74h34M312 84h42" />
              </g>
            </svg>
          </div>
        </div>

        <p class="small muted">Multi-organisations · Français / English · Thème clair et sombre</p>
      </section>

      <section class="auth-form-side">
        <div class="auth-card">
          <div class="brand">
            <div class="brand-mark">AQ</div>
            <div class="brand-text">
              <strong>{{ 'auth.title' | t }}</strong>
              <span>{{ (mode() === 'login' ? 'auth.subtitle' : 'auth.registerSubtitle') | t }}</span>
            </div>
          </div>

          <div class="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              [class.active]="mode() === 'login'"
              [attr.aria-selected]="mode() === 'login'"
              (click)="setMode('login')"
            >
              {{ 'auth.loginTab' | t }}
            </button>
            <button
              type="button"
              role="tab"
              [class.active]="mode() === 'register'"
              [attr.aria-selected]="mode() === 'register'"
              (click)="setMode('register')"
            >
              {{ 'auth.registerTab' | t }}
            </button>
          </div>

          @if (mode() === 'login') {
            <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
              <div class="field">
                <label class="label" for="tenantCode">{{ 'auth.tenantCode' | t }}</label>
                <input
                  id="tenantCode"
                  class="input"
                  formControlName="tenantCode"
                  autocomplete="organization"
                  [class.invalid]="tenantError()"
                  (blur)="checkTenant()"
                />
                @if (tenantError()) {
                  <span class="error-text">{{ tenantError() }}</span>
                } @else if (tenantName()) {
                  <span class="hint">{{ 'auth.tenantFound' | t: { name: tenantName()! } }}</span>
                } @else {
                  <span class="hint">{{ 'auth.tenantCodeHint' | t }}</span>
                }
              </div>

              <div class="field">
                <label class="label" for="username">
                  {{ 'auth.username' | t }} <span class="req">*</span>
                </label>
                <input id="username" class="input" formControlName="username" autocomplete="username" />
              </div>

              <div class="field">
                <label class="label" for="password">
                  {{ 'auth.password' | t }} <span class="req">*</span>
                </label>
                <div style="position: relative">
                  <input
                    id="password"
                    class="input"
                    [type]="showPassword() ? 'text' : 'password'"
                    formControlName="password"
                    autocomplete="current-password"
                    style="padding-right: 2.4rem"
                  />
                  <button
                    type="button"
                    class="icon-btn plain"
                    style="position: absolute; right: 2px; top: 2px; width: 32px; height: 32px"
                    (click)="showPassword.set(!showPassword())"
                    [attr.aria-label]="'auth.password' | t"
                  >
                    <app-icon name="eye" [size]="17" />
                  </button>
                </div>
              </div>

              @if (error()) {
                <p class="error-text" style="margin-bottom: 0.8rem">{{ error() }}</p>
              }

              <button type="submit" class="btn btn-primary btn-block" [disabled]="loading()">
                @if (loading()) {
                  {{ 'auth.signingIn' | t }}
                } @else {
                  <app-icon name="logout" [size]="16" />
                  {{ 'auth.signIn' | t }}
                }
              </button>
            </form>

            <div class="demo-box">
              <strong>{{ 'auth.demoTitle' | t }}</strong>
              <div>forage-sahel — sahel / Sahel&#64;123</div>
              <div>forage-kara — kara / Kara&#64;123</div>
              <div>{{ 'auth.demoPlatform' | t }} — admin / Admin&#64;123</div>
            </div>
          } @else {
            <form [formGroup]="registerForm" (ngSubmit)="register()" novalidate>
              <div class="field">
                <label class="label" for="organizationName">
                  {{ 'auth.organizationName' | t }} <span class="req">*</span>
                </label>
                <input
                  id="organizationName"
                  class="input"
                  formControlName="organizationName"
                  autocomplete="organization"
                  [placeholder]="'auth.organizationPlaceholder' | t"
                  (input)="onOrganizationInput($event)"
                />
              </div>

              <div class="field">
                <label class="label" for="registerCode">
                  {{ 'auth.tenantCode' | t }} <span class="req">*</span>
                </label>
                <input
                  id="registerCode"
                  class="input"
                  formControlName="tenantCode"
                  autocomplete="off"
                  autocapitalize="none"
                  spellcheck="false"
                  (input)="onCodeInput($event)"
                />
                <span class="hint">{{ 'auth.tenantCodeRegisterHint' | t }}</span>
              </div>

              <div class="form-grid">
                <div class="field">
                  <label class="label" for="fullName">
                    {{ 'auth.fullName' | t }} <span class="req">*</span>
                  </label>
                  <input id="fullName" class="input" formControlName="fullName" autocomplete="name" />
                </div>
                <div class="field">
                  <label class="label" for="registerUsername">
                    {{ 'auth.username' | t }} <span class="req">*</span>
                  </label>
                  <input
                    id="registerUsername"
                    class="input"
                    formControlName="username"
                    autocomplete="username"
                  />
                </div>
                <div class="field">
                  <label class="label" for="registerEmail">{{ 'auth.email' | t }}</label>
                  <input
                    id="registerEmail"
                    class="input"
                    type="email"
                    formControlName="email"
                    autocomplete="email"
                  />
                </div>
                <div class="field">
                  <label class="label" for="registerPhone">{{ 'auth.phone' | t }}</label>
                  <input
                    id="registerPhone"
                    class="input"
                    type="tel"
                    formControlName="phone"
                    autocomplete="tel"
                  />
                </div>
                <div class="field">
                  <label class="label" for="registerPassword">
                    {{ 'auth.password' | t }} <span class="req">*</span>
                  </label>
                  <input
                    id="registerPassword"
                    class="input"
                    [type]="showPassword() ? 'text' : 'password'"
                    formControlName="password"
                    autocomplete="new-password"
                  />
                  <span class="hint">{{ 'auth.passwordHint' | t }}</span>
                </div>
                <div class="field">
                  <label class="label" for="confirmPassword">
                    {{ 'auth.confirmPassword' | t }} <span class="req">*</span>
                  </label>
                  <input
                    id="confirmPassword"
                    class="input"
                    [type]="showPassword() ? 'text' : 'password'"
                    formControlName="confirmPassword"
                    autocomplete="new-password"
                  />
                </div>
              </div>

              @if (error()) {
                <p class="error-text" style="margin-bottom: 0.8rem">{{ error() }}</p>
              }

              <button type="submit" class="btn btn-primary btn-block" [disabled]="loading()">
                @if (loading()) {
                  {{ 'auth.signingUp' | t }}
                } @else {
                  <app-icon name="users" [size]="16" />
                  {{ 'auth.signUp' | t }}
                }
              </button>
            </form>
          }

          <div class="row between" style="margin-top: 1rem">
            <div class="lang-switch">
              <button type="button" [class.active]="i18n.lang() === 'fr'" (click)="i18n.set('fr')">FR</button>
              <button type="button" [class.active]="i18n.lang() === 'en'" (click)="i18n.set('en')">EN</button>
            </div>
            <span class="small muted">AquaFacture 1.0</span>
          </div>
        </div>
      </section>
    </div>
  `,
})
export class LoginPage {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);

  protected readonly i18n = inject(I18nService);
  protected readonly theme = inject(ThemeService);

  protected readonly form = this.fb.nonNullable.group({
    tenantCode: ['forage-sahel'],
    username: ['sahel', [Validators.required]],
    password: ['', [Validators.required]],
  });

  protected readonly registerForm = this.fb.nonNullable.group({
    organizationName: ['', [Validators.required, Validators.maxLength(150)]],
    tenantCode: [
      '',
      [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(50),
        Validators.pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
      ],
    ],
    fullName: ['', [Validators.required, Validators.maxLength(150)]],
    username: [
      '',
      [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(80),
        Validators.pattern(/^[A-Za-z0-9._-]+$/),
      ],
    ],
    email: ['', [Validators.email]],
    phone: ['', [Validators.maxLength(40)]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]],
  });

  protected readonly mode = signal<'login' | 'register'>('login');
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly showPassword = signal(false);
  protected readonly tenantName = signal<string | null>(null);
  protected readonly tenantError = signal<string | null>(null);
  private codeEdited = false;

  protected setMode(mode: 'login' | 'register'): void {
    if (this.loading()) {
      return;
    }
    this.mode.set(mode);
    this.error.set('');
  }

  protected onOrganizationInput(event: Event): void {
    if (this.codeEdited) {
      return;
    }
    const name = (event.target as HTMLInputElement).value;
    this.registerForm.controls.tenantCode.setValue(this.slugify(name));
  }

  protected onCodeInput(event: Event): void {
    this.codeEdited = true;
    const input = event.target as HTMLInputElement;
    const normalized = input.value.toLowerCase();
    if (normalized !== input.value) {
      input.value = normalized;
      this.registerForm.controls.tenantCode.setValue(normalized, { emitEvent: false });
    }
  }

  protected checkTenant(): void {
    const code = this.form.controls.tenantCode.value.trim();
    this.tenantName.set(null);
    this.tenantError.set(null);
    if (code.length < 2) {
      return;
    }
    this.api.checkTenantCode(code).subscribe({
      next: (tenant) => this.tenantName.set(tenant.name),
      error: () => this.tenantError.set(this.i18n.t('auth.tenantUnknown')),
    });
  }

  protected submit(): void {
    if (this.loading()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set(this.i18n.t('errors.validation'));
      return;
    }
    const { tenantCode, username, password } = this.form.getRawValue();
    this.loading.set(true);
    this.error.set('');
    this.session.login(tenantCode.trim(), username.trim(), password).subscribe({
      next: (response) => {
        this.loading.set(false);
        const login = response as { user: { fullName: string } };
        this.toast.success(this.i18n.t('auth.welcome', { name: login.user.fullName }));
        const redirect = this.route.snapshot.queryParamMap.get('redirect') ?? '/dashboard';
        const target = this.session.role() === 'SUPER_ADMIN' ? '/tenants' : redirect;
        void this.router.navigateByUrl(target);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(messageOf(error, this.i18n.t('auth.badCredentials')));
      },
    });
  }

  protected register(): void {
    if (this.loading()) {
      return;
    }
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      this.error.set(this.i18n.t('errors.validation'));
      return;
    }

    const raw = this.registerForm.getRawValue();
    if (raw.password !== raw.confirmPassword) {
      this.error.set(this.i18n.t('auth.passwordMismatch'));
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.api
      .register({
        organizationName: raw.organizationName.trim(),
        tenantCode: raw.tenantCode.trim().toLowerCase(),
        fullName: raw.fullName.trim(),
        username: raw.username.trim(),
        email: raw.email.trim() || undefined,
        phone: raw.phone.trim() || undefined,
        password: raw.password,
      })
      .subscribe({
        next: (response) => {
          this.loading.set(false);
          this.session.adopt(response);
          this.toast.success(
            this.i18n.t('auth.registerSuccess', { name: response.user.fullName }),
          );
          void this.router.navigateByUrl('/dashboard');
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.error.set(messageOf(error, this.i18n.t('auth.registerError')));
        },
      });
  }

  private slugify(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50)
      .replace(/-+$/g, '');
  }
}
