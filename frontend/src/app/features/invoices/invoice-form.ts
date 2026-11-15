import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';

import { ApiService } from '../../core/api.service';
import { FormatService } from '../../core/format.service';
import { messageOf } from '../../core/http';
import { I18nService } from '../../core/i18n.service';
import {
  ConsumerSummary,
  InvoiceDetail,
  InvoiceRequest,
  ReadingSummary,
  Settings,
} from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon';
import { ShortDatePipe, TranslatePipe, VolumePipe } from '../../shared/pipes';

@Component({
  selector: 'app-invoice-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IconComponent, TranslatePipe, VolumePipe, ShortDatePipe],
  templateUrl: './invoice-form.html',
})
export class InvoiceFormPage {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly format = inject(FormatService);
  protected readonly i18n = inject(I18nService);

  protected readonly invoiceId = this.route.snapshot.paramMap.get('id');
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly locked = signal(false);
  protected readonly settings = signal<Settings | null>(null);
  protected readonly consumers = signal<ConsumerSummary[]>([]);
  protected readonly readings = signal<ReadingSummary[]>([]);

  protected readonly form = this.fb.group({
    consumerId: ['', [Validators.required]],
    readingId: [''],
    issueDate: [this.format.isoDate(), [Validators.required]],
    dueDate: [this.format.isoDate(), [Validators.required]],
    consumption: this.fb.control<number | null>(0),
    previousIndex: this.fb.control<number | null>(0),
    currentIndex: this.fb.control<number | null>(0),
    unitPrice: this.fb.control<number | null>(0),
    fixedFee: this.fb.control<number | null>(0),
    maintenanceFee: this.fb.control<number | null>(0),
    discount: this.fb.control<number | null>(0),
    taxRate: this.fb.control<number | null>(0),
    notes: [''],
  });

  protected readonly formValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  protected readonly selectedConsumer = computed(() => {
    const id = this.formValue().consumerId;
    return this.consumers().find((consumer) => consumer.id === id) ?? null;
  });

  protected readonly selectedReading = computed(() => {
    const id = this.formValue().readingId;
    return this.readings().find((reading) => reading.id === id) ?? null;
  });

  protected readonly totals = computed(() => {
    const value = this.formValue();
    const min = Number(this.settings()?.minimumBillableConsumption ?? 0);
    const rawConsumption = Number(value.consumption ?? 0);
    const consumption = Math.max(rawConsumption, min, 0);
    const consumptionAmount = consumption * Number(value.unitPrice ?? 0);
    const subtotal = Math.max(
      0,
      consumptionAmount + Number(value.fixedFee ?? 0) + Number(value.maintenanceFee ?? 0) - Number(value.discount ?? 0),
    );
    const tax = (subtotal * Number(value.taxRate ?? 0)) / 100;
    return { consumption, consumptionAmount, subtotal, tax, total: subtotal + tax };
  });

  constructor() {
    const queryConsumer = this.route.snapshot.queryParamMap.get('consumer') ?? '';
    const queryReading = this.route.snapshot.queryParamMap.get('reading') ?? '';

    forkJoin({
      settings: this.api.getSettings(),
      consumers: this.api.listConsumers({ size: 200, page: 0 }),
      invoice: this.invoiceId ? this.api.getInvoice(this.invoiceId) : of(null),
    }).subscribe({
      next: ({ settings, consumers, invoice }) => {
        this.settings.set(settings);
        this.consumers.set(consumers.content);

        if (invoice) {
          this.patchFromInvoice(invoice, settings);
          this.locked.set(invoice.status !== 'DRAFT');
          this.loadReadings(invoice.consumerId, invoice.readingId ?? '');
        } else {
          const today = this.format.isoDate();
          const consumer = consumers.content.find((item) => item.id === queryConsumer);
          this.form.patchValue({
            consumerId: queryConsumer,
            issueDate: today,
            dueDate: this.format.addDays(today, settings.paymentDelayDays),
            unitPrice: settings.unitPrice,
            fixedFee: settings.fixedFee,
            maintenanceFee: settings.meterMaintenanceFee,
            discount: settings.discountAmount,
            taxRate: settings.taxRate,
            previousIndex: Number(consumer?.lastIndex ?? 0),
            currentIndex: Number(consumer?.lastIndex ?? 0),
            consumption: 0,
          });
          if (queryConsumer) {
            this.loadReadings(queryConsumer, queryReading);
          }
        }
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(messageOf(error, this.i18n.t('common.networkError')));
        this.loading.set(false);
      },
    });
  }

