import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { finalize } from 'rxjs';
import { SharedSelectComponent } from '../../../../../../shared/components/shared-select/shared-select.component';
import { ToastService } from '../../../../../../shared/services/toast.service';
import { CouponsAndDiscountCodesService } from '../../services/coupons-and-discount-codes.service';

interface ResponsibleOption {
  label: string;
  value: number;
}

@Component({
  selector: 'app-assign-coupon-responsible-dialog',
  imports: [ReactiveFormsModule, SharedSelectComponent],
  templateUrl: './assign-coupon-responsible-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssignCouponResponsibleDialog implements OnInit {
  private readonly couponsService = inject(CouponsAndDiscountCodesService);
  private readonly toastService = inject(ToastService);
  private readonly config = inject(DynamicDialogConfig);
  private readonly destroyRef = inject(DestroyRef);
  readonly ref = inject(DynamicDialogRef);

  readonly assignmentForm = new FormGroup({
    responsibleId: new FormControl<number | null>(null, Validators.required),
  });
  readonly responsibles = signal<ResponsibleOption[]>([]);
  readonly isLoading = signal(true);
  readonly isSubmitting = signal(false);
  readonly loadError = signal('');

  private couponId: number | null = null;
  private currentResponsibleId: number | null = null;

  ngOnInit(): void {
    const couponId: unknown = this.config.data?.couponId;
    const responsibleId: unknown = this.config.data?.responsibleId;

    if (typeof couponId !== 'number' || !Number.isInteger(couponId) || couponId <= 0) {
      console.error('AssignCouponResponsibleDialog opened without a valid coupon ID');
      this.toastService.error('تعذر تعيين المسؤول', 'بيانات الكوبون غير صالحة');
      this.ref.close();
      return;
    }

    this.couponId = couponId;
    this.currentResponsibleId =
      typeof responsibleId === 'number' && Number.isInteger(responsibleId) && responsibleId > 0
        ? responsibleId
        : null;

    this.couponsService
      .getCouponResponsibles()
      .pipe(
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.responsibles.set(
            response.data.responsibles.map((responsible) => ({
              label: `${responsible.full_name || responsible.name} - ${responsible.role_label}`,
              value: responsible.id,
            })),
          );
          this.assignmentForm.controls.responsibleId.setValue(this.currentResponsibleId);
        },
        error: (error: unknown) => {
          console.error('Failed to load coupon responsibles:', error);
          this.loadError.set('تعذر تحميل قائمة المسؤولين');
          this.toastService.error('فشل تحميل المسؤولين', this.getErrorMessage(error));
        },
      });
  }

  assignResponsible(): void {
    const responsibleId = this.assignmentForm.controls.responsibleId.value;
    if (
      this.assignmentForm.invalid ||
      responsibleId === null ||
      this.couponId === null ||
      this.isSubmitting()
    ) {
      this.assignmentForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.couponsService
      .assignCouponResponsible(
        this.couponId,
        responsibleId,
        this.currentResponsibleId !== null,
      )
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.toastService.success('تم التعيين', 'تم تعيين مسؤول الكوبون بنجاح');
          this.ref.close({ success: true });
        },
        error: (error: unknown) => {
          console.error('Failed to assign coupon responsible:', error);
          this.toastService.error('فشل تعيين المسؤول', this.getErrorMessage(error));
        },
      });
  }

  private getErrorMessage(error: unknown): string {
    if (typeof error !== 'object' || error === null || !('error' in error)) {
      return 'حدث خطأ، يرجى المحاولة مرة أخرى';
    }

    const response = error.error;
    if (typeof response !== 'object' || response === null) {
      return 'حدث خطأ، يرجى المحاولة مرة أخرى';
    }

    const fieldErrors = 'errors' in response ? response.errors : null;
    if (typeof fieldErrors === 'object' && fieldErrors !== null) {
      const messages = Object.values(fieldErrors).flatMap((value) =>
        Array.isArray(value)
          ? value.filter((message): message is string => typeof message === 'string')
          : [],
      );
      if (messages.length > 0) return messages.join(' ');
    }

    return 'message' in response && typeof response.message === 'string'
      ? response.message
      : 'حدث خطأ، يرجى المحاولة مرة أخرى';
  }
}
