import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  PaymentMethodsApiListResponse,
  PaymentMethodsApiFilters,
  PaymentMethodUpdatePayload,
} from '../models/payment-methods-settings.model';
import { environment } from '../../../../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class PaymentMethodsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.baseAPIURL + '/admin/payment-methods';

  getPaymentMethods(filters: PaymentMethodsApiFilters = {}): Observable<PaymentMethodsApiListResponse> {
    let params = new HttpParams();

    if (filters.period) params = params.set('period', filters.period);
    if (filters.month) params = params.set('month', filters.month.toString());
    if (filters.year) params = params.set('year', filters.year.toString());
    if (filters.is_active !== undefined) {
      params = params.set('is_active', filters.is_active.toString());
    }
    if (filters.search?.trim()) params = params.set('search', filters.search.trim());

    return this.http.get<PaymentMethodsApiListResponse>(this.baseUrl, { params });
  }

  updatePaymentMethod(id: number, payload: PaymentMethodUpdatePayload): Observable<any> {
    return this.http.put(`${this.baseUrl}/${id}`, this.normalizeBooleanPayload(payload));
  }

  togglePaymentMethod(id: number): Observable<any> {
    return this.http.patch(`${this.baseUrl}/${id}/toggle`, {});
  }

  deletePaymentMethod(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/${id}`);
  }

  createPaymentMethod(payload: PaymentMethodUpdatePayload): Observable<any> {
    return this.http.post(this.baseUrl, this.normalizeBooleanPayload(payload));
  }

  private normalizeBooleanPayload(payload: PaymentMethodUpdatePayload): PaymentMethodUpdatePayload {
    return {
      ...payload,
      is_active: this.toBoolean(payload.is_active),
      has_fees: this.toBoolean(payload.has_fees),
    };
  }

  private toBoolean(value: unknown): boolean {
    return value === true || value === 1 || value === '1' || value === 'true';
  }
}