  protected onConsumerChange(consumerId: string): void {
    const consumer = this.consumers().find((item) => item.id === consumerId);
    const last = Number(consumer?.lastIndex ?? 0);
    this.form.patchValue({
      consumerId,
      readingId: '',
      previousIndex: last,
      currentIndex: last,
      consumption: 0,
    });
    this.loadReadings(consumerId, '');
  }

  protected onReadingChange(readingId: string): void {
    this.form.patchValue({ readingId });
    const reading = this.readings().find((item) => item.id === readingId);
    if (reading) {
      this.form.patchValue({
        consumption: reading.consumption,
        previousIndex: reading.previousIndex,
        currentIndex: reading.currentIndex,
      });
    }
  }

  protected onIndexChange(): void {
    const value = this.form.getRawValue();
    const consumption = Math.max(0, Number(value.currentIndex ?? 0) - Number(value.previousIndex ?? 0));
    this.form.patchValue({ consumption }, { emitEvent: true });
  }

  protected save(issue: boolean): void {
    if (this.saving() || this.locked()) {
      return;
    }
    if (this.form.invalid || !this.formValue().consumerId) {
      this.form.markAllAsTouched();
      this.error.set(this.i18n.t('errors.validation'));
      return;
    }

    const value = this.form.getRawValue();
    const request: InvoiceRequest = {
      consumerId: value.consumerId ?? '',
      readingId: value.readingId || null,
      issueDate: value.issueDate ?? undefined,
      dueDate: value.dueDate ?? undefined,
      consumption: value.readingId ? null : Number(value.consumption ?? 0),
      previousIndex: value.readingId ? null : Number(value.previousIndex ?? 0),
      currentIndex: value.readingId ? null : Number(value.currentIndex ?? 0),
      unitPrice: value.unitPrice,
      fixedFee: value.fixedFee,
      maintenanceFee: value.maintenanceFee,
      discount: value.discount,
      taxRate: value.taxRate,
      notes: value.notes?.trim() || null,
    };

    this.saving.set(true);
    const action = this.invoiceId
      ? this.api.updateInvoice(this.invoiceId, request)
      : this.api.createInvoice(request);

    action.subscribe({
      next: (detail) => {
        if (!issue) {
          this.saving.set(false);
          this.toast.success(this.i18n.t(this.invoiceId ? 'invoices.updated' : 'invoices.created'));
          void this.router.navigate(['/invoices', detail.id]);
          return;
        }
        this.api.issueInvoice(detail.id).subscribe({
          next: (issued) => {
            this.saving.set(false);
            this.toast.success(this.i18n.t('invoices.issued', { number: issued.number ?? '' }));
            void this.router.navigate(['/invoices', issued.id]);
          },
          error: (error: unknown) => {
            this.saving.set(false);
            this.error.set(messageOf(error, this.i18n.t('errors.generic')));
          },
        });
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

  private loadReadings(consumerId: string, preselect: string): void {
    this.readings.set([]);
    if (!consumerId) {
      return;
    }
    this.api.listReadings({ consumerId }).subscribe({
      next: (readings) => {
        this.readings.set(readings);
        const target = preselect ? readings.find((reading) => reading.id === preselect) : undefined;
        if (target) {
          this.form.patchValue({
            readingId: target.id,
            consumption: target.consumption,
            previousIndex: target.previousIndex,
            currentIndex: target.currentIndex,
          });
        }
      },
      error: () => undefined,
    });
  }

  private patchFromInvoice(invoice: InvoiceDetail, settings: Settings): void {
    this.form.patchValue({
      consumerId: invoice.consumerId,
      readingId: invoice.readingId ?? '',
      issueDate: invoice.issueDate,
      dueDate: invoice.dueDate,
      consumption: invoice.consumption,
      previousIndex: invoice.previousIndex ?? 0,
      currentIndex: invoice.currentIndex ?? 0,
      unitPrice: invoice.unitPrice ?? settings.unitPrice,
      fixedFee: invoice.fixedFee ?? settings.fixedFee,
      maintenanceFee: invoice.maintenanceFee ?? settings.meterMaintenanceFee,
      discount: invoice.discount ?? settings.discountAmount,
      taxRate: invoice.taxRate ?? settings.taxRate,
      notes: invoice.notes ?? '',
    });
  }
}
