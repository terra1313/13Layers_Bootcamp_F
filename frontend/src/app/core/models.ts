export type Role = 'SUPER_ADMIN' | 'TENANT_ADMIN' | 'ACCOUNTANT' | 'AGENT' | 'VIEWER';

export type ConsumerStatus = 'ACTIVE' | 'BLOCKED' | 'INACTIVE';

export type MeterStatus = 'ACTIVE' | 'MAINTENANCE' | 'REPLACED' | 'INACTIVE';

export type InvoiceStatus = 'DRAFT' | 'PENDING_PAYMENT' | 'PAID' | 'OVERDUE' | 'CANCELLED';

export type InvoiceLineType = 'CONSUMPTION' | 'FIXED_FEE' | 'MAINTENANCE' | 'PENALTY' | 'DISCOUNT' | 'TAX';

export type PaymentMethod = 'CASH' | 'MOBILE_MONEY' | 'BANK_TRANSFER' | 'CHECK' | 'OTHER';

export type PenaltyBase = 'BALANCE' | 'TOTAL';

export type ThemeName = 'light' | 'dark' | 'system';

export interface TenantSummary {
  id: string;
  code: string;
  name: string;
  legalName?: string;
  address?: string;
  phone?: string;
  email?: string;
  logoUrl?: string;
  currency: string;
  locale: string;
  language: string;
  accentColor?: string;
}

export interface UserSummary {
  id: string;
  username: string;
  fullName: string;
  email?: string;
  phone?: string;
  role: Role;
  active?: boolean;
  tenantId?: string;
  tenantCode?: string;
  tenantName?: string;
  lastLoginAt?: string;
  preferences?: string;
}

export interface LoginResponse {
  token: string;
  tokenType: string;
  expiresIn: number;
  user: UserSummary;
  tenant?: TenantSummary;
}

/** Formulaire d'inscription : crée une organisation et son compte administrateur. */
export interface RegisterRequest {
  organizationName: string;
  tenantCode: string;
  fullName: string;
  username: string;
  email?: string;
  phone?: string;
  password: string;
}

