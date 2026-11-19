import { Component, ElementRef, HostListener, effect, inject, signal, viewChild } from '@angular/core';

import { ConfirmService } from '../core/confirm.service';
import { I18nService } from '../core/i18n.service';
import { TranslatePipe } from './pipes';

/**
 * Boîte de dialogue unique de l'application pour les confirmations et les saisies courtes.
 * Elle est montée à la racine afin de s'afficher au-dessus de toutes les pages.
 */
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    @if (state(); as dialog) {
      <div class="modal-backdrop" (click)="cancel()">
        <div
          class="modal modal-sm"
          role="alertdialog"
          aria-modal="true"
          [attr.aria-label]="dialog.title"
          (click)="$event.stopPropagation()"
        >
          <div class="modal-head">
            <h2>{{ dialog.title }}</h2>
          </div>
          <div class="modal-body">
            @if (dialog.message) {
              <p class="confirm-message">{{ dialog.message }}</p>
            }
            @if (dialog.input; as input) {
              <div class="field">
                <label class="label" for="confirm-input">
                  {{ input.label }}
                  @if (input.required) {
                    <span class="req">*</span>
                  }
                </label>
                <input
                  #promptInput
                  id="confirm-input"
                  class="input"
                  [type]="input.type ?? 'text'"
                  [placeholder]="input.placeholder ?? ''"
                  [value]="value()"
                  (input)="value.set($any($event.target).value)"
                  (keydown.enter)="submit()"
                />
                @if (error()) {
                  <span class="error-text">{{ error() }}</span>
                }
              </div>
            }
          </div>
          <div class="modal-foot">
            <button type="button" class="btn" (click)="cancel()">
              {{ dialog.cancelLabel ?? ('common.cancel' | t) }}
            </button>
            <button
              #confirmButton
              type="button"
              class="btn"
              [class.btn-danger]="dialog.tone === 'danger'"
              [class.btn-primary]="dialog.tone !== 'danger'"
              (click)="submit()"
            >
              {{ dialog.confirmLabel ?? ('common.confirm' | t) }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmDialogComponent {
  private readonly confirm = inject(ConfirmService);
  private readonly i18n = inject(I18nService);
  private readonly inputRef = viewChild<ElementRef<HTMLInputElement>>('promptInput');
  private readonly confirmButtonRef = viewChild<ElementRef<HTMLButtonElement>>('confirmButton');

  protected readonly state = this.confirm.state;
  protected readonly value = signal('');
  protected readonly error = signal('');

  constructor() {
    effect(() => {
      const state = this.confirm.state();
      this.value.set(state?.input?.value ?? '');
      this.error.set('');
      if (state?.input) {
        setTimeout(() => this.inputRef()?.nativeElement.focus(), 0);
      } else if (state) {
        setTimeout(() => this.confirmButtonRef()?.nativeElement.focus(), 0);
      }
    });
  }

  @HostListener('document:keydown.escape')
  protected cancel(): void {
    this.confirm.cancel();
  }

  protected submit(): void {
    const state = this.state();
    if (!state) {
      return;
    }
    if (state.kind === 'confirm' || !state.input) {
      this.confirm.accept();
      return;
    }

    const raw = this.value();
    const candidate = state.input.type === 'password' ? raw : raw.trim();
    if (state.input.required && !candidate) {
      this.error.set(this.i18n.t('common.required'));
      return;
    }
    if (state.input.minLength && candidate.length < state.input.minLength) {
      this.error.set(this.i18n.t('common.minLength', { count: state.input.minLength }));
      return;
    }
    this.confirm.accept(candidate);
  }
}
