import { Component, DestroyRef, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { ToastService } from '../../../../../../shared/services/toast.service';
import { SalariesService } from '../../services/salaries.service';
import { PaymentMethod } from '../../models/salaries.model';

interface PaymentOption {
  value: PaymentMethod;
  label: string;
}

@Component({
  selector: 'app-salary-disbursement-dialog',
  imports: [DecimalPipe],
  templateUrl: './salary-disbursement-dialog.html',
})
export class SalaryDisbursementDialog {
  private readonly ref = inject(DynamicDialogRef);
  private readonly config = inject(DynamicDialogConfig);
  private readonly salariesService = inject(SalariesService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly salaryId: number = this.config.data?.salaryId;
  readonly employeeName: string = this.config.data?.employeeName ?? '';
  readonly finalSalary: number = this.config.data?.finalSalary ?? 0;
  readonly month: number = this.config.data?.month ?? new Date().getMonth() + 1;

  readonly paymentOptions: PaymentOption[] = [
    { value: 'cash', label: 'نقداً' },
    { value: 'wallet', label: 'محفظة إلكترونية' },
    { value: 'bank', label: 'تحويل بنكي' },
    { value: 'debt_account', label: 'حساب المديونية' },
  ];

  selectedMethod = signal<PaymentMethod>('cash');
  notes = signal('');
  isSubmitting = signal(false);

  submit(): void {
    if (this.isSubmitting()) return;

    this.isSubmitting.set(true);
    this.salariesService
      .pay(this.salaryId, {
        payment_method: this.selectedMethod(),
        notes: this.notes().trim() || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.toastService.success('تم الصرف', `تم صرف راتب ${this.employeeName} بنجاح`);
          this.ref.close({ success: true });
        },
        error: (err) => {
          this.isSubmitting.set(false);
          const fieldError = Object.values(err?.error?.errors ?? {})[0] as string[] | undefined;
          this.toastService.error(
            'فشل الصرف',
            err?.error?.message || fieldError?.[0] || 'حدث خطأ، حاول مرة أخرى',
          );
        },
      });
  }

  cancel(): void {
    this.ref.close();
  }
}
