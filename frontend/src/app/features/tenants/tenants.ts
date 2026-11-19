import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ApiService } from '../../core/api.service';
import { ConfirmService } from '../../core/confirm.service';
import { messageOf } from '../../core/http';
import { I18nService } from '../../core/i18n.service';
import { TenantDetail } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon';
import { TranslatePipe } from '../../shared/pipes';

@Component({
  selector: 'app-tenants',
  standalone: true,
  imports: [ReactiveFormsModule, IconComponent, TranslatePipe],
  templateUrl: './tenants.html',
})
export class TenantsPage {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  protected readonly i18n = inject(I18nService);

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly tenants = signal<TenantDetail[]>([]);
  protected readonly showForm = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly formError = signal('');

  protected readonly stats = computed(() => {
    const tenants = this.tenants();
    return {
      total: tenants.length,
      active: tenants.filter((tenant) => tenant.active).length,
      consumers: tenants.reduce((sum, tenant) => sum + tenant.consumerCount, 0),
      invoices: tenants.reduce((sum, tenant) => sum + tenant.invoiceCount, 0),
    };
  });

  protected readonly form = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.minLength(2)]],
    name: ['', [Validators.required]],
    legalName: [''],
    address: [''],
    phone: [''],
    email: [''],
    logoUrl: [''],
    currency: ['XOF', [Validators.required]],
    locale: ['fr-FR', [Validators.required]],
    active: [true],
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.listTenants().subscribe({
      next: (tenants) => {
        this.tenants.set(tenants);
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
      code: '',
      name: '',
      legalName: '',
      address: '',
      phone: '',
      email: '',
      logoUrl: '',
      currency: 'XOF',
      locale: 'fr-FR',
      active: true,
    });
    this.showForm.set(true);
  }

  protected openEdit(tenant: TenantDetail): void {
    this.editingId.set(tenant.id);
    this.formError.set('');
    this.form.reset({
      code: tenant.code,
      name: tenant.name,
      legalName: tenant.legalName ?? '',
      address: tenant.address ?? '',
      phone: tenant.phone ?? '',
      email: tenant.email ?? '',
      logoUrl: tenant.logoUrl ?? '',
      currency: tenant.currency || 'XOF',
      locale: tenant.locale || 'fr-FR',
      active: tenant.active,
    });
    this.showForm.set(true);
  }

  protected closeForm(): void {
    this.showForm.set(false);
  }

  protected save(): void {
    if (this.saving()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set(this.i18n.t('errors.validation'));
      return;
    }
    const value = this.form.getRawValue();
    const request = {
      code: value.code.trim().toLowerCase(),
      name: value.name.trim(),
      legalName: value.legalName.trim() || undefined,
      address: value.address.trim() || undefined,
      phone: value.phone.trim() || undefined,
      email: value.email.trim() || undefined,
      logoUrl: value.logoUrl.trim() || undefined,
      currency: value.currency.trim().toUpperCase(),
      locale: value.locale.trim(),
      active: value.active,
    };

    this.saving.set(true);
    const editing = this.editingId();
    const action = editing ? this.api.updateTenant(editing, request) : this.api.createTenant(request);
    action.subscribe({
      next: () => {
        this.saving.set(false);
        this.showForm.set(false);
        this.toast.success(this.i18n.t(editing ? 'tenants.updated' : 'tenants.created'));
        this.load();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.formError.set(messageOf(error, this.i18n.t('errors.generic')));
      },
    });
  }

  protected async toggle(tenant: TenantDetail): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: this.i18n.t(tenant.active ? 'tenants.deactivate' : 'tenants.activate'),
      message: this.i18n.t(tenant.active ? 'tenants.deactivateConfirm' : 'tenants.activateConfirm'),
      confirmLabel: this.i18n.t(tenant.active ? 'tenants.deactivate' : 'tenants.activate'),
      tone: tenant.active ? 'danger' : 'primary',
    });
    if (!confirmed) {
      return;
    }
    const action = tenant.active ? this.api.deactivateTenant(tenant.id) : this.api.activateTenant(tenant.id);
    action.subscribe({
      next: () => {
        this.toast.success(this.i18n.t('tenants.updated'));
        this.load();
      },
      error: (error: unknown) => this.toast.error(messageOf(error, this.i18n.t('errors.generic'))),
    });
  }
}
