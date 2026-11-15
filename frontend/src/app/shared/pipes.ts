import { Pipe, PipeTransform, inject } from '@angular/core';

import { FormatService } from '../core/format.service';
import { I18nService } from '../core/i18n.service';

/** Traduction à la volée : {{ 'nav.dashboard' | t }}. */
@Pipe({ name: 't', standalone: true, pure: false })
export class TranslatePipe implements PipeTransform {
  private readonly i18n = inject(I18nService);

  transform(key: string, params?: Record<string, string | number>): string {
    return this.i18n.t(key, params);
  }
}

@Pipe({ name: 'money', standalone: true, pure: false })
export class MoneyPipe implements PipeTransform {
  private readonly format = inject(FormatService);

  transform(value: number | null | undefined): string {
    return this.format.money(value);
  }
}

@Pipe({ name: 'amount', standalone: true, pure: false })
export class AmountPipe implements PipeTransform {
  private readonly format = inject(FormatService);

  transform(value: number | null | undefined): string {
    return this.format.amount(value);
  }
}

@Pipe({ name: 'volume', standalone: true, pure: false })
export class VolumePipe implements PipeTransform {
  private readonly format = inject(FormatService);

  transform(value: number | null | undefined): string {
    return this.format.volume(value);
  }
}

@Pipe({ name: 'shortDate', standalone: true, pure: false })
export class ShortDatePipe implements PipeTransform {
  private readonly format = inject(FormatService);

  transform(value: string | null | undefined): string {
    return this.format.date(value);
  }
}

@Pipe({ name: 'longDate', standalone: true, pure: false })
export class LongDatePipe implements PipeTransform {
  private readonly format = inject(FormatService);

  transform(value: string | null | undefined): string {
    return this.format.longDate(value);
  }
}

@Pipe({ name: 'dateTime', standalone: true, pure: false })
export class DateTimePipe implements PipeTransform {
  private readonly format = inject(FormatService);

  transform(value: string | null | undefined): string {
    return this.format.dateTime(value);
  }
}