export interface Preferences {
  theme?: ThemeName;
  accentColor?: string;
  language?: 'fr' | 'en';
  density?: 'comfortable' | 'compact';
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface ConsumerSummary {
  id: string;
  code: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phone?: string;
  email?: string;
  address?: string;
  district?: string;
  connectionDate?: string;
  status: ConsumerStatus;
  meterId?: string;
  meterSerialNumber?: string;
  lastIndex?: number;
  lastConsumption?: number;
  outstandingBalance: number;
  invoiceCount: number;
  createdAt: string;
}

export interface ConsumerDetail {
  consumer: ConsumerSummary;
  notes?: string;
  tenantId: string;
}

export interface ConsumerRequest {
  code?: string;
  firstName: string;
  lastName: string;
  phone?: string;
  email?: string;
  address?: string;
  district?: string;
  connectionDate?: string;
  meterId?: string;
  status?: ConsumerStatus;
  notes?: string;
}

export interface MeterSummary {
  id: string;
  serialNumber: string;
  type?: string;
  diameterMm?: number;
  installationDate?: string;
  lastMaintenanceDate?: string;
  nextMaintenanceDate?: string;
  status: MeterStatus;
  consumerId?: string;
  consumerName?: string;
  lastIndex?: number;
  createdAt: string;
}

export interface MeterRequest {
  serialNumber: string;
  type?: string;
  diameterMm?: number;
  installationDate?: string;
  lastMaintenanceDate?: string;
  nextMaintenanceDate?: string;
  status?: MeterStatus;
  consumerId?: string;
}

export interface ReadingSummary {
  id: string;
  meterId: string;
  meterSerialNumber?: string;
  consumerId?: string;
  consumerName?: string;
  previousIndex: number;
  currentIndex: number;
  consumption: number;
  periodStart?: string;
  periodEnd?: string;
  readingDate: string;
  notes?: string;
  createdAt: string;
}

export interface ReadingRequest {
  meterId: string;
  consumerId?: string;
  previousIndex?: number;
  currentIndex: number;
  periodStart?: string;
  periodEnd?: string;
  readingDate?: string;
  notes?: string;
}

export interface InvoiceLine {
  id: string;
  type: InvoiceLineType;
  designation: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  sortOrder: number;
}

export interface InvoiceSummary {
  id: string;
  number?: string;
  consumerId: string;
  consumerName: string;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  consumption: number;
  totalAmount: number;
  amountPaid: number;
  balance: number;
  penaltyPeriods: number;
  penaltyAmount: number;
  daysOverdue: number;
}

export interface InvoiceDetail {
  id: string;
  number?: string;
  status: InvoiceStatus;
  consumerId: string;
  consumerCode?: string;
  consumerName: string;
  consumerPhone?: string;
  consumerAddress?: string;
  consumerDistrict?: string;
  meterId?: string;
  meterSerialNumber?: string;
  readingId?: string;
  periodStart?: string;
  periodEnd?: string;
  previousIndex?: number;
  currentIndex?: number;
  consumption: number;
  unitPrice: number;
  consumptionAmount: number;
  fixedFee: number;
  maintenanceFee: number;
  discount: number;
  taxRate: number;
  taxAmount: number;
  penaltyRate: number;
  penaltyPeriods: number;
  penaltyAmount: number;
  subtotal: number;
  totalAmount: number;
  amountPaid: number;
  balance: number;
  issueDate: string;
  dueDate: string;
  daysOverdue: number;
  notes?: string;
  lines: InvoiceLine[];
  payments: PaymentSummary[];
  createdAt: string;
}

export interface InvoiceRequest {
  consumerId: string;
  readingId?: string | null;
  issueDate?: string;
  dueDate?: string;
  consumption?: number | null;
  previousIndex?: number | null;
  currentIndex?: number | null;
  unitPrice?: number | null;
  fixedFee?: number | null;
  maintenanceFee?: number | null;
  discount?: number | null;
  taxRate?: number | null;
  notes?: string | null;
}

export interface PaymentSummary {
  id: string;
  invoiceId: string;
  invoiceNumber?: string;
  consumerName?: string;
  receiptNumber: string;
  amount: number;
  paymentDate: string;
  method: PaymentMethod;
  reference?: string;
  notes?: string;
  createdAt: string;
}

export interface PaymentRequest {
  invoiceId: string;
  amount: number;
  paymentDate?: string;
  method: PaymentMethod;
  reference?: string;
  notes?: string;
}

export interface MonthlyPoint {
  month: string;
  invoiceCount: number;
  billedAmount: number;
  collectedAmount: number;
  consumption: number;
}

export interface StatusSlice {
  status: InvoiceStatus;
  count: number;
  amount: number;
}

export interface TopConsumer {
  consumerId: string;
  code: string;
  name: string;
  consumption: number;
  billedAmount: number;
  balance: number;
}

export interface DashboardSummary {
  totalConsumers: number;
  activeConsumers: number;
  blockedConsumers: number;
  totalMeters: number;
  totalInvoices: number;
  invoicesToPay: number;
  overdueInvoices: number;
  paidInvoices: number;
  billedAmount: number;
  collectedAmount: number;
  outstandingAmount: number;
  penaltyAmount: number;
  totalConsumption: number;
  consumptionCurrentMonth: number;
  consumptionPreviousMonth: number;
  consumptionVariation: number;
  collectionRate: number;
  monthlyTrend: MonthlyPoint[];
  statusBreakdown: StatusSlice[];
  topConsumers: TopConsumer[];
}

export interface ConsumerMonthlyConsumption {
  consumerId: string;
  code: string;
  consumerName: string;
  year: number;
  month: number;
  consumption: number;
  billedAmount: number;
  paidAmount: number;
  balance: number;
  periodStart?: string;
  periodEnd?: string;
}

export interface ConsumerConsumptionReport {
  consumerId: string;
  code: string;
  consumerName: string;
  district?: string;
  meterSerialNumber?: string;
  totalConsumption: number;
  totalBilled: number;
  totalPaid: number;
  totalBalance: number;
  averageMonthlyConsumption: number;
  invoiceCount: number;
  readingsCount: number;
}

export interface GlobalConsumptionReport {
  from: string;
  to: string;
  consumerCount: number;
  invoiceCount: number;
  totalConsumption: number;
  totalBilled: number;
  totalCollected: number;
  totalOutstanding: number;
  averageConsumptionPerConsumer: number;
  consumers: ConsumerConsumptionReport[];
}

export interface Settings {
  tenantId: string;
  unitPrice: number;
  fixedFee: number;
  meterMaintenanceFee: number;
  minimumBillableConsumption: number;
  discountAmount: number;
  taxRate: number;
  taxLabel?: string;
  penaltyRate: number;
  penaltyPeriodDays: number;
  penaltyBase: PenaltyBase;
  penaltyMaxPeriods?: number | null;
  paymentDelayDays: number;
  invoicePrefix: string;
  receiptPrefix: string;
  logoUrl?: string;
  accentColor?: string;
  invoiceFooter?: string;
  invoiceNote?: string;
  waterUnitLabel: string;
  language: string;
  currency: string;
}

export interface SettingsRequest {
  unitPrice: number;
  fixedFee: number;
  meterMaintenanceFee: number;
  minimumBillableConsumption: number;
  discountAmount: number;
  taxRate: number;
  taxLabel?: string;
  penaltyRate: number;
  penaltyPeriodDays: number;
  penaltyBase: PenaltyBase;
  penaltyMaxPeriods?: number | null;
  paymentDelayDays: number;
  invoicePrefix: string;
  receiptPrefix: string;
  logoUrl?: string;
  accentColor?: string;
  invoiceFooter?: string;
  invoiceNote?: string;
  waterUnitLabel: string;
  language: string;
}

export interface UserRequest {
  username: string;
  fullName: string;
  email?: string;
  phone?: string;
  password?: string;
  role: Role;
  active: boolean;
}

export interface TenantDetail extends TenantSummary {
  active: boolean;
  userCount: number;
  consumerCount: number;
  invoiceCount: number;
}

export interface ApiError {
  timestamp?: string;
  status: number;
  error?: string;
  message: string;
  path?: string;
}
