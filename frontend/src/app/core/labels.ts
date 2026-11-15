import { ConsumerStatus, InvoiceStatus, MeterStatus, PaymentMethod, Role } from './models';

/** Clés de traduction des libellés métier, pour éviter les chaînes en dur dans les écrans. */
export function consumerStatusKey(status: ConsumerStatus): string {
  switch (status) {
    case 'BLOCKED':
      return 'consumers.statusBlocked';
    case 'INACTIVE':
      return 'consumers.statusInactive';
    default:
      return 'consumers.statusActive';
  }
}

export function meterStatusKey(status: MeterStatus): string {
  switch (status) {
    case 'MAINTENANCE':
      return 'meters.statusMaintenance';
    case 'REPLACED':
      return 'meters.statusReplaced';
    case 'INACTIVE':
      return 'meters.statusInactive';
    default:
      return 'meters.statusActive';
  }
}

export function invoiceStatusKey(status: InvoiceStatus): string {
  switch (status) {
    case 'PENDING_PAYMENT':
      return 'invoices.statusPending';
    case 'PAID':
      return 'invoices.statusPaid';
    case 'OVERDUE':
      return 'invoices.statusOverdue';
    case 'CANCELLED':
      return 'invoices.statusCancelled';
    default:
      return 'invoices.statusDraft';
  }
}

export function paymentMethodKey(method: PaymentMethod): string {
  switch (method) {
    case 'MOBILE_MONEY':
      return 'payments.methodMobile';
    case 'BANK_TRANSFER':
      return 'payments.methodTransfer';
    case 'CHECK':
      return 'payments.methodCheck';
    case 'OTHER':
      return 'payments.methodOther';
    default:
      return 'payments.methodCash';
  }
}

export function roleKey(role: Role): string {
  switch (role) {
    case 'SUPER_ADMIN':
      return 'users.roleSuperAdmin';
    case 'TENANT_ADMIN':
      return 'users.roleTenantAdmin';
    case 'ACCOUNTANT':
      return 'users.roleAccountant';
    case 'AGENT':
      return 'users.roleAgent';
    default:
      return 'users.roleViewer';
  }
}

/** Classe CSS d'un badge de statut de facture. */
export function invoiceStatusTone(status: InvoiceStatus): string {
  switch (status) {
    case 'PAID':
      return 'ok';
    case 'OVERDUE':
      return 'danger';
    case 'PENDING_PAYMENT':
      return 'warn';
    case 'CANCELLED':
      return 'muted';
    default:
      return 'info';
  }
}

export function consumerStatusTone(status: ConsumerStatus): string {
  return status === 'ACTIVE' ? 'ok' : status === 'BLOCKED' ? 'danger' : 'muted';
}

export function meterStatusTone(status: MeterStatus): string {
  return status === 'ACTIVE' ? 'ok' : status === 'MAINTENANCE' ? 'warn' : 'muted';
}
