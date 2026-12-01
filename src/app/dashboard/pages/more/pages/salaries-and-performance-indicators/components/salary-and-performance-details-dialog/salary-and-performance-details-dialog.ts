import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { forkJoin } from 'rxjs';
import { ToastService } from '../../../../../../shared/services/toast.service';
import {
  EmployeeSalarySettings,
  SalaryDetailData,
} from '../../models/salaries-and-performance.model';
import { SalariesAndPerformanceService } from '../../services/salaries-and-performance.service';

interface SalaryDetailsDialogData {
  salaryId: number;
  userId: number;
  employeeName: string;
  role: string;
  points: number;
}

interface SelectOption {
  label: string;
  value: string;
}

interface KpiCard {
  label: string;
  value: string;
  iconPath: string;
}

const EMPTY_SETTINGS: EmployeeSalarySettings = {
  salary_type: 'base_only',
  base_salary: 0,
  percentage: 0,
  incentive_enabled: false,
  incentive_type: 'daily',
  max_debt_deduction_percentage: 0,
  working_hours: 0,
  working_days: 0,
};

@Component({
  selector: 'app-salary-and-performance-details-dialog',
  imports: [CommonModule, FormsModule],
  templateUrl: './salary-and-performance-details-dialog.html',
  styleUrl: './salary-and-performance-details-dialog.scss',
})
export class SalaryAndPerformanceDetailsDialog implements OnInit {
  private readonly config = inject(DynamicDialogConfig);
  private readonly ref = inject(DynamicDialogRef);
  private readonly salariesService = inject(SalariesAndPerformanceService);
  private readonly toastService = inject(ToastService);

  readonly data = this.config.data as SalaryDetailsDialogData;
  readonly currency = 'EGP';
  readonly salaryTypeOptions: SelectOption[] = [
    { label: 'أساسي فقط', value: 'base_only' },
    { label: 'أساسي + عمولة', value: 'base_plus_commission' },
    { label: 'أساسي + حوافز', value: 'base_plus_incentives' },
  ];
  readonly incentiveTypeOptions: SelectOption[] = [
    { label: 'حوافز يومية', value: 'daily' },
    { label: 'حوافز شهرية', value: 'monthly' },
  ];

  settings: EmployeeSalarySettings = { ...EMPTY_SETTINGS };
  salaryDetails: SalaryDetailData | null = null;
  isLoading = true;
  isSaving = false;
  errorMessage = '';

  get employeeName(): string {
    return this.salaryDetails?.employee.full_name || this.data.employeeName;
  }

  get employeeRole(): string {
    return this.salaryDetails?.employee.role || this.data.role;
  }

  get kpis(): KpiCard[] {
    const workData = this.salaryDetails?.technical_work_data;
    return [
      {
        label: 'عدد الورديات',
        value: String(workData?.number_of_shifts ?? 0),
        iconPath: 'assets/icons/global/reset_calendar.svg',
      },
      {
        label: 'ساعات العمل',
        value: String(workData?.total_working_hours ?? 0),
        iconPath: 'assets/icons/global/grey_clock.svg',
      },
      {
        label: 'متوسط الوردية',
        value: String(workData?.average_shift_hours ?? 0),
        iconPath: 'assets/icons/global/light_grey_chart.svg',
      },
      {
        label: 'النقاط',
        value: String(this.salaryDetails?.employee.points ?? this.data.points),
        iconPath: 'assets/icons/global/rising_up.svg',
      },
    ];
  }

  ngOnInit(): void {
    this.loadDetails();
  }

  toggleIncentives(): void {
    this.settings.incentive_enabled = !this.settings.incentive_enabled;
  }

  saveSettings(): void {
    if (this.isSaving || this.isLoading) return;

    this.isSaving = true;
    this.errorMessage = '';
    this.salariesService.updateEmployeeSalarySettings(this.data.userId, this.settings).subscribe({
      next: (response) => {
        this.settings = response.data;
        this.isSaving = false;
        this.toastService.success('تم حفظ الإعدادات', 'تم تحديث إعدادات راتب الموظف');
        this.ref.close({ success: true });
      },
      error: (error: unknown) => {
        console.error('Failed to update employee salary settings:', error);
        this.isSaving = false;
        this.errorMessage =
          this.getErrorMessage(error) || 'تعذر حفظ إعدادات الراتب. حاول مرة أخرى.';
        this.toastService.error('فشل حفظ الإعدادات', this.errorMessage);
      },
    });
  }

  onClose(): void {
    this.ref.close();
  }

  private loadDetails(): void {
    this.isLoading = true;
    this.errorMessage = '';
    forkJoin({
      details: this.salariesService.getSalaryDetails(this.data.salaryId),
      settings: this.salariesService.getEmployeeSalarySettings(this.data.userId),
    }).subscribe({
      next: ({ details, settings }) => {
        this.salaryDetails = details.data;
        this.settings = settings.data;
        this.isLoading = false;
      },
      error: (error: unknown) => {
        console.error('Failed to load salary and performance details:', error);
        this.isLoading = false;
        this.errorMessage =
          this.getErrorMessage(error) || 'تعذر تحميل تفاصيل الراتب وإعداداته.';
      },
    });
  }

  private getErrorMessage(error: unknown): string | null {
    if (
      typeof error === 'object' &&
      error !== null &&
      'error' in error &&
      typeof error.error === 'object' &&
      error.error !== null &&
      'message' in error.error &&
      typeof error.error.message === 'string'
    ) {
      return error.error.message;
    }

    return null;
  }
}
