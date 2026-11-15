import { Injectable, effect, inject, signal } from '@angular/core';

import { SessionService } from './session.service';
import { ThemeName } from './models';

export const ACCENTS: { name: string; value: string }[] = [
  { name: 'Lagon', value: '#0E7C86' },
  { name: 'Indigo', value: '#3B5BDB' },
  { name: 'Terre', value: '#A8562A' },
  { name: 'Forêt', value: '#2F7D4F' },
  { name: 'Prune', value: '#7A3E8F' },
  { name: 'Ocre', value: '#B8860B' },
];

const DARK_QUERY = '(prefers-color-scheme: dark)';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly session = inject(SessionService);
  private readonly media = window.matchMedia(DARK_QUERY);

  readonly theme = signal<ThemeName>(this.session.preferences().theme ?? 'light');
  readonly accent = signal<string>(this.session.preferences().accentColor ?? ACCENTS[0].value);
  readonly resolved = signal<'light' | 'dark'>('light');

  constructor() {
    this.apply();
    effect(() => {
      this.theme();
      this.accent();
      this.apply();
    });
    this.media.addEventListener('change', () => {
      if (this.theme() === 'system') {
        this.apply();
      }
    });
  }

  toggle(): void {
    const next = this.resolved() === 'dark' ? 'light' : 'dark';
    this.setTheme(next);
  }

  setTheme(theme: ThemeName): void {
    this.theme.set(theme);
    this.session.savePreferences({ theme });
    this.apply();
    this.session.syncPreferences();
  }

  setAccent(color: string): void {
    this.accent.set(color);
    this.session.savePreferences({ accentColor: color });
    this.apply();
    this.session.syncPreferences();
  }

  private apply(): void {
    const dark = this.theme() === 'dark' || (this.theme() === 'system' && this.media.matches);
    this.resolved.set(dark ? 'dark' : 'light');
    const root = document.documentElement;
    root.dataset['theme'] = dark ? 'dark' : 'light';
    root.style.setProperty('--accent', this.accent());
    root.style.setProperty('--accent-soft', this.accent() + '1f');
    root.style.setProperty('--accent-strong', this.shade(this.accent(), -18));
  }

  /** Assombrit ou éclaircit une couleur hexadécimale de N pour cent. */
  private shade(hex: string, percent: number): string {
    const value = hex.replace('#', '');
    const num = parseInt(value.length === 3 ? value.replace(/(.)/g, '$1$1') : value, 16);
    const clamp = (input: number) => Math.max(0, Math.min(255, input));
    const amount = Math.round((percent / 100) * 255);
    const r = clamp(((num >> 16) & 0xff) + amount);
    const g = clamp(((num >> 8) & 0xff) + amount);
    const b = clamp((num & 0xff) + amount);
    return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
  }
}
