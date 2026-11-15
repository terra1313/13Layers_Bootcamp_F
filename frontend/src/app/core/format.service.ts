import { Injectable, inject } from '@angular/core';

import { I18nService } from './i18n.service';

@Injectable({ providedIn: 'root' })
export class FormatService {
  private readonly i18n = inject(I18nService);

  amount(value: number | null | undefined): string {
    const number = Number(value ?? 0);
    return new Intl.NumberFormat(this.i18n.locale(), {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(Number.isFinite(number) ? number : 0);
  }

  money(value: number | null | undefined): string {
    return `${this.amount(value)} ${this.i18n.t('unit.fcfa')}`;
  }

  quantity(value: number | null | undefined): string {
    const number = Number(value ?? 0);
    return new Intl.NumberFormat(this.i18n.locale(), {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(Number.isFinite(number) ? number : 0);
  }

  volume(value: number | null | undefined): string {
    return `${this.quantity(value)} ${this.i18n.t('unit.m3')}`;
  }

  percent(value: number | null | undefined): string {
    const number = Number(value ?? 0);
    return `${new Intl.NumberFormat(this.i18n.locale(), { maximumFractionDigits: 1 }).format(
      Number.isFinite(number) ? number : 0,
    )} %`;
  }

  date(value: string | null | undefined): string {
    if (!value) {
      return this.i18n.t('common.nothing');
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return value;
    }
    return new Intl.DateTimeFormat(this.i18n.locale(), {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(parsed);
  }

  longDate(value: string | null | undefined): string {
    if (!value) {
      return this.i18n.t('common.nothing');
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return value;
    }
    return new Intl.DateTimeFormat(this.i18n.locale(), {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(parsed);
  }

  dateTime(value: string | null | undefined): string {
    if (!value) {
      return this.i18n.t('common.nothing');
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return value;
    }
    return new Intl.DateTimeFormat(this.i18n.locale(), {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(parsed);
  }

  /** ISO date (AAAA-MM-JJ) pour les champs de formulaire. */
  isoDate(date: Date = new Date()): string {
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
  }

  addDays(isoDate: string, days: number): string {
    const date = new Date(`${isoDate}T00:00:00`);
    date.setDate(date.getDate() + days);
    return this.isoDate(date);
  }
}
