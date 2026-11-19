import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { ApiService } from '../../core/api.service';
import { ConfirmService } from '../../core/confirm.service';
import { FormatService } from '../../core/format.service';
import { messageOf } from '../../core/http';
import { I18nService } from '../../core/i18n.service';
import { consumerStatusKey, consumerStatusTone } from '../../core/labels';
import { ConsumerStatus, ConsumerSummary, PageResponse } from '../../core/models';
import { SessionService } from '../../core/session.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon';
import { TranslatePipe } from '../../shared/pipes';

@Component({
  selector: 'app-consumers-list',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent, TranslatePipe],
  templateUrl: './consumers-list.html',
})
export class ConsumersListPage {
  private readonly api = inject(ApiService);
  private readonly format = inject(FormatService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  protected readonly i18n = inject(I18nService);
  protected readonly session = inject(SessionService);

  protected readonly search = signal('');
  protected readonly status = signal<ConsumerStatus | ''>('');
  protected readonly page = signal(0);
  protected readonly size = 20;
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly result = signal<PageResponse<ConsumerSummary> | null>(null);

  protected readonly pages = computed(() => {
    const total = this.result()?.totalPages ?? 0;
    if (total <= 1) {
      return [];
    }
    const current = this.result()?.page ?? 0;
    const start = Math.max(0, Math.min(current - 2, total - 5));
    return Array.from({ length: Math.min(5, total) }, (_value, index) => start + index);
  });

  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api
      .listConsumers({
        page: this.page(),
        size: this.size,
        search: this.search().trim(),
        status: this.status(),
      })
      .subscribe({
        next: (result) => {
          this.result.set(result);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.error.set(messageOf(error, this.i18n.t('common.networkError')));
          this.loading.set(false);
        },
      });
  }

  protected onSearch(value: string): void {
    this.search.set(value);
    this.page.set(0);
    if (this.timer) {
      clearTimeout(this.timer);
    }
    this.timer = setTimeout(() => this.load(), 300);
  }

  protected onStatus(value: string): void {
    this.status.set(value as ConsumerStatus | '');
    this.page.set(0);
    this.load();
  }

  protected goTo(page: number): void {
    if (page < 0 || page >= (this.result()?.totalPages ?? 1)) {
      return;
    }
    this.page.set(page);
    this.load();
  }

  protected async toggleBlock(consumer: ConsumerSummary): Promise<void> {
    const blocked = consumer.status === 'BLOCKED';
    const confirmed = await this.confirm.confirm({
      title: this.i18n.t(blocked ? 'consumers.unblock' : 'consumers.block'),
      message: this.i18n.t(blocked ? 'consumers.unblockConfirm' : 'consumers.blockConfirm'),
      confirmLabel: this.i18n.t(blocked ? 'consumers.unblock' : 'consumers.block'),
      tone: blocked ? 'primary' : 'danger',
    });
    if (!confirmed) {
      return;
    }
    const action = blocked ? this.api.unblockConsumer(consumer.id) : this.api.blockConsumer(consumer.id);
    action.subscribe({
      next: () => {
        this.toast.success(
          this.i18n.t(consumer.status === 'BLOCKED' ? 'consumers.activated' : 'consumers.blocked'),
        );
        this.load();
      },
      error: (error: unknown) => this.toast.error(messageOf(error, this.i18n.t('errors.generic'))),
    });
  }

  protected async remove(consumer: ConsumerSummary): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: this.i18n.t('common.delete'),
      message: this.i18n.t('consumers.deleteConfirm'),
      confirmLabel: this.i18n.t('common.delete'),
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.api.deleteConsumer(consumer.id).subscribe({
      next: () => {
        this.toast.success(this.i18n.t('common.deleted'));
        this.load();
      },
      error: (error: unknown) => this.toast.error(messageOf(error, this.i18n.t('errors.generic'))),
    });
  }

  protected statusKey(status: ConsumerStatus): string {
    return consumerStatusKey(status);
  }

  protected statusTone(status: ConsumerStatus): string {
    return consumerStatusTone(status);
  }

  protected money(value: number | null | undefined): string {
    return this.format.money(value);
  }
}
