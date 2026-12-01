import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../../../../environments/environment';
import {
  CreateSalaryItemPayload,
  EmployeeSalarySettingsPayload,
  EmployeeSalarySettingsResponse,
  PaySalaryPayload,
  SalaryActionResponse,
  SalaryDetailResponse,
  SalaryIncentivePayload,
  SalaryIncentiveResponse,
  SalaryIncentivesResponse,
  SalaryListResponse,
  SalariesQueryParams,
} from '../models/salaries-and-performance.model';

@Injectable({
  providedIn: 'root',
})
export class SalariesAndPerformanceService {
  private readonly http = inject(HttpClient);
  private readonly salariesUrl = `${environment.baseAPIURL}/admin/salaries`;
  private readonly salarySettingsUrl = `${environment.baseAPIURL}/admin/salary-settings`;
  private readonly salaryIncentivesUrl = `${environment.baseAPIURL}/admin/salary-incentives`;

  getSalaries(filters: SalariesQueryParams = {}): Observable<SalaryListResponse> {
    let params = new HttpParams();

    if (filters.month !== undefined) params = params.set('month', filters.month.toString());
    if (filters.year !== undefined) params = params.set('year', filters.year.toString());
    if (filters.search?.trim()) params = params.set('search', filters.search.trim());
    if (filters.role) params = params.set('role', filters.role);
    if (filters.page !== undefined) params = params.set('page', filters.page.toString());
    if (filters.per_page !== undefined) {
      params = params.set('per_page', filters.per_page.toString());
    }

    return this.http.get<SalaryListResponse>(this.salariesUrl, { params });
  }

  getSalaryDetails(salaryId: number): Observable<SalaryDetailResponse> {
    return this.http.get<SalaryDetailResponse>(`${this.salariesUrl}/${salaryId}`);
  }

  addSalaryItem(
    salaryId: number,
    payload: CreateSalaryItemPayload,
  ): Observable<SalaryActionResponse> {
    return this.http.post<SalaryActionResponse>(`${this.salariesUrl}/${salaryId}/items`, payload);
  }

  deleteSalaryItem(salaryId: number, itemId: number): Observable<SalaryActionResponse> {
    return this.http.delete<SalaryActionResponse>(
      `${this.salariesUrl}/${salaryId}/items/${itemId}`,
    );
  }

  calculateSalary(salaryId: number): Observable<SalaryDetailResponse> {
    return this.http.post<SalaryDetailResponse>(
      `${this.salariesUrl}/${salaryId}/calculate`,
      {},
    );
  }

  paySalary(salaryId: number, payload: PaySalaryPayload): Observable<SalaryActionResponse> {
    return this.http.post<SalaryActionResponse>(
      `${this.salariesUrl}/${salaryId}/pay`,
      payload,
    );
  }

  getEmployeeSalarySettings(userId: number): Observable<EmployeeSalarySettingsResponse> {
    return this.http.get<EmployeeSalarySettingsResponse>(`${this.salarySettingsUrl}/${userId}`);
  }

  updateEmployeeSalarySettings(
    userId: number,
    payload: EmployeeSalarySettingsPayload,
  ): Observable<EmployeeSalarySettingsResponse> {
    return this.http.put<EmployeeSalarySettingsResponse>(
      `${this.salarySettingsUrl}/${userId}`,
      payload,
    );
  }

  getSalaryIncentives(): Observable<SalaryIncentivesResponse> {
    return this.http.get<SalaryIncentivesResponse>(this.salaryIncentivesUrl);
  }

  createSalaryIncentive(payload: SalaryIncentivePayload): Observable<SalaryIncentiveResponse> {
    return this.http.post<SalaryIncentiveResponse>(this.salaryIncentivesUrl, payload);
  }

  updateSalaryIncentive(
    incentiveId: number,
    payload: SalaryIncentivePayload,
  ): Observable<SalaryIncentiveResponse> {
    return this.http.put<SalaryIncentiveResponse>(
      `${this.salaryIncentivesUrl}/${incentiveId}`,
      payload,
    );
  }

  deleteSalaryIncentive(incentiveId: number): Observable<SalaryActionResponse> {
    return this.http.delete<SalaryActionResponse>(`${this.salaryIncentivesUrl}/${incentiveId}`);
  }

  toggleSalaryIncentive(incentiveId: number): Observable<SalaryIncentiveResponse> {
    return this.http.post<SalaryIncentiveResponse>(
      `${this.salaryIncentivesUrl}/${incentiveId}/toggle`,
      {},
    );
  }
}
