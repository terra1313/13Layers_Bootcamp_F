import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ApiService } from '../../core/api.service';
import { ConfirmService } from '../../core/confirm.service';
import { messageOf } from '../../core/http';
import { I18nService } from '../../core/i18n.service';
import { roleKey } from '../../core/labels';
import { Role, UserRequest, UserSummary } from '../../core/models';
import { SessionService } from '../../core/session.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon';
import { DateTimePipe, TranslatePipe } from '../../shared/pipes';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [ReactiveFormsModule, IconComponent, TranslatePipe, DateTimePipe],
  templateUrl: './users.html',
})
export class UsersPage {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  protected readonly i18n = inject(I18nService);
  protected readonly session = inject(SessionService);

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly users = signal<UserSummary[]>([]);
  protected readonly showForm = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly formError = signal('');

  protected readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.minLength(3)]],
    fullName: ['', [Validators.required]],
    email: [''],
    phone: [''],
    password: [''],
    role: ['TENANT_ADMIN' as Role, [Validators.required]],
    active: [true],
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.listUsers().subscribe({
      next: (users) => {
        this.users.set(users);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(messageOf(error, this.i18n.t('common.networkError')));
        this.loading.set(false);
      },
    });
  }

  protected openCreate(): void {
    this.editingId.set(null);
    this.formError.set('');
    this.form.reset({
      username: '',
      fullName: '',
      email: '',
      phone: '',
      password: '',
      role: 'TENANT_ADMIN',
      active: true,
    });
    this.form.controls.username.enable();
    this.showForm.set(true);
  }

  protected openEdit(user: UserSummary): void {
    this.editingId.set(user.id);
    this.formError.set('');
    this.form.reset({
      username: user.username,
      fullName: user.fullName,
      email: user.email ?? '',
      phone: user.phone ?? '',
      password: '',
      role: 'TENANT_ADMIN',
      active: user.active ?? true,
    });
    this.form.controls.username.disable();
    this.showForm.set(true);
  }

  protected closeForm(): void {
    this.showForm.set(false);
  }

  protected save(): void {
    if (this.saving()) {
      return;
    }
    const value = this.form.getRawValue();
    if (!this.editingId() && !value.password.trim()) {
      this.formError.set(this.i18n.t('users.passwordRequired'));
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set(this.i18n.t('errors.validation'));
      return;
    }

    const request: UserRequest = {
      username: value.username.trim(),
      fullName: value.fullName.trim(),
      email: value.email.trim() || undefined,
      phone: value.phone.trim() || undefined,
      password: value.password.trim() || undefined,
      role: 'TENANT_ADMIN',
      active: value.active,
    };

    this.saving.set(true);
    const editing = this.editingId();
    const action = editing ? this.api.updateUser(editing, request) : this.api.createUser(request);
    action.subscribe({
      next: () => {
        this.saving.set(false);
        this.showForm.set(false);
        this.toast.success(this.i18n.t(editing ? 'users.updated' : 'users.created'));
        this.load();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.formError.set(messageOf(error, this.i18n.t('errors.generic')));
      },
    });
  }

  protected async resetPassword(user: UserSummary): Promise<void> {
    const password = await this.confirm.prompt({
      title: this.i18n.t('users.resetPassword'),
      message: this.i18n.t('users.resetPasswordMessage', { username: user.username }),
      confirmLabel: this.i18n.t('users.resetPasswordAction'),
      input: {
        label: this.i18n.t('users.newPassword'),
        type: 'password',
        required: true,
        minLength: 8,
      },
    });
    if (!password) {
      return;
    }
    this.api.resetPassword(user.id, password).subscribe({
      next: () => this.toast.success(this.i18n.t('users.passwordReset')),
      error: (error: unknown) => this.toast.error(messageOf(error, this.i18n.t('errors.generic'))),
    });
  }

  protected async remove(user: UserSummary): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: this.i18n.t('common.delete'),
      message: this.i18n.t('users.deleteConfirm'),
      confirmLabel: this.i18n.t('common.delete'),
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.api.deleteUser(user.id).subscribe({
      next: () => {
        this.toast.success(this.i18n.t('common.deleted'));
        this.load();
      },
      error: (error: unknown) => this.toast.error(messageOf(error, this.i18n.t('errors.generic'))),
    });
  }

  protected roleKey(role: Role): string {
    return roleKey(role);
  }

  protected roleTone(role: Role): string {
    return role === 'TENANT_ADMIN' || role === 'SUPER_ADMIN' ? 'info' : role === 'VIEWER' ? 'muted' : 'ok';
  }
}
