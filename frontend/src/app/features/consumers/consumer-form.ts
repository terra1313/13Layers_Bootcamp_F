import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { ApiService } from '../../core/api.service';
import { FormatService } from '../../core/format.service';
import { messageOf } from '../../core/http';
import { I18nService } from '../../core/i18n.service';
import { ConsumerRequest, ConsumerStatus, MeterSummary } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon';
import { TranslatePipe } from '../../shared/pipes';

@Component({
  selector: 'app-consumer-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IconComponent, TranslatePipe],
  templateUrl: './consumer-form.html',
})
export class ConsumerFormPage {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly format = inject(FormatService);
  protected readonly i18n = inject(I18nService);

  protected readonly id = signal<string | null>(this.route.snapshot.paramMap.get('id'));
  protected readonly editing = computed(() => !!this.id());
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly meters = signal<MeterSummary[]>([]);

  protected readonly form = this.fb.nonNullable.group({
    code: [''],
    firstName: ['', [Validators.required]],
    lastName: ['', [Validators.required]],
    phone: [''],
    email: ['', [Validators.email]],
    address: [''],
    district: [''],
    connectionDate: [this.format.isoDate()],
    status: ['ACTIVE' as ConsumerStatus],
    notes: [''],
    meterId: [''],
    meterSerial: [''],
    meterInstallDate: [this.format.isoDate()],
  });

  private readonly allMeters = signal<MeterSummary[]>([]);

  protected readonly availableMeters = computed(() => {
    const current = this.id();
    return this.allMeters().filter((meter) => !meter.consumerId || meter.consumerId === current);
  });

  constructor() {
    this.api.listMeters().subscribe({
      next: (meters) => this.allMeters.set(meters),
      error: () => undefined,
    });

    const id = this.id();
    if (id) {
      this.loading.set(true);
      this.api.getConsumer(id).subscribe({
        next: (detail) => {
          const consumer = detail.consumer;
          this.form.patchValue({
            code: consumer.code,
            firstName: consumer.firstName,
            lastName: consumer.lastName,
            phone: consumer.phone ?? '',
            email: consumer.email ?? '',
            address: consumer.address ?? '',
            district: consumer.district ?? '',
            connectionDate: consumer.connectionDate ?? this.format.isoDate(),
            status: consumer.status,
            notes: detail.notes ?? '',
            meterId: consumer.meterId ?? '',
          });
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.error.set(messageOf(error, this.i18n.t('common.networkError')));
          this.loading.set(false);
        },
      });
    }
  }

  protected save(): void {
    if (this.saving()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set(this.i18n.t('errors.validation'));
      return;
    }

    const value = this.form.getRawValue();
    const request: ConsumerRequest = {
      code: value.code.trim() || undefined,
      firstName: value.firstName.trim(),
      lastName: value.lastName.trim(),
      phone: value.phone.trim() || undefined,
      email: value.email.trim() || undefined,
      address: value.address.trim() || undefined,
      district: value.district.trim() || undefined,
      connectionDate: value.connectionDate || undefined,
      status: value.status,
      notes: value.notes.trim() || undefined,
      meterId: value.meterSerial.trim() ? undefined : value.meterId || undefined,
    };

    this.saving.set(true);
    this.error.set('');

    const action = this.id()
      ? this.api.updateConsumer(this.id()!, request)
      : this.api.createConsumer(request);

    action.subscribe({
      next: (detail) => {
        const consumerId = detail.consumer.id;
        const serial = value.meterSerial.trim();
        if (serial) {
          this.api
            .createMeter({
              serialNumber: serial,
              installationDate: value.meterInstallDate || this.format.isoDate(),
              status: 'ACTIVE',
              consumerId,
            })
            .subscribe({
              next: () => this.finish(consumerId, this.editing() ? 'consumers.updated' : 'consumers.created'),
              error: (error: unknown) => {
                this.saving.set(false);
                this.toast.error(messageOf(error, this.i18n.t('errors.generic')));
                void this.router.navigate(['/consumers', consumerId]);
              },
            });
        } else {
          this.finish(consumerId, this.editing() ? 'consumers.updated' : 'consumers.created');
        }
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(messageOf(error, this.i18n.t('errors.generic')));
      },
    });
  }

  private finish(consumerId: string, messageKey: string): void {
    this.saving.set(false);
    this.toast.success(this.i18n.t(messageKey));
    void this.router.navigate(['/consumers', consumerId]);
  }

  protected hasError(field: string): boolean {
    const control = this.form.get(field);
    return !!control && control.invalid && (control.touched || control.dirty);
  }
}
