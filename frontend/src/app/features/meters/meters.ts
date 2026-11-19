import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ApiService } from '../../core/api.service';
import { ConfirmService } from '../../core/confirm.service';
import { FormatService } from '../../core/format.service';
import { messageOf } from '../../core/http';
import { I18nService } from '../../core/i18n.service';
import { meterStatusKey, meterStatusTone } from '../../core/labels';
import {
  ConsumerSummary,
  MeterRequest,
  MeterStatus,
  MeterSummary,
} from '../../core/models';
import { SessionService } from '../../core/session.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon';
import { ShortDatePipe, TranslatePipe } from '../../shared/pipes';

@Component({
  selector: 'app-meters',
  standalone: true,
  imports: [ReactiveFormsModule, IconComponent, TranslatePipe, ShortDatePipe],
  templateUrl: './meters.html',
})
export class MetersPage {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  private readonly format = inject(FormatService);
  private readonly confirm = inject(ConfirmService);
  protected readonly i18n = inject(I18nService);
  protected readonly session = inject(SessionService);

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly meters = signal<MeterSummary[]>([]);
  protected readonly consumers = signal<ConsumerSummary[]>([]);
  protected readonly search = signal('');

  protected readonly showForm = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly formError = signal('');

  protected readonly maintenanceFor = signal<MeterSummary | null>(null);
  protected readonly maintenanceDate = signal(this.format.isoDate());
  protected readonly maintenanceNote = signal('');
  protected readonly maintenanceSaving = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    serialNumber: ['', [Validators.required]],
    type: [''],
    diameterMm: this.fb.control<number | null>(null),
    installationDate: [this.format.isoDate()],
    lastMaintenanceDate: [''],
    nextMaintenanceDate: [''],
    status: ['ACTIVE' as MeterStatus],
    consumerId: [''],
  });

  protected readonly filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    if (!term) {
      return this.meters();
    }
    return this.meters().filter(
      (meter) =>
        meter.serialNumber.toLowerCase().includes(term) ||
        (meter.consumerName ?? '').toLowerCase().includes(term),
    );
  });

  constructor() {
    this.load();
    this.api.listConsumers({ size: 200, page: 0 }).subscribe({
      next: (result) => this.consumers.set(result.content),
      error: () => undefined,
    });
  }

  protected load(): void {
    this.loading.set(true);
    this.api.listMeters().subscribe({
      next: (meters) => {
        this.meters.set(meters);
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
      serialNumber: '',
      type: '',
      diameterMm: null,
      installationDate: this.format.isoDate(),
      lastMaintenanceDate: '',
      nextMaintenanceDate: '',
      status: 'ACTIVE',
      consumerId: '',
    });
    this.showForm.set(true);
  }

  protected openEdit(meter: MeterSummary): void {
    this.editingId.set(meter.id);
    this.formError.set('');
    this.form.reset({
      serialNumber: meter.serialNumber,
      type: meter.type ?? '',
      diameterMm: meter.diameterMm ?? null,
      installationDate: meter.installationDate ?? this.format.isoDate(),
      lastMaintenanceDate: meter.lastMaintenanceDate ?? '',
      nextMaintenanceDate: meter.nextMaintenanceDate ?? '',
      status: meter.status,
      consumerId: meter.consumerId ?? '',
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
    const request: MeterRequest = {
      serialNumber: value.serialNumber.trim(),
      type: value.type.trim() || undefined,
      diameterMm: value.diameterMm ?? undefined,
      installationDate: value.installationDate || undefined,
      lastMaintenanceDate: value.lastMaintenanceDate || undefined,
      nextMaintenanceDate: value.nextMaintenanceDate || undefined,
      status: value.status,
      consumerId: value.consumerId || undefined,
    };

    this.saving.set(true);
    const action = this.editingId()
      ? this.api.updateMeter(this.editingId()!, request)
      : this.api.createMeter(request);

    action.subscribe({
      next: () => {
        this.saving.set(false);
        this.showForm.set(false);
        this.toast.success(this.i18n.t(this.editingId() ? 'meters.updated' : 'meters.created'));
        this.load();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.formError.set(messageOf(error, this.i18n.t('errors.generic')));
      },
    });
  }

  protected openMaintenance(meter: MeterSummary): void {
    this.maintenanceFor.set(meter);
    this.maintenanceDate.set(this.format.isoDate());
    this.maintenanceNote.set('');
  }

  protected closeMaintenance(): void {
    this.maintenanceFor.set(null);
  }

  protected saveMaintenance(): void {
    const meter = this.maintenanceFor();
    if (!meter || this.maintenanceSaving()) {
      return;
    }
    this.maintenanceSaving.set(true);
    this.api.registerMaintenance(meter.id, this.maintenanceDate(), this.maintenanceNote()).subscribe({
      next: () => {
        this.maintenanceSaving.set(false);
        this.maintenanceFor.set(null);
        this.toast.success(this.i18n.t('meters.maintenanceSaved'));
        this.load();
      },
      error: (error: unknown) => {
        this.maintenanceSaving.set(false);
        this.toast.error(messageOf(error, this.i18n.t('errors.generic')));
      },
    });
  }

  protected async remove(meter: MeterSummary): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: this.i18n.t('common.delete'),
      message: this.i18n.t('meters.deleteConfirm'),
      confirmLabel: this.i18n.t('common.delete'),
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.api.deleteMeter(meter.id).subscribe({
      next: () => {
        this.toast.success(this.i18n.t('common.deleted'));
        this.load();
      },
      error: (error: unknown) => this.toast.error(messageOf(error, this.i18n.t('errors.generic'))),
    });
  }

  protected statusKey(status: MeterStatus): string {
    return meterStatusKey(status);
  }

  protected statusTone(status: MeterStatus): string {
    return meterStatusTone(status);
  }
}
