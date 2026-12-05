import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../../../../environments/environment';
import {
  AddSalaryItemPayload,
  AdminSalaryDetail,
  PaySalaryPayload,
  SalariesFilters,
  SalariesListResult,
  SalaryEmployeeRow,
  SalaryPagination,
  SalaryStats,
  SalaryStatus,
  roleLabel,
} from '../models/salaries.model';

@Injectable({
  providedIn: 'root',
})
export class SalariesService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.baseAPIURL}/admin`;

  // 1. Salaries sheet + top stats
  getSalaries(filters: SalariesFilters): Observable<SalariesListResult> {
    let params = new HttpParams()
      .set('month', filters.month.toString())
      .set('year', filters.year.toString())
      .set('page', filters.page.toString())
      .set('per_page', filters.per_page.toString());

    if (filters.search) params = params.set('search', filters.search);
    if (filters.role) params = params.set('role', filters.role);

    return this.http
      .get<{ data: any }>(`${this.apiUrl}/salaries`, { params })
      .pipe(map((res) => this.mapList(res.data)));
  }

  // 2. Salary details (calculation page)
  getSalaryDetail(salaryId: number): Observable<AdminSalaryDetail> {
    return this.http
      .get<AdminSalaryDetail | { data: AdminSalaryDetail }>(`${this.apiUrl}/salaries/${salaryId}`)
      .pipe(map((response) => this.unwrapSalaryDetail(response)));
  }

  // 3. Add / remove a bonus or a deduction
  addItem(salaryId: number, payload: AddSalaryItemPayload): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/salaries/${salaryId}/items`, payload);
  }

  deleteItem(salaryId: number, itemId: number): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}/salaries/${salaryId}/items/${itemId}`);
  }

  // 4. "احتساب الراتب واعتماده": status becomes `ready`, returns the same shape as the details
  calculate(salaryId: number): Observable<AdminSalaryDetail> {
    return this.http
      .post<AdminSalaryDetail | { data: AdminSalaryDetail }>(
        `${this.apiUrl}/salaries/${salaryId}/calculate`,
        {},
      )
      .pipe(map((response) => this.unwrapSalaryDetail(response)));
  }

  // 5. "صرف الراتب"
  pay(salaryId: number, payload: PaySalaryPayload): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/salaries/${salaryId}/pay`, payload);
  }

  // ------------------------------------------------------------------
  // The guide does not list the exact keys of `data.stats` and `data.employees`.
  // Every guess lives in the two mappers below (first matching key wins), so once you
  // see a real response you only need to adjust the key lists here.
  // ------------------------------------------------------------------
  private mapList(data: any): SalariesListResult {
    const pagination: SalaryPagination = {
      current_page: data?.pagination?.current_page ?? 1,
      last_page: data?.pagination?.last_page ?? 1,
      per_page: data?.pagination?.per_page ?? 15,
      total: data?.pagination?.total ?? 0,
    };

    return {
      stats: this.mapStats(data?.stats),
      employees: (data?.employees ?? []).map((raw: any) => this.mapEmployee(raw)),
      pagination,
    };
  }

  private mapStats(raw: any): SalaryStats {
    return {
      baseSalaries: this.num(
        this.pick(raw, ['total_base_salaries', 'base_salaries_total', 'total_base_salary', 'base_salary_total', 'base_salaries']),
      ),
      incentives: this.num(this.pick(raw, ['total_incentives', 'incentives_total', 'incentives'])),
      bonuses: this.num(this.pick(raw, ['total_bonuses', 'bonuses_total', 'bonuses'])),
      deductions: this.num(this.pick(raw, ['total_deductions', 'deductions_total', 'deductions'])),
      netSalaries: this.num(
        this.pick(raw, ['total_net_salaries', 'net_salaries_total', 'total_final_salaries', 'final_salaries_total', 'total_net_salary', 'net_total', 'net_salaries']),
      ),
    };
  }

  private mapEmployee(raw: any): SalaryEmployeeRow {
    const salary = raw?.salary ?? raw;
    const employee = raw?.employee ?? raw;
    const status = String(this.pick(salary, ['status']) ?? this.pick(raw, ['status']) ?? 'not_calculated');

    return {
      id: this.num(this.pick(raw, ['salary_id']) ?? raw?.salary?.id ?? raw?.id),
      userId: this.num(this.pick(raw, ['user_id', 'employee_id']) ?? raw?.employee?.id ?? raw?.id),
      name: String(this.pick(employee, ['full_name', 'name']) ?? ''),
      roleLabel: String(this.pick(employee, ['role_label']) ?? roleLabel(this.pick(employee, ['role']) as string)),
      avatarUrl: (this.pick(employee, ['avatar', 'avatar_url']) as string | undefined) ?? null,
      points: this.num(this.pick(employee, ['points']) ?? this.pick(raw, ['points'])),
      status: (['not_calculated', 'ready', 'paid'].includes(status) ? status : 'not_calculated') as SalaryStatus,
      baseSalary: this.num(this.pick(salary, ['base_salary'])),
      incentives: this.num(this.pick(salary, ['incentives_total', 'incentives'])),
      bonuses: this.num(this.pick(salary, ['bonuses_total', 'bonuses'])),
      deductions: this.num(this.pick(salary, ['total_deductions', 'deductions_total', 'deductions'])),
      finalSalary: this.num(this.pick(salary, ['final_salary', 'net_salary'])),
    };
  }

  private pick(obj: Record<string, any> | null | undefined, keys: string[]): unknown {
    if (!obj) return undefined;
    for (const key of keys) {
      if (obj[key] !== undefined && obj[key] !== null) return obj[key];
    }
    return undefined;
  }

  private num(value: unknown): number {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }

  private unwrapSalaryDetail(
    response: AdminSalaryDetail | { data: AdminSalaryDetail },
  ): AdminSalaryDetail {
    return 'data' in response ? response.data : response;
  }
}