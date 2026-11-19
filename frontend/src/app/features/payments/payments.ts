import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { ApiService } from '../../core/api.service';
import { ConfirmService } from '../../core/confirm.service';
import { FormatService } from '../../core/format.service';
import { messageOf } from '../../core/http';
import { I18nService } from '../../core/i18n.service';
import { paymentMethodKey } from '../../core/labels';
import {
  InvoiceStatus,
  InvoiceSummary,
  PaymentMethod,
  PaymentRequest,
  PaymentSummary,
} from '../../core/models';
import { SessionService } from '../../core/session.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon';
import { MoneyPipe, ShortDatePipe, TranslatePipe } from '../../shared/pipes';

@Component({
  selector: 'app-payments',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IconComponent, TranslatePipe, MoneyPipe, ShortDatePipe],
  templateUrl: './payments.html',
})
export class PaymentsPage {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly format = inject(FormatService);
  private readonly confirm = inject(ConfirmService);
  protected readonly i18n = inject(I18nService);
  protected readonly session = inject(SessionService);

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly payments = signal<PaymentSummary[]>([]);
  protected readonly invoices = signal<InvoiceSummary[]>([]);
  private readonly queryInvoice = this.route.snapshot.queryParamMap.get('invoice') ?? '';
  private pendingOpened = false;

  protected readonly filterInvoice = signal('');
  protected readonly from = signal('');
  protected readonly to = signal('');

  protected readonly showForm = signal(false);
  protected readonly saving = signal(false);
  protected readonly formError = signal('');

  protected readonly methods: PaymentMethod[] = ['CASH', 'MOBILE_MONEY', 'BANK_TRANSFER', 'CHECK', 'OTHER'];

  protected readonly form = this.fb.nonNullable.group({
    invoiceId: ['', [Validators.required]],
    amount: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
    paymentDate: [this.format.isoDate(), [Validators.required]],
    method: ['CASH' as PaymentMethod],
    reference: [''],
    notes: [''],
  });

  protected readonly formValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  protected readonly selectedInvoice = computed(() => {
    const id = this.formValue().invoiceId;
    return this.invoices().find((invoice) => invoice.id === id) ?? null;
  });

  protected readonly filtered = computed(() => {
    const invoiceId = this.filterInvoice();
    if (!invoiceId) {
      return this.payments();
    }
    return this.payments().filter((payment) => payment.invoiceId === invoiceId);
  });

  protected readonly dayTotal = computed(() => {
    const today = this.format.isoDate();
    return this.filtered()
      .filter((payment) => payment.paymentDate === today)
      .reduce((sum, payment) => sum + Number(payment.amount), 0);
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      payments: this.api.listPayments({ from: this.from(), to: this.to() }),
      pending: this.api.listInvoices({ size: 200, status: 'PENDING_PAYMENT' }),
      overdue: this.api.listInvoices({ size: 200, status: 'OVERDUE' }),
    }).subscribe({
      next: ({ payments, pending, overdue }) => {
        this.payments.set(payments);
        this.invoices.set([...overdue.content, ...pending.content]);
        this.loading.set(false);
        if (this.queryInvoice && !this.pendingOpened) {
          this.pendingOpened = true;
          this.openCreate(this.queryInvoice);
        }
      },
      error: (error: unknown) => {
        this.error.set(messageOf(error, this.i18n.t('common.networkError')));
        this.loading.set(false);
      },
    });
  }

  protected applyFilters(): void {
    this.loading.set(true);
    this.api.listPayments({ from: this.from(), to: this.to() }).subscribe({
      next: (payments) => {
        this.payments.set(payments);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(messageOf(error, this.i18n.t('common.networkError')));
        this.loading.set(false);
      },
    });
  }

  protected openCreate(invoiceId = ''): void {
    const invoice = this.invoices().find((item) => item.id === invoiceId) ?? this.invoices()[0] ?? null;
    this.formError.set('');
    this.form.reset({
      invoiceId: invoice?.id ?? '',
      amount: invoice ? Number(invoice.balance) : null,
      paymentDate: this.format.isoDate(),
      method: 'CASH',
      reference: '',
      notes: '',
    });
    this.showForm.set(true);
  }

  protected closeForm(): void {
    this.showForm.set(false);
  }

  protected onInvoiceChange(invoiceId: string): void {
    const invoice = this.invoices().find((item) => item.id === invoiceId);
    this.form.patchValue({
      invoiceId,
      amount: invoice ? Number(invoice.balance) : null,
    });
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
    const invoice = this.invoices().find((item) => item.id === value.invoiceId);
    if (invoice && Number(value.amount ?? 0) > Number(invoice.balance)) {
      this.formError.set(this.i18n.t('payments.maxAmount'));
      return;
    }
    if (!invoice) {
      this.formError.set(this.i18n.t('payments.selectInvoice'));
      return;
    }

    const request: PaymentRequest = {
      invoiceId: value.invoiceId,
      amount: Number(value.amount ?? 0),
      paymentDate: value.paymentDate || undefined,
      method: value.method,
      reference: value.reference.trim() || undefined,
      notes: value.notes.trim() || undefined,
    };

    this.saving.set(true);
    this.api.createPayment(request).subscribe({
      next: (payment) => {
        this.saving.set(false);
        this.showForm.set(false);
        this.toast.success(this.i18n.t('payments.created', { receipt: payment.receiptNumber }));
        this.load();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.formError.set(messageOf(error, this.i18n.t('errors.generic')));
      },
    });
  }

  protected async remove(payment: PaymentSummary): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: this.i18n.t('common.delete'),
      message: this.i18n.t('payments.deleteConfirm'),
      confirmLabel: this.i18n.t('common.delete'),
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.api.deletePayment(payment.id).subscribe({
      next: () => {
        this.toast.success(this.i18n.t('common.deleted'));
        this.load();
      },
      error: (error: unknown) => this.toast.error(messageOf(error, this.i18n.t('errors.generic'))),
    });
  }

  protected download(payment: PaymentSummary): void {
    this.api.downloadReceipt(payment.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${payment.receiptNumber}.pdf`;
        link.click();
        URL.revokeObjectURL(url);
      },
      error: (error: unknown) => this.toast.error(messageOf(error, this.i18n.t('errors.generic'))),
    });
  }

  protected methodKey(method: PaymentMethod): string {
    return paymentMethodKey(method);
  }

  protected balanceOf(invoiceId: string): number {
    return Number(this.invoices().find((invoice) => invoice.id === invoiceId)?.balance ?? 0);
  }

  protected statusKey(status: InvoiceStatus): string {
    return status === 'OVERDUE' ? 'invoices.statusOverdue' : 'invoices.statusPending';
  }
}
