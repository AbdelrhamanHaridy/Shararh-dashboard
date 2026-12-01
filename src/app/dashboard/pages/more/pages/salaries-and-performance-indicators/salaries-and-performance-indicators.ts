import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MenuItem } from 'primeng/api';
import { DialogService } from 'primeng/dynamicdialog';
import { PaginatorModule } from 'primeng/paginator';
import { Subject, catchError, debounceTime, distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { SharedKpiCard } from '../../../../shared/components/shared-kpi-card/shared-kpi-card';
import { SalaryAndPerformanceDetailsDialog } from './components/salary-and-performance-details-dialog/salary-and-performance-details-dialog';
import { SalaryDisbursementDialog } from './components/salary-disbursement-dialog/salary-disbursement-dialog';
import {
  SalaryListEmployee,
  SalaryStats,
  SalaryStatus,
  SalaryEmployeeRow,
} from './models/salaries-and-performance.model';
import { SalariesAndPerformanceService } from './services/salaries-and-performance.service';

const EMPTY_STATS: SalaryStats = {
  baseSalaries: 0,
  incentives: 0,
  bonuses: 0,
  deductions: 0,
  netSalaries: 0,
};

const STATUS_STYLES: Record<SalaryStatus, { label: string; color: string; bgColor: string }> = {
  not_calculated: { label: 'غير محسوب', color: '#64748B', bgColor: '#F1F5F9' },
  ready: { label: 'جاهز', color: '#B34E0A', bgColor: '#F1B31C1A' },
  paid: { label: 'تم الصرف', color: '#10A922', bgColor: '#DCFCE7' },
};

const CALCULATION_ROUTE = '/more/salaries-and-performance-indicators/salary-calculation';

@Component({
  selector: 'app-salaries-and-performance-indicators',
  imports: [PageHeaderComponent, SharedKpiCard, PaginatorModule, DecimalPipe],
  providers: [DialogService],
  templateUrl: './salaries-and-performance-indicators.html',
  styleUrl: './salaries-and-performance-indicators.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SalariesAndPerformanceIndicators implements OnInit {
  private readonly dialogService = inject(DialogService);
  private readonly salariesService = inject(SalariesAndPerformanceService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  home: MenuItem = { label: 'لوحة التحكم', routerLink: '/home' };
  breadcrumbItems: MenuItem[] = [
    { label: 'المزيد' },
    { label: 'الرواتب ومؤشرات الاداء', routerLink: '/salaries-and-performance-indicators' },
  ];

  readonly today = new Date();
  readonly perPage = 15;

  // Month filter (page header). Clearing it falls back to the current month.
  selectedMonth = signal<Date>(new Date());
  searchDraft = signal('');
  currentPage = signal(1);

  stats = signal<SalaryStats>(EMPTY_STATS);
  employees = signal<SalaryEmployeeRow[]>([]);
  totalEmployees = signal(0);
  isLoading = signal(true);
  loadError = signal(false);

  monthLabel = computed(
    () =>
      'شهر ' + this.selectedMonth().toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' }),
  );

  private searchTerm = '';
  private readonly request$ = new Subject<void>();
  private readonly search$ = new Subject<string>();

  ngOnInit(): void {
    this.request$
      .pipe(
        // switchMap drops the previous request when the month / page / search changes quickly
        switchMap(() => {
          this.isLoading.set(true);
          this.loadError.set(false);
          const month = this.selectedMonth();

          return this.salariesService
            .getSalaries({
              month: month.getMonth() + 1,
              year: month.getFullYear(),
              page: this.currentPage(),
              per_page: this.perPage,
              search: this.searchTerm || undefined,
            })
            .pipe(
              catchError((err) => {
                console.error('Failed to load salaries', err);
                return of(null);
              }),
            );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        this.isLoading.set(false);
        if (!result) {
          this.employees.set([]);
          this.loadError.set(true);
          return;
        }
        const data = 'data' in result ? result.data : result;
        const apiStats = data.stats;
        this.stats.set({
          baseSalaries: apiStats.total_base_salaries ?? apiStats.total_base_salary ?? 0,
          incentives: apiStats.total_incentives ?? apiStats.incentives_total ?? 0,
          bonuses: apiStats.total_bonuses ?? apiStats.bonuses_total ?? 0,
          deductions: apiStats.total_deductions ?? apiStats.deductions_total ?? 0,
          netSalaries:
            apiStats.net_salaries ?? apiStats.total_net_salaries ?? apiStats.total_net_pay ?? 0,
        });
        this.employees.set(data.employees.map((employee) => this.mapEmployee(employee)));
        this.totalEmployees.set(data.pagination.total);
        this.currentPage.set(data.pagination.current_page);
      });

    this.search$
      .pipe(
        debounceTime(400),
        map((term) => term.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((term) => {
        this.searchTerm = term;
        this.currentPage.set(1);
        this.request$.next();
      });

    this.request$.next();
  }

  reload(): void {
    this.request$.next();
  }

  onMonthChange(date: Date | null): void {
    this.selectedMonth.set(date ?? new Date());
    this.currentPage.set(1);
    this.request$.next();
  }

  onSearchChange(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.searchDraft.set(event.target.value);
      this.search$.next(event.target.value);
    }
  }

  onPageChange(event: { page?: number | null }): void {
    if (typeof event.page === 'number' && event.page + 1 !== this.currentPage()) {
      this.currentPage.set(event.page + 1);
      this.request$.next();
    }
  }

  statusStyle(status: SalaryStatus) {
    return STATUS_STYLES[status];
  }

  private mapEmployee(employee: SalaryListEmployee): SalaryEmployeeRow {
    const employeeDetails = employee.employee ?? employee.user;
    const salary = employee.salary;
    const salaryId = salary?.id ?? employee.salary_id ?? employee.id;
    const userId = salary?.user_id ?? employee.user_id ?? employeeDetails?.id ?? employee.id;

    return {
      id: salaryId,
      userId,
      name:
        employee.full_name ??
        employee.name ??
        ([employee.first_name, employee.last_name].filter(Boolean).join(' ') ||
          employeeDetails?.full_name ||
          employeeDetails?.name ||
          ''),
      roleLabel:
        employee.role_label ??
        employee.role ??
        employee.roles?.join(', ') ??
        employeeDetails?.role_label ??
        employeeDetails?.role ??
        '',
      points: employee.points ?? employeeDetails?.points ?? 0,
      avatarUrl: employee.avatar_url ?? employee.avatar ?? employeeDetails?.avatar,
      status: salary?.status ?? employee.status ?? 'not_calculated',
      baseSalary: salary?.base_salary ?? employee.base_salary ?? 0,
      incentives: salary?.incentives_total ?? employee.incentives_total ?? 0,
      bonuses: salary?.bonuses_total ?? employee.bonuses_total ?? 0,
      deductions: salary?.deductions_total ?? employee.deductions_total ?? 0,
      finalSalary: salary?.final_salary ?? employee.final_salary ?? 0,
    };
  }

  // ---------- Row actions ----------
  openSalaryAndPerformanceDetailsDialog(row: SalaryEmployeeRow): void {
    const ref = this.dialogService.open(SalaryAndPerformanceDetailsDialog, {
      header: 'تفاصيل الراتب ومؤشرات الاداء',
      width: '575px',
      modal: true,
      closable: true,
      breakpoints: { '960px': '90vw', '640px': '96vw' },
      data: {
        salaryId: row.id,
        userId: row.userId,
        employeeName: row.name,
        role: row.roleLabel,
        points: row.points,
      },
    });

    ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((result) => {
      if (result?.success) this.reload();
    });
  }

  // "حساب الراتب": opens the calculation page (bonuses, deductions, debt, approve)
  openSalaryCalculation(row: SalaryEmployeeRow): void {
    this.router.navigate([CALCULATION_ROUTE, row.id]);
  }

  openSalaryDisbursementDialog(row: SalaryEmployeeRow): void {
    const month = this.selectedMonth();

    const ref = this.dialogService.open(SalaryDisbursementDialog, {
      header: 'صرف الراتب',
      width: '640px',
      modal: true,
      closable: true,
      breakpoints: { '960px': '90vw', '640px': '96vw' },
      data: {
        salaryId: row.id,
        employeeName: row.name,
        finalSalary: row.finalSalary,
        month: month.getMonth() + 1,
      },
    });

    ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((result) => {
      if (result?.success) {
        this.reload();
      }
    });
  }
}
