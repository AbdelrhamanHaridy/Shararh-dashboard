import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { ToastService } from '../../../../../../shared/services/toast.service';
import { SalaryItemType } from '../../models/salaries.model';
import { SalariesService } from '../../services/salaries.service';

@Component({
  selector: 'app-salary-item-dialog',
  templateUrl: './salary-item-dialog.html',
})
export class SalaryItemDialog {
  private readonly ref = inject(DynamicDialogRef);
  private readonly config = inject(DynamicDialogConfig);
  private readonly salariesService = inject(SalariesService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly salaryId: number = this.config.data?.salaryId;
  readonly type: SalaryItemType = this.config.data?.type ?? 'bonus';
  readonly isBonus = this.type === 'bonus';

  amount = signal<number | null>(null);
  description = signal('');
  isSubmitting = signal(false);

  canSubmit = computed(() => {
    const amount = this.amount();
    return (
      amount !== null && amount > 0 && this.description().trim().length > 0 && !this.isSubmitting()
    );
  });

  onAmountInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.amount.set(value === '' ? null : Number(value));
  }

  submit(): void {
    const amount = this.amount();
    if (!this.canSubmit() || amount === null) return;

    this.isSubmitting.set(true);
    this.salariesService
      .addItem(this.salaryId, {
        type: this.type,
        amount,
        description: this.description().trim(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.toastService.success(
            'تمت الإضافة',
            this.isBonus ? 'تمت إضافة المكافأة' : 'تمت إضافة الخصم',
          );
          this.ref.close({ success: true });
        },
        error: (err) => {
          this.isSubmitting.set(false);
          const fieldError = Object.values(err?.error?.errors ?? {})[0] as string[] | undefined;
          this.toastService.error(
            'فشلت الإضافة',
            err?.error?.message || fieldError?.[0] || 'حدث خطأ، حاول مرة أخرى',
          );
        },
      });
  }

  cancel(): void {
    this.ref.close();
  }
}
