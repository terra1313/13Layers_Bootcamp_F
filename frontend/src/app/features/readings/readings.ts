import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { ApiService } from '../../core/api.service';
import { ConfirmService } from '../../core/confirm.service';
import { FormatService } from '../../core/format.service';
import { messageOf } from '../../core/http';
import { I18nService } from '../../core/i18n.service';
import {
  ConsumerSummary,
  MeterSummary,
  ReadingRequest,
  ReadingSummary,
} from '../../core/models';
import { SessionService } from '../../core/session.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon';
import { AmountPipe, ShortDatePipe, TranslatePipe, VolumePipe } from '../../shared/pipes';

@Component({
  selector: 'app-readings',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    IconComponent,
    TranslatePipe,
    AmountPipe,
    VolumePipe,
    ShortDatePipe,
  ],
  templateUrl: './readings.html',
})
export class ReadingsPage {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly format = inject(FormatService);
  protected readonly i18n = inject(I18nService);
  protected readonly session = inject(SessionService);

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly readings = signal<ReadingSummary[]>([]);
  protected readonly consumers = signal<ConsumerSummary[]>([]);
  protected readonly meters = signal<MeterSummary[]>([]);
  protected readonly allReadings = signal<ReadingSummary[]>([]);

  protected readonly consumerFilter = signal(this.route.snapshot.queryParamMap.get('consumer') ?? '');
  protected readonly meterFilter = signal('');

  protected readonly showForm = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly formError = signal('');

  protected readonly form = this.fb.nonNullable.group({
    consumerId: [''],
    meterId: [''],
    previousIndex: this.fb.control<number | null>(0),
    currentIndex: this.fb.control<number | null>(0),
    periodStart: [this.monthStart()],
    periodEnd: [this.format.isoDate()],
    readingDate: [this.format.isoDate()],
    notes: [''],
  });

  protected readonly formValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  protected readonly withMeter = computed(() => this.consumers().filter((consumer) => !!consumer.meterId));

  protected readonly selectedConsumer = computed(() => {
    const id = this.formValue().consumerId;
    return this.consumers().find((consumer) => consumer.id === id) ?? null;
  });

  protected readonly selectedMeter = computed(() => {
    const id = this.formValue().meterId;
    return this.meters().find((meter) => meter.id === id) ?? null;
  });

  protected readonly lastIndexHint = computed(() => this.lastIndexFor(this.formValue().meterId ?? ''));

  protected readonly preview = computed(() => {
    const value = this.formValue();
    const previous = Number(value.previousIndex ?? 0);
    const current = Number(value.currentIndex ?? 0);
    return Math.max(0, current - previous);
  });

  protected readonly previewInvalid = computed(
    () => Number(this.formValue().currentIndex ?? 0) < Number(this.formValue().previousIndex ?? 0),
  );

  constructor() {
    this.loadReferenceData();
    this.load();
  }

  protected loadReferenceData(): void {
    forkJoin({
      consumers: this.api.listConsumers({ size: 200, page: 0 }),
      meters: this.api.listMeters(),
      readings: this.api.listReadings(),
    }).subscribe({
      next: ({ consumers, meters, readings }) => {
        this.consumers.set(consumers.content);
        this.meters.set(meters);
        this.allReadings.set(readings);
        const preselect = this.consumerFilter();
        if (preselect) {
          this.openCreate(preselect);
        }
      },
      error: () => undefined,
    });
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api
      .listReadings({
        consumerId: this.consumerFilter() || undefined,
        meterId: this.meterFilter() || undefined,
      })
      .subscribe({
        next: (readings) => {
          this.readings.set(readings);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.error.set(messageOf(error, this.i18n.t('common.networkError')));
          this.loading.set(false);
        },
      });
  }

  protected refreshAll(): void {
    this.load();
    this.api.listReadings().subscribe({
      next: (readings) => this.allReadings.set(readings),
      error: () => undefined,
    });
  }

  protected onConsumerFilter(value: string): void {
    this.consumerFilter.set(value);
    this.meterFilter.set('');
    this.load();
  }

  protected onMeterFilter(value: string): void {
    this.meterFilter.set(value);
    this.consumerFilter.set('');
    this.load();
  }

