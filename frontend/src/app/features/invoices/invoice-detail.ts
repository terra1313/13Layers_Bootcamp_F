import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { ApiService } from '../../core/api.service';
import { FormatService } from '../../core/format.service';
import { messageOf } from '../../core/http';
import { I18nService } from '../../core/i18n.service';
import { invoiceStatusKey, invoiceStatusTone, paymentMethodKey } from '../../core/labels';
import { InvoiceDetail, PaymentMethod } from '../../core/models';
import { SessionService } from '../../core/session.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon';
import { AmountPipe, MoneyPipe, ShortDatePipe, TranslatePipe, VolumePipe } from '../../shared/pipes';

@Component({
  selector: 'app-invoice-detail',
  standalone: true,
  imports: [RouterLink, IconComponent, TranslatePipe, MoneyPipe, AmountPipe, VolumePipe, ShortDatePipe],
  templateUrl: './invoice-detail.html',
})
export class InvoiceDetailPage {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly format = inject(FormatService);
  protected readonly i18n = inject(I18nService);
  protected readonly session = inject(SessionService);

  protected readonly id = this.route.snapshot.paramMap.get('id') ?? '';
  protected readonly detail = signal<InvoiceDetail | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.getInvoice(this.id).subscribe({
      next: (detail) => {
        this.detail.set(detail);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(messageOf(error, this.i18n.t('common.networkError')));
        this.loading.set(false);
      },
    });
  }

  protected issue(): void {
    if (!window.confirm(this.i18n.t('invoices.issueConfirm'))) {
      return;
    }
    this.api.issueInvoice(this.id).subscribe({
      next: (detail) => {
        this.toast.success(this.i18n.t('invoices.issued', { number: detail.number ?? '' }));
        this.load();
      },
      error: (error: unknown) => this.toast.error(messageOf(error, this.i18n.t('errors.generic'))),
    });
  }

  protected cancel(): void {
    const reason = window.prompt(this.i18n.t('invoices.cancelReason'));
    if (reason === null) {
      return;
    }
    this.api.cancelInvoice(this.id, reason).subscribe({
      next: () => {
        this.toast.success(this.i18n.t('invoices.cancelled'));
        this.load();
      },
      error: (error: unknown) => this.toast.error(messageOf(error, this.i18n.t('errors.generic'))),
    });
  }

  protected remove(): void {
    if (!window.confirm(this.i18n.t('invoices.deleteConfirm'))) {
      return;
    }
    this.api.deleteInvoice(this.id).subscribe({
      next: () => {
        this.toast.success(this.i18n.t('common.deleted'));
        void this.router.navigate(['/invoices']);
      },
      error: (error: unknown) => this.toast.error(messageOf(error, this.i18n.t('errors.generic'))),
    });
  }

  protected print(): void {
    this.api.downloadInvoicePdf(this.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${this.detail()?.number ?? 'facture'}.pdf`;
        link.click();
        URL.revokeObjectURL(url);
        this.toast.success(this.i18n.t('invoices.downloadStarted'));
      },
      error: (error: unknown) => this.toast.error(messageOf(error, this.i18n.t('errors.generic'))),
    });
  }

  protected downloadReceipt(paymentId: string, receiptNumber: string): void {
    this.api.downloadReceipt(paymentId).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${receiptNumber}.pdf`;
        link.click();
        URL.revokeObjectURL(url);
      },
      error: (error: unknown) => this.toast.error(messageOf(error, this.i18n.t('errors.generic'))),
    });
  }

  protected statusKey(status: InvoiceDetail['status']): string {
    return invoiceStatusKey(status);
  }

  protected statusTone(status: InvoiceDetail['status']): string {
    return invoiceStatusTone(status);
  }

  protected paymentMethod(method: PaymentMethod): string {
    return paymentMethodKey(method);
  }

  protected money(value: number | null | undefined): string {
    return this.format.money(value);
  }
}
