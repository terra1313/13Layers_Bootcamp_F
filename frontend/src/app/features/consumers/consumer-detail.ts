import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';

import { ApiService } from '../../core/api.service';
import { FormatService } from '../../core/format.service';
import { messageOf } from '../../core/http';
import { I18nService } from '../../core/i18n.service';
import {
  consumerStatusKey,
  consumerStatusTone,
  invoiceStatusKey,
  invoiceStatusTone,
} from '../../core/labels';
import { ConsumerDetail, InvoiceSummary, ReadingSummary } from '../../core/models';
import { SessionService } from '../../core/session.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon';
import { AmountPipe, MoneyPipe, ShortDatePipe, TranslatePipe, VolumePipe } from '../../shared/pipes';

@Component({
  selector: 'app-consumer-detail',
  standalone: true,
  imports: [RouterLink, IconComponent, TranslatePipe, MoneyPipe, AmountPipe, VolumePipe, ShortDatePipe],
  templateUrl: './consumer-detail.html',
})
export class ConsumerDetailPage {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly format = inject(FormatService);
  protected readonly i18n = inject(I18nService);
  protected readonly session = inject(SessionService);

  protected readonly id = this.route.snapshot.paramMap.get('id') ?? '';
  protected readonly detail = signal<ConsumerDetail | null>(null);
  protected readonly readings = signal<ReadingSummary[]>([]);
  protected readonly invoices = signal<InvoiceSummary[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  protected readonly unpaidTotal = computed(() =>
    this.invoices()
      .filter((invoice) => invoice.status !== 'PAID' && invoice.status !== 'CANCELLED')
      .reduce((sum, invoice) => sum + Number(invoice.balance ?? 0), 0),
  );

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      detail: this.api.getConsumer(this.id),
      readings: this.api.listReadings({ consumerId: this.id }),
      invoices: this.api.listInvoices({ consumerId: this.id, size: 50, page: 0 }),
    }).subscribe({
      next: ({ detail, readings, invoices }) => {
        this.detail.set(detail);
        this.readings.set(readings);
        this.invoices.set(invoices.content);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(messageOf(error, this.i18n.t('common.networkError')));
        this.loading.set(false);
      },
    });
  }

  protected toggleBlock(): void {
    const consumer = this.detail()?.consumer;
    if (!consumer) {
      return;
    }
    const action = consumer.status === 'BLOCKED'
      ? this.api.unblockConsumer(consumer.id)
      : this.api.blockConsumer(consumer.id);
    action.subscribe({
      next: () => {
        this.toast.success(
          this.i18n.t(consumer.status === 'BLOCKED' ? 'consumers.activated' : 'consumers.blocked'),
        );
        this.load();
      },
      error: (error: unknown) => this.toast.error(messageOf(error, this.i18n.t('errors.generic'))),
    });
  }

  protected money(value: number | null | undefined): string {
    return this.format.money(value);
  }

  protected statusKey(): string {
    const consumer = this.detail()?.consumer;
    return consumer ? consumerStatusKey(consumer.status) : 'consumers.statusActive';
  }

  protected statusTone(): string {
    const consumer = this.detail()?.consumer;
    return consumer ? consumerStatusTone(consumer.status) : 'muted';
  }

  protected invoiceKey(status: InvoiceSummary['status']): string {
    return invoiceStatusKey(status);
  }

  protected invoiceTone(status: InvoiceSummary['status']): string {
    return invoiceStatusTone(status);
  }
}

