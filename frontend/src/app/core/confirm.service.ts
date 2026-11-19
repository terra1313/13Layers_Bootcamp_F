import { Injectable, signal } from '@angular/core';

/** Champ de saisie facultatif affiché dans une boîte de confirmation. */
export interface ConfirmInput {
  label: string;
  type?: 'text' | 'password';
  placeholder?: string;
  required?: boolean;
  minLength?: number;
  value?: string;
}

/** Description d'une demande de validation. */
export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger';
  input?: ConfirmInput;
}

export interface ConfirmState extends ConfirmOptions {
  kind: 'confirm' | 'prompt';
}

/**
 * Boîtes de dialogue de validation, sans dépendance externe.
 *
 * <p>Remplace les {@code window.confirm} et {@code window.prompt} du navigateur par une
 * modale cohérente avec le design de l'application, accessible au clavier et traduite.</p>
 */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly current = signal<ConfirmState | null>(null);
  private resolver: ((value: string | boolean | null) => void) | null = null;

  readonly state = this.current.asReadonly();

  /** Demande une confirmation : la promesse vaut true si l'utilisateur accepte. */
  confirm(options: ConfirmOptions): Promise<boolean> {
    return this.open({ ...options, kind: 'confirm' }, false) as Promise<boolean>;
  }

  /** Demande une valeur : la promesse vaut null si l'utilisateur annule. */
  prompt(options: ConfirmOptions & { input: ConfirmInput }): Promise<string | null> {
    return this.open({ ...options, kind: 'prompt' }, null) as Promise<string | null>;
  }

  accept(value?: string): void {
    const state = this.current();
    if (!state) {
      return;
    }
    this.current.set(null);
    const resolver = this.resolver;
    this.resolver = null;
    resolver?.(state.kind === 'confirm' ? true : (value ?? null));
  }

  cancel(): void {
    const state = this.current();
    if (!state) {
      return;
    }
    this.current.set(null);
    const resolver = this.resolver;
    this.resolver = null;
    resolver?.(state.kind === 'confirm' ? false : null);
  }

  private open(state: ConfirmState, fallback: boolean | null): Promise<string | boolean | null> {
    // Une demande précédente encore ouverte est annulée pour éviter une promesse orpheline.
    this.settle(fallback);
    this.current.set(state);
    return new Promise((resolve) => {
      this.resolver = (value) => resolve(value);
    });
  }

  private settle(value: boolean | null): void {
    const resolver = this.resolver;
    this.resolver = null;
    resolver?.(value);
  }
}
