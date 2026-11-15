import { Injectable, effect, inject, signal } from '@angular/core';

import { SessionService } from './session.service';
import { Language, MONTH_KEYS, TRANSLATIONS } from './translations';

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly session = inject(SessionService);

  readonly lang = signal<Language>(this.resolveInitialLanguage());

  constructor() {
    effect(() => {
      document.documentElement.lang = this.lang();
    });
  }

  set(lang: Language): void {
    this.lang.set(lang);
    this.session.savePreferences({ language: lang });
    this.session.syncPreferences();
  }

  toggle(): void {
    this.set(this.lang() === 'fr' ? 'en' : 'fr');
  }

  t(key: string, params?: Record<string, string | number>): string {
    const dictionary = TRANSLATIONS[this.lang()];
    let text = dictionary[key] ?? TRANSLATIONS.fr[key] ?? key;
    if (params) {
      for (const [name, value] of Object.entries(params)) {
        text = text.split(`{${name}}`).join(String(value));
      }
    }
    return text;
  }

  /** Nom du mois en toutes lettres, index 0 = janvier. */
  month(index: number): string {
    const key = MONTH_KEYS[((index % 12) + 12) % 12];
    return this.t(key);
  }

  monthShort(index: number): string {
    return this.month(index).slice(0, 4);
  }

  locale(): string {
    return this.lang() === 'fr' ? 'fr-FR' : 'en-US';
  }

  private resolveInitialLanguage(): Language {
    const stored = this.session.preferences().language;
    if (stored === 'fr' || stored === 'en') {
      return stored;
    }
    return navigator.language.toLowerCase().startsWith('en') ? 'en' : 'fr';
  }
}
