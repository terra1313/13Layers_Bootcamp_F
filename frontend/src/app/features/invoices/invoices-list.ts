import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { ApiService } from '../../core/api.service';
import { ConfirmService } from '../../core/confirm.service';
import { messageOf } from '../../core/http';
import { I18nService } from '../../core/i18n.service';
import {
  invoiceStatusKey,
  invoiceStatusTone,
} from '../../core/labels';
import {
  ConsumerSummary,
  InvoiceStatus,
  InvoiceSummary,
  PageResponse,
} from '../../core/models';
import { SessionService } from '../../core/session.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon';
import { MoneyPipe, ShortDatePipe, TranslatePipe, VolumePipe } from '../../shared/pipes';

@Component({
  selector: 'app-invoices-list',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent, TranslatePipe, MoneyPipe, VolumePipe, ShortDatePipe],
  templateUrl: './invoices-list.html',
})
export class InvoicesListPage {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  protected readonly i18n = inject(I18nService);
  protected readonly session = inject(SessionService);

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly result = signal<PageResponse<InvoiceSummary> | null>(null);
  protected readonly consumers = signal<ConsumerSummary[]>([]);

  protected readonly status = signal<InvoiceStatus | ''>('');
  protected readonly consumerId = signal('');
  protected readonly from = signal('');
  protected readonly to = signal('');
  protected readonly page = signal(0);
  protected readonly size = 20;

  protected readonly pages = computed(() => {
    const total = this.result()?.totalPages ?? 0;
    if (total <= 1) {
      return [];
    }
    const current = this.result()?.page ?? 0;
    const start = Math.max(0, Math.min(current - 2, total - 5));
    return Array.from({ length: Math.min(5, total) }, (_value, index) => start + index);
  });

  constructor() {
    this.api.listConsumers({ size: 200, page: 0 }).subscribe({
      next: (result) => this.consumers.set(result.content),
      error: () => undefined,
    });
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api
      .listInvoices({
        page: this.page(),
        size: this.size,
        status: this.status(),
        consumerId: this.consumerId(),
        from: this.from(),
        to: this.to(),
      })
      .subscribe({
        next: (result) => {
          this.result.set(result);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.error.set(messageOf(error, this.i18n.t('common.networkError')));
          this.loading.set(false);
        },
      });
  }

  protected applyFilters(): void {
    this.page.set(0);
    this.load();
  }

  protected resetFilters(): void {
    this.status.set('');
    this.consumerId.set('');
    this.from.set('');
    this.to.set('');
    this.page.set(0);
    this.load();
  }

  protected goTo(page: number): void {
    if (page < 0 || page >= (this.result()?.totalPages ?? 1)) {
      return;
    }
    this.page.set(page);
    this.load();
  }

  protected async issue(invoice: InvoiceSummary): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: this.i18n.t('invoices.issue'),
      message: this.i18n.t('invoices.issueConfirm'),
      confirmLabel: this.i18n.t('invoices.issue'),
    });
    if (!confirmed) {
      return;
    }
    this.api.issueInvoice(invoice.id).subscribe({
      next: (detail) => {
        this.toast.success(this.i18n.t('invoices.issued', { number: detail.number ?? '' }));
        this.load();
      },
      error: (error: unknown) => this.toast.error(messageOf(error, this.i18n.t('errors.generic'))),
    });
  }

  protected async remove(invoice: InvoiceSummary): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: this.i18n.t('common.delete'),
      message: this.i18n.t('invoices.deleteConfirm'),
      confirmLabel: this.i18n.t('common.delete'),
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.api.deleteInvoice(invoice.id).subscribe({
      next: () => {
        this.toast.success(this.i18n.t('common.deleted'));
        this.load();
      },
      error: (error: unknown) => this.toast.error(messageOf(error, this.i18n.t('errors.generic'))),
    });
  }

  protected download(invoice: InvoiceSummary): void {
    this.api.downloadInvoicePdf(invoice.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${invoice.number ?? 'facture'}.pdf`;
        link.click();
        URL.revokeObjectURL(url);
        this.toast.success(this.i18n.t('invoices.downloadStarted'));
      },
      error: (error: unknown) => this.toast.error(messageOf(error, this.i18n.t('errors.generic'))),
    });
  }

  protected statusKey(status: InvoiceStatus): string {
    return invoiceStatusKey(status);
  }

  protected statusTone(status: InvoiceStatus): string {
    return invoiceStatusTone(status);
  }
}