  protected openCreate(consumerId = ''): void {
    const consumer = this.consumers().find((item) => item.id === consumerId);
    this.editingId.set(null);
    this.formError.set('');
    this.form.reset({
      consumerId: consumer?.id ?? '',
      meterId: consumer?.meterId ?? '',
      previousIndex: consumer?.meterId ? this.lastIndexFor(consumer.meterId) : 0,
      currentIndex: 0,
      periodStart: this.monthStart(),
      periodEnd: this.format.isoDate(),
      readingDate: this.format.isoDate(),
      notes: '',
    });
    this.showForm.set(true);
  }

  protected openEdit(reading: ReadingSummary): void {
    this.editingId.set(reading.id);
    this.formError.set('');
    this.form.reset({
      consumerId: reading.consumerId ?? '',
      meterId: reading.meterId,
      previousIndex: reading.previousIndex,
      currentIndex: reading.currentIndex,
      periodStart: reading.periodStart ?? this.monthStart(),
      periodEnd: reading.periodEnd ?? this.format.isoDate(),
      readingDate: reading.readingDate,
      notes: reading.notes ?? '',
    });
    this.showForm.set(true);
  }

  protected closeForm(): void {
    this.showForm.set(false);
  }

  protected onConsumerChange(consumerId: string): void {
    const consumer = this.consumers().find((item) => item.id === consumerId);
    this.form.patchValue({
      consumerId,
      meterId: consumer?.meterId ?? '',
      previousIndex: consumer?.meterId ? this.lastIndexFor(consumer.meterId) : 0,
    });
  }

  protected onMeterChange(meterId: string): void {
    const consumer = this.consumers().find((item) => item.meterId === meterId);
    this.form.patchValue({
      meterId,
      consumerId: consumer?.id ?? '',
      previousIndex: this.lastIndexFor(meterId),
    });
  }

  protected save(): void {
    if (this.saving()) {
      return;
    }
    const value = this.form.getRawValue();
    if (!value.meterId) {
      this.formError.set(this.i18n.t('readings.chooseMeter'));
      return;
    }
    if (this.previewInvalid()) {
      this.formError.set(this.i18n.t('readings.indexCheck'));
      return;
    }
    const request: ReadingRequest = {
      meterId: value.meterId,
      consumerId: value.consumerId || undefined,
      previousIndex: value.previousIndex ?? 0,
      currentIndex: value.currentIndex ?? 0,
      periodStart: value.periodStart || undefined,
      periodEnd: value.periodEnd || undefined,
      readingDate: value.readingDate || undefined,
      notes: value.notes.trim() || undefined,
    };

    this.saving.set(true);
    const action = this.editingId()
      ? this.api.updateReading(this.editingId()!, request)
      : this.api.createReading(request);

    action.subscribe({
      next: () => {
        this.saving.set(false);
        this.showForm.set(false);
        this.toast.success(this.i18n.t(this.editingId() ? 'readings.updated' : 'readings.created'));
        this.refreshAll();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.formError.set(messageOf(error, this.i18n.t('errors.generic')));
      },
    });
  }

  protected async remove(reading: ReadingSummary): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: this.i18n.t('common.delete'),
      message: this.i18n.t('readings.deleteConfirm'),
      confirmLabel: this.i18n.t('common.delete'),
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.api.deleteReading(reading.id).subscribe({
      next: () => {
        this.toast.success(this.i18n.t('common.deleted'));
        this.refreshAll();
      },
      error: (error: unknown) => this.toast.error(messageOf(error, this.i18n.t('errors.generic'))),
    });
  }

  private lastIndexFor(meterId: string): number {
    if (!meterId) {
      return 0;
    }
    const readings = this.allReadings().filter((reading) => reading.meterId === meterId);
    if (readings.length === 0) {
      const meter = this.meters().find((item) => item.id === meterId);
      return Number(meter?.lastIndex ?? 0);
    }
    return readings.reduce((latest, reading) =>
      reading.readingDate > latest.readingDate ? reading : latest,
    ).currentIndex;
  }

  private monthStart(): string {
    return `${this.format.isoDate().slice(0, 7)}-01`;
  }
}
