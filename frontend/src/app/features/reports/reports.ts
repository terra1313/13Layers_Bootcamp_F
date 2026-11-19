import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { ApiService } from '../../core/api.service';
import { FormatService } from '../../core/format.service';
import { messageOf } from '../../core/http';
import { I18nService } from '../../core/i18n.service';
import {
  ConsumerMonthlyConsumption,
  GlobalConsumptionReport,
} from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon';
import { MoneyPipe, ShortDatePipe, TranslatePipe, VolumePipe } from '../../shared/pipes';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent, TranslatePipe, MoneyPipe, VolumePipe, ShortDatePipe],
  templateUrl: './reports.html',
})
export class ReportsPage {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly format = inject(FormatService);
  protected readonly i18n = inject(I18nService);

  protected readonly today = new Date();
  protected readonly tab = signal<'monthly' | 'global'>('monthly');
  protected readonly year = signal(this.today.getFullYear());
  protected readonly month = signal(this.today.getMonth() + 1);
  protected readonly from = signal(`${this.today.getFullYear()}-01-01`);
  protected readonly to = signal(this.format.isoDate());

  protected readonly loading = signal(true);
  protected readonly generating = signal(false);
  protected readonly error = signal('');
  protected readonly monthly = signal<ConsumerMonthlyConsumption[]>([]);
  protected readonly global = signal<GlobalConsumptionReport | null>(null);

  protected readonly years = computed(() => {
    const current = new Date().getFullYear();
    return Array.from({ length: 6 }, (_value, index) => current - index);
  });

  protected readonly months = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  protected readonly monthlyTotals = computed(() => {
    const rows = this.monthly();
    return {
      consumption: rows.reduce((sum, row) => sum + Number(row.consumption), 0),
      billed: rows.reduce((sum, row) => sum + Number(row.billedAmount), 0),
      paid: rows.reduce((sum, row) => sum + Number(row.paidAmount), 0),
      balance: rows.reduce((sum, row) => sum + Number(row.balance), 0),
    };
  });

  protected readonly maxConsumption = computed(() =>
    Math.max(1, ...this.monthly().map((row) => Number(row.consumption))),
  );

  constructor() {
    this.loadMonthly();
  }

  protected selectTab(tab: 'monthly' | 'global'): void {
    this.tab.set(tab);
    if (tab === 'monthly') {
      this.loadMonthly();
    } else {
      this.loadGlobal();
    }
  }

  protected loadMonthly(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.monthlyConsumption(this.year(), this.month()).subscribe({
      next: (rows) => {
        this.monthly.set(rows);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(messageOf(error, this.i18n.t('common.networkError')));
        this.loading.set(false);
      },
    });
  }

  protected loadGlobal(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.consumptionByClient(this.from(), this.to()).subscribe({
      next: (report) => {
        this.global.set(report);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(messageOf(error, this.i18n.t('common.networkError')));
        this.loading.set(false);
      },
    });
  }

  protected monthName(month: number): string {
    return new Intl.DateTimeFormat(this.i18n.locale(), { month: 'long' }).format(new Date(2024, month - 1, 1));
  }

  protected barWidth(value: number): string {
    return `${Math.max(2, (Number(value) / this.maxConsumption()) * 100)}%`;
  }

  /** Génère le rapport mensuel PDF côté serveur et le télécharge. */
  protected generateMonthlyPdf(): void {
    if (this.generating()) {
      return;
    }
    this.generating.set(true);
    const year = this.year();
    const month = this.month();
    this.api.downloadMonthlyReport(year, month).subscribe({
      next: (blob) => {
        this.generating.set(false);
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `rapport-mensuel-${year}-${String(month).padStart(2, '0')}.pdf`;
        link.click();
        URL.revokeObjectURL(url);
        this.toast.success(this.i18n.t('reports.pdfGenerated'));
      },
      error: (error: unknown) => {
        this.generating.set(false);
        this.toast.error(messageOf(error, this.i18n.t('errors.generic')));
      },
    });
  }

  protected exportMonthly(): void {
    const header = [
      this.i18n.t('reports.code'),
      this.i18n.t('reports.consumer'),
      this.i18n.t('reports.consumption'),
      this.i18n.t('reports.billed'),
      this.i18n.t('reports.collected'),
      this.i18n.t('reports.balance'),
    ];
    const rows = this.monthly().map((row) => [
      row.code,
      row.consumerName,
      row.consumption,
      row.billedAmount,
      row.paidAmount,
      row.balance,
    ]);
    this.downloadCsv(`consommation-${this.year()}-${String(this.month()).padStart(2, '0')}.csv`, [header, ...rows]);
  }

  protected exportGlobal(): void {
    const report = this.global();
    if (!report) {
      return;
    }
    const header = [
      this.i18n.t('reports.code'),
      this.i18n.t('reports.consumer'),
      this.i18n.t('reports.district'),
      this.i18n.t('reports.consumption'),
      this.i18n.t('reports.average'),
      this.i18n.t('reports.billed'),
      this.i18n.t('reports.collected'),
      this.i18n.t('reports.balance'),
      this.i18n.t('reports.invoiceCount'),
    ];
    const rows = report.consumers.map((row) => [
      row.code,
      row.consumerName,
      row.district ?? '',
      row.totalConsumption,
      row.averageMonthlyConsumption,
      row.totalBilled,
      row.totalPaid,
      row.totalBalance,
      row.invoiceCount,
    ]);
    this.downloadCsv(`rapport-clients-${this.from()}-${this.to()}.csv`, [header, ...rows]);
  }

  protected money(value: number | null | undefined): string {
    return this.format.money(value);
  }

  private downloadCsv(filename: string, rows: Array<Array<string | number>>): void {
    const content = rows
      .map((row) =>
        row
          .map((cell) => {
            const text = String(cell ?? '');
            return /[";\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
          })
          .join(';'),
      )
      .join('\r\n');
    const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    this.toast.success(this.i18n.t('common.saved'));
  }
}
