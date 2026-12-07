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
import { SalariesService } from './services/salaries.service';
import { SalaryEmployeeRow, SalaryStats, SalaryStatus } from './models/salaries.model';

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
  private readonly salariesService = inject(SalariesService);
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
      'شهر ' +
      this.selectedMonth().toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' }),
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
        this.stats.set(result.stats);
        this.employees.set(result.employees);
        this.totalEmployees.set(result.pagination.total);
        this.currentPage.set(result.pagination.current_page);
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

  // ---------- Row actions ----------
  openSalaryAndPerformanceDetailsDialog(row: SalaryEmployeeRow): void {
    this.dialogService.open(SalaryAndPerformanceDetailsDialog, {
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