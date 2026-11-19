import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { ToastService } from './core/toast.service';
import { ConfirmDialogComponent } from './shared/confirm-dialog';
import { IconComponent } from './shared/icon';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, IconComponent, ConfirmDialogComponent],
  template: `
    <router-outlet />
    <app-confirm-dialog />

    <div class="toasts" aria-live="polite">
      @for (toast of toasts.toasts(); track toast.id) {
        <div class="toast" [class.success]="toast.kind === 'success'" [class.error]="toast.kind === 'error'">
          <app-icon
            [name]="toast.kind === 'success' ? 'check' : toast.kind === 'error' ? 'alert' : 'info'"
            [size]="17"
          />
          <span>{{ toast.text }}</span>
          <button type="button" (click)="toasts.dismiss(toast.id)" aria-label="Fermer">×</button>
        </div>
      }
    </div>
  `,
})
export class App {
  protected readonly toasts = inject(ToastService);
}
