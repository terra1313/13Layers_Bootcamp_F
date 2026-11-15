import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ApiService } from '../../core/api.service';
import { messageOf } from '../../core/http';
import { I18nService } from '../../core/i18n.service';
import { roleKey } from '../../core/labels';
import { ThemeName } from '../../core/models';
import { SessionService } from '../../core/session.service';
import { ACCENTS, ThemeService } from '../../core/theme.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon';
import { DateTimePipe, TranslatePipe } from '../../shared/pipes';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [ReactiveFormsModule, IconComponent, TranslatePipe, DateTimePipe],
  templateUrl: './profile.html',
})
export class ProfilePage {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  protected readonly session = inject(SessionService);
  protected readonly i18n = inject(I18nService);
  protected readonly theme = inject(ThemeService);

  protected readonly accents = ACCENTS;
  protected readonly themes: ThemeName[] = ['light', 'dark', 'system'];
  protected readonly saving = signal(false);
  protected readonly error = signal('');

  protected readonly passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', [Validators.required]],
  });

  protected roleKey(): string {
    return roleKey(this.session.role());
  }

  protected setLanguage(lang: 'fr' | 'en'): void {
    this.i18n.set(lang);
  }

  protected setTheme(theme: ThemeName): void {
    this.theme.setTheme(theme);
  }

  protected setAccent(color: string): void {
    this.theme.setAccent(color);
  }

  protected setDensity(density: 'comfortable' | 'compact'): void {
    this.session.savePreferences({ density });
    this.session.syncPreferences();
  }

  protected changePassword(): void {
    if (this.saving()) {
      return;
    }
    const value = this.passwordForm.getRawValue();
    if (value.newPassword !== value.confirmPassword) {
      this.error.set(this.i18n.t('profile.mismatch'));
      return;
    }
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      this.error.set(this.i18n.t('errors.validation'));
      return;
    }
    this.saving.set(true);
    this.error.set('');
    this.api.changePassword(value.currentPassword, value.newPassword).subscribe({
      next: () => {
        this.saving.set(false);
        this.passwordForm.reset({ currentPassword: '', newPassword: '', confirmPassword: '' });
        this.toast.success(this.i18n.t('profile.passwordChanged'));
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(messageOf(error, this.i18n.t('errors.generic')));
      },
    });
  }

  protected themeLabel(theme: ThemeName): string {
    return this.i18n.t(`common.${theme}`);
  }
}
