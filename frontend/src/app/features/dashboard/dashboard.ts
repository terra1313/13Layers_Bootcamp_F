import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { ApiService } from '../../core/api.service';
import { FormatService } from '../../core/format.service';
import { messageOf } from '../../core/http';
import { I18nService } from '../../core/i18n.service';
import { invoiceStatusKey } from '../../core/labels';
import { DashboardSummary, InvoiceSummary } from '../../core/models';
import { SessionService } from '../../core/session.service';
import { DonutChartComponent, DonutSlice, TrendChartComponent } from '../../shared/charts';
import { IconComponent } from '../../shared/icon';
import { MoneyPipe, ShortDatePipe, TranslatePipe } from '../../shared/pipes';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    IconComponent,
    TranslatePipe,
    MoneyPipe,
    ShortDatePipe,
    TrendChartComponent,
    DonutChartComponent,
  ],
  templateUrl: './dashboard.html',
})
export class DashboardPage {
  private readonly api = inject(ApiService);
  private readonly format = inject(FormatService);
  protected readonly i18n = inject(I18nService);
  protected readonly session = inject(SessionService);

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly summary = signal<DashboardSummary | null>(null);
  protected readonly overdue = signal<InvoiceSummary[]>([]);

  protected readonly labels = computed(() =>
    (this.summary()?.monthlyTrend ?? []).map((point) => {
      const [year, month] = point.month.split('-');
      const index = Number(month) - 1;
      return `${this.i18n.month(index).slice(0, 3)} ${year.slice(2)}`;
    }),
  );

  protected readonly series = computed(() => {
    const trend = this.summary()?.monthlyTrend ?? [];
    return [
      {
        name: this.i18n.t('dashboard.billed'),
        kind: 'bar' as const,
        values: trend.map((point) => Number(point.billedAmount ?? 0)),
      },
      {
        name: this.i18n.t('dashboard.collected'),
        kind: 'line' as const,
        values: trend.map((point) => Number(point.collectedAmount ?? 0)),
      },
    ];
  });

  protected readonly donut = computed<DonutSlice[]>(() => {
    const tones: Record<string, string> = {
      PAID: 'ok',
      OVERDUE: 'danger',
      PENDING_PAYMENT: 'warn',
      DRAFT: 'info',
      CANCELLED: 'muted',
    };
    return (this.summary()?.statusBreakdown ?? []).map((slice) => ({
      label: this.i18n.t(invoiceStatusKey(slice.status)),
      value: slice.count,
      tone: tones[slice.status] ?? 'muted',
    }));
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      summary: this.api.dashboard(),
      overdue: this.api.listInvoices({ status: 'OVERDUE', size: 6, page: 0 }),
    }).subscribe({
      next: ({ summary, overdue }) => {
        this.summary.set(summary);
        this.overdue.set(overdue.content);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(messageOf(error, this.i18n.t('common.networkError')));
      },
    });
  }

  protected money(value: number | null | undefined): string {
    return this.format.money(value);
  }

  protected volume(value: number | null | undefined): string {
    return this.format.volume(value);
  }

  protected percent(value: number | null | undefined): string {
    return this.format.percent(value);
  }
}
