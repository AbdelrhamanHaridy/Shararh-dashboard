import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { ToastService } from '../../../../../../shared/services/toast.service';
import { PaySalaryPayload, SalaryPaymentMethod } from '../../models/salaries-and-performance.model';
import { SalariesAndPerformanceService } from '../../services/salaries-and-performance.service';

interface SalaryDisbursementDialogData {
  salaryId: number;
  employeeName: string;
  role?: string;
  finalSalary: number;
  month: number;
}

interface PaymentMethodOption {
  id: SalaryPaymentMethod;
  label: string;
}

@Component({
  selector: 'app-salary-disbursement-dialog',
  imports: [CommonModule, FormsModule],
  templateUrl: './salary-disbursement-dialog.html',
  styleUrl: './salary-disbursement-dialog.scss',
})
export class SalaryDisbursementDialog {
  private readonly config = inject(DynamicDialogConfig);
  private readonly ref = inject(DynamicDialogRef);
  private readonly salariesService = inject(SalariesAndPerformanceService);
  private readonly toastService = inject(ToastService);

  readonly data = this.config.data as SalaryDisbursementDialogData;
  readonly currency = 'EGP';
  readonly paymentMethods: PaymentMethodOption[] = [
    { id: 'cash', label: 'نقدي' },
    { id: 'wallet', label: 'محفظة إلكترونية' },
    { id: 'bank', label: 'تحويل بنكي' },
    { id: 'debt_account', label: 'حساب المديونية' },
  ];

  selectedMethodId: SalaryPaymentMethod = 'cash';
  notes = '';
  isSubmitting = false;
  errorMessage = '';

  selectPaymentMethod(id: SalaryPaymentMethod): void {
    this.selectedMethodId = id;
  }

  onDisburseSalary(): void {
    if (this.isSubmitting) return;

    this.isSubmitting = true;
    this.errorMessage = '';
    const payload: PaySalaryPayload = {
      payment_method: this.selectedMethodId,
      notes: this.notes.trim() || undefined,
    };

    this.salariesService.paySalary(this.data.salaryId, payload).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.toastService.success('تم صرف الراتب', 'تم تسجيل عملية صرف الراتب بنجاح');
        this.ref.close({ success: true });
      },
      error: (error: unknown) => {
        console.error('Failed to pay salary:', error);
        this.isSubmitting = false;
        this.errorMessage = this.getErrorMessage(error) || 'تعذر صرف الراتب. حاول مرة أخرى.';
        this.toastService.error('فشل صرف الراتب', this.errorMessage);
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
