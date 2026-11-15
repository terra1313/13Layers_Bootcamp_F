import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ApiService } from '../../core/api.service';
import { FormatService } from '../../core/format.service';
import { messageOf } from '../../core/http';
import { I18nService } from '../../core/i18n.service';
import { PenaltyBase, Settings, SettingsRequest } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon';
import { TranslatePipe } from '../../shared/pipes';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [ReactiveFormsModule, IconComponent, TranslatePipe],
  templateUrl: './settings.html',
})
export class SettingsPage {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  private readonly format = inject(FormatService);
  protected readonly i18n = inject(I18nService);

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly settings = signal<Settings | null>(null);

  protected readonly form = this.fb.group({
    unitPrice: this.fb.control<number | null>(0, [Validators.required, Validators.min(0)]),
    fixedFee: this.fb.control<number | null>(0, [Validators.min(0)]),
    meterMaintenanceFee: this.fb.control<number | null>(0, [Validators.min(0)]),
    minimumBillableConsumption: this.fb.control<number | null>(0, [Validators.min(0)]),
    discountAmount: this.fb.control<number | null>(0, [Validators.min(0)]),
    taxRate: this.fb.control<number | null>(0, [Validators.min(0)]),
    taxLabel: [''],
    penaltyRate: this.fb.control<number | null>(0, [Validators.min(0)]),
    penaltyPeriodDays: this.fb.control<number | null>(10, [Validators.min(1)]),
    penaltyBase: ['BALANCE' as PenaltyBase],
    penaltyMaxPeriods: this.fb.control<number | null>(null, [Validators.min(0)]),
    paymentDelayDays: this.fb.control<number | null>(30, [Validators.min(1)]),
    invoicePrefix: ['FA'],
    receiptPrefix: ['REC'],
    logoUrl: [''],
    accentColor: ['#0e7c86'],
    invoiceFooter: [''],
    invoiceNote: [''],
    waterUnitLabel: ['m³'],
    language: ['fr'],
  });

  protected readonly formValue = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });

  protected readonly example = computed(() => {
    const value = this.formValue();
    const consumption = Math.max(Number(value.minimumBillableConsumption ?? 0), 10);
    const amount = consumption * Number(value.unitPrice ?? 0);
    const subtotal = Math.max(
      0,
      amount + Number(value.fixedFee ?? 0) + Number(value.meterMaintenanceFee ?? 0) - Number(value.discountAmount ?? 0),
    );
    const tax = (subtotal * Number(value.taxRate ?? 0)) / 100;
    return { consumption, subtotal, tax, total: subtotal + tax };
  });

  protected readonly penaltyExample = computed(() => {
    const value = this.formValue();
    const periods = 3;
    const base = 10000;
    const amount = (base * Number(value.penaltyRate ?? 0) * periods) / 100;
    return { base, periods, amount };
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.getSettings().subscribe({
      next: (settings) => {
        this.settings.set(settings);
        this.form.reset({
          unitPrice: settings.unitPrice,
          fixedFee: settings.fixedFee,
          meterMaintenanceFee: settings.meterMaintenanceFee,
          minimumBillableConsumption: settings.minimumBillableConsumption,
          discountAmount: settings.discountAmount,
          taxRate: settings.taxRate,
          taxLabel: settings.taxLabel ?? '',
          penaltyRate: settings.penaltyRate,
          penaltyPeriodDays: settings.penaltyPeriodDays,
          penaltyBase: settings.penaltyBase,
          penaltyMaxPeriods: settings.penaltyMaxPeriods ?? null,
          paymentDelayDays: settings.paymentDelayDays,
          invoicePrefix: settings.invoicePrefix,
          receiptPrefix: settings.receiptPrefix,
          logoUrl: settings.logoUrl ?? '',
          accentColor: settings.accentColor ?? '#0e7c86',
          invoiceFooter: settings.invoiceFooter ?? '',
          invoiceNote: settings.invoiceNote ?? '',
          waterUnitLabel: settings.waterUnitLabel || 'm³',
          language: settings.language || 'fr',
        });
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(messageOf(error, this.i18n.t('common.networkError')));
        this.loading.set(false);
      },
    });
  }

  protected save(): void {
    if (this.saving()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set(this.i18n.t('errors.validation'));
      return;
    }
    const value = this.form.getRawValue();
    const request: SettingsRequest = {
      unitPrice: Number(value.unitPrice ?? 0),
      fixedFee: Number(value.fixedFee ?? 0),
      meterMaintenanceFee: Number(value.meterMaintenanceFee ?? 0),
      minimumBillableConsumption: Number(value.minimumBillableConsumption ?? 0),
      discountAmount: Number(value.discountAmount ?? 0),
      taxRate: Number(value.taxRate ?? 0),
      taxLabel: value.taxLabel?.trim() || undefined,
      penaltyRate: Number(value.penaltyRate ?? 0),
      penaltyPeriodDays: Number(value.penaltyPeriodDays ?? 10),
      penaltyBase: (value.penaltyBase as PenaltyBase) ?? 'BALANCE',
      penaltyMaxPeriods: value.penaltyMaxPeriods ?? null,
      paymentDelayDays: Number(value.paymentDelayDays ?? 30),
      invoicePrefix: value.invoicePrefix?.trim() || 'FA',
      receiptPrefix: value.receiptPrefix?.trim() || 'REC',
      logoUrl: value.logoUrl?.trim() || undefined,
      accentColor: value.accentColor?.trim() || undefined,
      invoiceFooter: value.invoiceFooter?.trim() || undefined,
      invoiceNote: value.invoiceNote?.trim() || undefined,
      waterUnitLabel: value.waterUnitLabel?.trim() || 'm³',
      language: value.language || 'fr',
    };

    this.saving.set(true);
    this.error.set('');
    this.api.updateSettings(request).subscribe({
      next: (settings) => {
        this.settings.set(settings);
        this.saving.set(false);
        this.toast.success(this.i18n.t('settings.saved'));
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(messageOf(error, this.i18n.t('errors.generic')));
      },
    });
  }

  protected money(value: number | null | undefined): string {
    return this.format.money(value);
  }
}
