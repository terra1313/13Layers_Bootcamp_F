import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  ConsumerDetail,
  ConsumerRequest,
  ConsumerSummary,
  DashboardSummary,
  GlobalConsumptionReport,
  InvoiceDetail,
  InvoiceRequest,
  InvoiceStatus,
  InvoiceSummary,
  LoginResponse,
  MeterRequest,
  MeterSummary,
  PaymentRequest,
  PaymentSummary,
  ReadingRequest,
  ReadingSummary,
  RegisterRequest,
  Settings,
  SettingsRequest,
  TenantDetail,
  TenantSummary,
  UserRequest,
  UserSummary,
  ConsumerMonthlyConsumption,
  ConsumerStatus,
  PageResponse,
} from './models';

const API = '/api';

function toParams(values: Record<string, string | number | boolean | null | undefined>): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== null && value !== undefined && value !== '') {
      params = params.set(key, String(value));
    }
  }
  return params;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  // ------------------------------------------------------------- authentification
  login(tenantCode: string, username: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${API}/auth/login`, { tenantCode, username, password });
  }

  register(request: RegisterRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${API}/auth/register`, request);
  }

  checkTenantCode(code: string): Observable<{ code: string; name: string }> {
    return this.http.get<{ code: string; name: string }>(`${API}/auth/tenant-code`, {
      params: toParams({ code }),
    });
  }

  me(): Observable<UserSummary> {
    return this.http.get<UserSummary>(`${API}/auth/me`);
  }

  updatePreferences(preferences: Record<string, unknown>): Observable<UserSummary> {
    return this.http.put<UserSummary>(`${API}/auth/preferences`, preferences);
  }

  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.http.post<void>(`${API}/auth/password`, { currentPassword, newPassword });
  }

  // ------------------------------------------------------------- consommateurs
  listConsumers(query: {
    page?: number;
    size?: number;
    search?: string;
    status?: ConsumerStatus | '';
  }): Observable<PageResponse<ConsumerSummary>> {
    return this.http.get<PageResponse<ConsumerSummary>>(`${API}/consumers`, {
      params: toParams(query as Record<string, string | number>),
    });
  }

  getConsumer(id: string): Observable<ConsumerDetail> {
    return this.http.get<ConsumerDetail>(`${API}/consumers/${id}`);
  }

  createConsumer(request: ConsumerRequest): Observable<ConsumerDetail> {
    return this.http.post<ConsumerDetail>(`${API}/consumers`, request);
  }

  updateConsumer(id: string, request: ConsumerRequest): Observable<ConsumerDetail> {
    return this.http.put<ConsumerDetail>(`${API}/consumers/${id}`, request);
  }

  blockConsumer(id: string): Observable<ConsumerDetail> {
    return this.http.post<ConsumerDetail>(`${API}/consumers/${id}/block`, {});
  }

  unblockConsumer(id: string): Observable<ConsumerDetail> {
    return this.http.post<ConsumerDetail>(`${API}/consumers/${id}/unblock`, {});
  }

  deleteConsumer(id: string): Observable<void> {
    return this.http.delete<void>(`${API}/consumers/${id}`);
  }

  // ------------------------------------------------------------- compteurs
  listMeters(): Observable<MeterSummary[]> {
    return this.http.get<MeterSummary[]>(`${API}/meters`);
  }

  getMeter(id: string): Observable<MeterSummary> {
    return this.http.get<MeterSummary>(`${API}/meters/${id}`);
  }

  createMeter(request: MeterRequest): Observable<MeterSummary> {
    return this.http.post<MeterSummary>(`${API}/meters`, request);
  }

  updateMeter(id: string, request: MeterRequest): Observable<MeterSummary> {
    return this.http.put<MeterSummary>(`${API}/meters/${id}`, request);
  }

  registerMaintenance(id: string, date: string, note?: string): Observable<MeterSummary> {
    return this.http.post<MeterSummary>(`${API}/meters/${id}/maintenance`, { date, note });
  }

  deleteMeter(id: string): Observable<void> {
    return this.http.delete<void>(`${API}/meters/${id}`);
  }

  // ------------------------------------------------------------- relevés
  listReadings(query: { meterId?: string; consumerId?: string } = {}): Observable<ReadingSummary[]> {
    return this.http.get<ReadingSummary[]>(`${API}/readings`, { params: toParams(query) });
  }

  getReading(id: string): Observable<ReadingSummary> {
    return this.http.get<ReadingSummary>(`${API}/readings/${id}`);
  }

  createReading(request: ReadingRequest): Observable<ReadingSummary> {
    return this.http.post<ReadingSummary>(`${API}/readings`, request);
  }

  updateReading(id: string, request: ReadingRequest): Observable<ReadingSummary> {
    return this.http.put<ReadingSummary>(`${API}/readings/${id}`, request);
  }

  deleteReading(id: string): Observable<void> {
    return this.http.delete<void>(`${API}/readings/${id}`);
  }

  // ------------------------------------------------------------- factures
  listInvoices(query: {
    page?: number;
    size?: number;
    status?: InvoiceStatus | '';
    consumerId?: string;
    from?: string;
    to?: string;
  }): Observable<PageResponse<InvoiceSummary>> {
    return this.http.get<PageResponse<InvoiceSummary>>(`${API}/invoices`, {
      params: toParams(query as Record<string, string | number>),
    });
  }

  getInvoice(id: string): Observable<InvoiceDetail> {
    return this.http.get<InvoiceDetail>(`${API}/invoices/${id}`);
  }

  createInvoice(request: InvoiceRequest): Observable<InvoiceDetail> {
    return this.http.post<InvoiceDetail>(`${API}/invoices`, request);
  }

  updateInvoice(id: string, request: InvoiceRequest): Observable<InvoiceDetail> {
    return this.http.put<InvoiceDetail>(`${API}/invoices/${id}`, request);
  }

  issueInvoice(id: string): Observable<InvoiceDetail> {
    return this.http.post<InvoiceDetail>(`${API}/invoices/${id}/issue`, {});
  }

  cancelInvoice(id: string, reason: string): Observable<InvoiceDetail> {
    return this.http.post<InvoiceDetail>(`${API}/invoices/${id}/cancel`, { reason });
  }

  deleteInvoice(id: string): Observable<void> {
    return this.http.delete<void>(`${API}/invoices/${id}`);
  }

  downloadInvoicePdf(id: string): Observable<Blob> {
    return this.http.get(`${API}/invoices/${id}/pdf`, { responseType: 'blob' });
  }

  // ------------------------------------------------------------- encaissements
  listPayments(query: { invoiceId?: string; from?: string; to?: string } = {}): Observable<PaymentSummary[]> {
    return this.http.get<PaymentSummary[]>(`${API}/payments`, { params: toParams(query) });
  }

  getPayment(id: string): Observable<PaymentSummary> {
    return this.http.get<PaymentSummary>(`${API}/payments/${id}`);
  }

  createPayment(request: PaymentRequest): Observable<PaymentSummary> {
    return this.http.post<PaymentSummary>(`${API}/payments`, request);
  }

  deletePayment(id: string): Observable<void> {
    return this.http.delete<void>(`${API}/payments/${id}`);
  }

  downloadReceipt(id: string): Observable<Blob> {
    return this.http.get(`${API}/payments/${id}/receipt`, { responseType: 'blob' });
  }

  // ------------------------------------------------------------- rapports
  dashboard(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(`${API}/reports/dashboard`);
  }

  monthlyConsumption(year: number, month: number): Observable<ConsumerMonthlyConsumption[]> {
    return this.http.get<ConsumerMonthlyConsumption[]>(`${API}/reports/monthly-consumption`, {
      params: toParams({ year, month }),
    });
  }

  downloadMonthlyReport(year: number, month: number): Observable<Blob> {
    return this.http.get(`${API}/reports/monthly-consumption/pdf`, {
      params: toParams({ year, month }),
      responseType: 'blob',
    });
  }

  consumptionByClient(from: string, to: string): Observable<GlobalConsumptionReport> {
    return this.http.get<GlobalConsumptionReport>(`${API}/reports/consumption-by-client`, {
      params: toParams({ from, to }),
    });
  }

  // ------------------------------------------------------------- paramètres
  getSettings(): Observable<Settings> {
    return this.http.get<Settings>(`${API}/settings`);
  }

  updateSettings(request: SettingsRequest): Observable<Settings> {
    return this.http.put<Settings>(`${API}/settings`, request);
  }

  // ------------------------------------------------------------- utilisateurs
  listUsers(): Observable<UserSummary[]> {
    return this.http.get<UserSummary[]>(`${API}/users`);
  }

  getUser(id: string): Observable<UserSummary> {
    return this.http.get<UserSummary>(`${API}/users/${id}`);
  }

  createUser(request: UserRequest): Observable<UserSummary> {
    return this.http.post<UserSummary>(`${API}/users`, request);
  }

  updateUser(id: string, request: UserRequest): Observable<UserSummary> {
    return this.http.put<UserSummary>(`${API}/users/${id}`, request);
  }

  resetPassword(id: string, newPassword: string): Observable<UserSummary> {
    return this.http.post<UserSummary>(`${API}/users/${id}/reset-password`, { newPassword });
  }

  deleteUser(id: string): Observable<void> {
    return this.http.delete<void>(`${API}/users/${id}`);
  }

  // ------------------------------------------------------------- organisations
  listTenants(): Observable<TenantDetail[]> {
    return this.http.get<TenantDetail[]>(`${API}/tenants`);
  }

  createTenant(request: Partial<TenantSummary> & { active?: boolean }): Observable<TenantDetail> {
    return this.http.post<TenantDetail>(`${API}/tenants`, request);
  }

  updateTenant(id: string, request: Partial<TenantSummary> & { active?: boolean }): Observable<TenantDetail> {
    return this.http.put<TenantDetail>(`${API}/tenants/${id}`, request);
  }

  activateTenant(id: string): Observable<TenantDetail> {
    return this.http.post<TenantDetail>(`${API}/tenants/${id}/activate`, {});
  }

  deactivateTenant(id: string): Observable<TenantDetail> {
    return this.http.post<TenantDetail>(`${API}/tenants/${id}/deactivate`, {});
  }
}
