import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { DynamicDialogConfig } from 'primeng/dynamicdialog';
import { AdminSalaryDetail, roleLabel } from '../../models/salaries.model';
import { SalariesService } from '../../services/salaries.service';

interface KpiCard {
  label: string;
  value: number;
  iconPath: string;
  fullWidth?: boolean;
}

@Component({
  selector: 'app-salary-and-performance-details-dialog',
  imports: [CommonModule, FormsModule],
  templateUrl: './salary-and-performance-details-dialog.html',
  styleUrl: './salary-and-performance-details-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SalaryAndPerformanceDetailsDialog implements OnInit {
  private readonly config = inject(DynamicDialogConfig);
  private readonly salariesService = inject(SalariesService);
  private readonly destroyRef = inject(DestroyRef);

  readonly salaryId = Number(this.config.data?.salaryId);
  readonly detail = signal<AdminSalaryDetail | null>(null);
  readonly currency = 'EGP';
  readonly salaryTypeOptions = [
    { label: 'اساسي فقط', value: 'base_only' },
    { label: 'اساسي + عمولة', value: 'base_plus_commission' },
    { label: 'اساسي + حوافز', value: 'base_plus_incentives' },
  ];
  readonly incentiveTypeOptions = [
    { label: 'حوافز يوميه', value: 'daily' },
    { label: 'حوافز شهرية', value: 'monthly' },
  ];
  readonly salaryTypeOptionsWithCurrent = computed(() => {
    const salaryType = this.detail()?.salary_setting.salary_type;
    if (!salaryType || this.salaryTypeOptions.some((option) => option.value === salaryType)) {
      return this.salaryTypeOptions;
    }

    return [...this.salaryTypeOptions, { label: salaryType, value: salaryType }];
  });
  readonly incentiveTypeOptionsWithCurrent = computed(() => {
    const incentiveType = this.detail()?.salary_setting.incentive_type;
    if (
      !incentiveType ||
      this.incentiveTypeOptions.some((option) => option.value === incentiveType)
    ) {
      return this.incentiveTypeOptions;
    }

    return [...this.incentiveTypeOptions, { label: incentiveType, value: incentiveType }];
  });

  readonly employee = computed(() => {
    const detail = this.detail();
    return {
      name: detail?.employee.full_name ?? '',
      role: roleLabel(detail?.employee.role),
      dailyWorkHours: detail?.salary_setting.working_hours ?? '',
      monthlyWorkDays: detail?.salary_setting.working_days ?? '',
    };
  });
  readonly baseSalary = computed(() => this.detail()?.salary_setting.base_salary ?? '');
  readonly selectedSalaryType = computed(() => this.detail()?.salary_setting.salary_type ?? '');
  readonly incentivesEnabled = computed(
    () => this.detail()?.salary_setting.incentive_enabled ?? false,
  );
  readonly selectedIncentiveType = computed(
    () => this.detail()?.salary_setting.incentive_type ?? '',
  );
  readonly attendanceCommitmentBonus = computed(
    () =>
      this.detail()?.incentives.find((incentive) => incentive.code === 'admin_daily_attendance')
        ?.amount ?? '',
  );
  readonly dailyPointsBonus = computed(
    () =>
      this.detail()?.incentives.find((incentive) => incentive.code === 'admin_daily_top_points')
        ?.amount ?? '',
  );
  readonly kpis = computed<KpiCard[]>(() => {
    const performance = this.detail()?.performance;
    if (!performance) return [];

    return [
      {
        label: 'عدد الورديات',
        value: performance.number_of_shifts,
        iconPath: 'assets/icons/global/reset_calendar.svg',
      },
      {
        label: 'ساعات العمل',
        value: performance.working_hours,
        iconPath: 'assets/icons/global/grey_clock.svg',
      },
      {
        label: 'الأرباح الناتجة',
        value: performance.profits_generated,
        iconPath: 'assets/icons/global/rising_up.svg',
      },
      {
        label: 'عدد الأخطاء',
        value: performance.number_of_errors,
        iconPath: 'assets/icons/global/yellow_warning.svg',
      },
      {
        label: 'مرات العجز النقدي',
        value: performance.times_of_cash_shortages,
        iconPath: 'assets/icons/global/minus_cart.svg',
        fullWidth: true,
      },
    ];
  });

  ngOnInit(): void {
    this.loadDetail();
  }

  private loadDetail(): void {
    if (!Number.isFinite(this.salaryId) || this.salaryId <= 0) {
      console.error('Cannot load salary details without a valid salary ID');
      return;
    }

    this.salariesService
      .getSalaryDetail(this.salaryId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (detail) => this.detail.set(detail),
        error: (error) => console.error('Failed to load salary details', error),
      });
  }
}
