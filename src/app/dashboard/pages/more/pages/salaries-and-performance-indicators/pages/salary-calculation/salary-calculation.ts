import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { PageHeaderComponent } from '../../../../../../shared/components/page-header/page-header.component';
import { ToastService } from '../../../../../../shared/services/toast.service';
import {
  CreateSalaryItemPayload,
  SalaryDetailData,
  SalaryItem,
  SalaryItemType,
} from '../../models/salaries-and-performance.model';
import { SalariesAndPerformanceService } from '../../services/salaries-and-performance.service';

@Component({
  selector: 'app-salary-calculation',
  imports: [CommonModule, FormsModule, PageHeaderComponent],
  templateUrl: './salary-calculation.html',
  styleUrl: './salary-calculation.scss',
})
export class SalaryCalculation implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly salariesService = inject(SalariesAndPerformanceService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  home: MenuItem = { label: 'لوحة التحكم', routerLink: '/home' };
  breadcrumbItems: MenuItem[] = [
    { label: 'المزيد' },
    { label: 'الرواتب ومؤشرات الاداء', routerLink: '/more/salaries-and-performance-indicators' },
    { label: 'حساب الراتب' },
  ];

  readonly salaryDetails = signal<SalaryDetailData | null>(null);
  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');
  readonly isItemFormOpen = signal(false);
  readonly itemType = signal<SalaryItemType>('bonus');
  readonly itemAmount = signal<number | null>(null);
  readonly itemDescription = signal('');
  readonly currency = 'EGP';

  private salaryId: number | null = null;

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      this.isLoading.set(false);
      this.errorMessage.set('معرّف الراتب غير صالح.');
      return;
    }

    this.salaryId = id;
    this.loadSalaryDetails();
  }

  get salary(): SalaryDetailData['salary'] | null {
    return this.salaryDetails()?.salary ?? null;
  }

  loadSalaryDetails(): void {
    if (this.salaryId === null) return;

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.salariesService
      .getSalaryDetails(this.salaryId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.salaryDetails.set(response.data);
          this.isLoading.set(false);
        },
        error: (error: unknown) => {
          console.error('Failed to load salary details:', error);
          this.errorMessage.set(this.getErrorMessage(error) || 'تعذر تحميل تفاصيل الراتب.');
          this.isLoading.set(false);
        },
      });
  }

  openItemForm(type: SalaryItemType): void {
    this.itemType.set(type);
    this.itemAmount.set(null);
    this.itemDescription.set('');
    this.isItemFormOpen.set(true);
  }

  closeItemForm(): void {
    this.isItemFormOpen.set(false);
  }

  onItemAmountChange(value: number | string | null): void {
    const amount = value === null || value === '' ? null : Number(value);
    this.itemAmount.set(amount !== null && Number.isFinite(amount) ? amount : null);
  }

  addSalaryItem(): void {
    const amount = this.itemAmount();
    const description = this.itemDescription().trim();
    if (this.salaryId === null || amount === null || amount <= 0 || !description || this.isSaving()) {
      return;
    }

    const payload: CreateSalaryItemPayload = {
      type: this.itemType(),
      amount,
      description,
    };
    this.isSaving.set(true);
    this.salariesService
      .addSalaryItem(this.salaryId, payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.isItemFormOpen.set(false);
          this.toastService.success('تمت الإضافة', 'تم تحديث عناصر الراتب');
          this.loadSalaryDetails();
        },
        error: (error: unknown) => {
          console.error('Failed to add salary item:', error);
          this.isSaving.set(false);
          this.toastService.error(
            'فشلت الإضافة',
            this.getErrorMessage(error) || 'تعذر إضافة عنصر الراتب.',
          );
        },
      });
  }

  removeSalaryItem(item: SalaryItem): void {
    if (this.salaryId === null || this.isSaving()) return;

    this.isSaving.set(true);
    this.salariesService
      .deleteSalaryItem(this.salaryId, item.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.toastService.success('تم الحذف', 'تم تحديث عناصر الراتب');
          this.loadSalaryDetails();
        },
        error: (error: unknown) => {
          console.error('Failed to delete salary item:', error);
          this.isSaving.set(false);
          this.toastService.error(
            'فشل الحذف',
            this.getErrorMessage(error) || 'تعذر حذف عنصر الراتب.',
          );
        },
      });
  }

  calculateSalary(): void {
    if (this.salaryId === null || this.isSaving()) return;

    this.isSaving.set(true);
    this.salariesService
      .calculateSalary(this.salaryId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.salaryDetails.set(response.data);
          this.isSaving.set(false);
          this.toastService.success('تم اعتماد الراتب', 'أصبح الراتب جاهزًا للصرف');
        },
        error: (error: unknown) => {
          console.error('Failed to calculate salary:', error);
          this.isSaving.set(false);
          this.toastService.error(
            'فشل احتساب الراتب',
            this.getErrorMessage(error) || 'تعذر احتساب واعتماد الراتب.',
          );
        },
      });
  }

  goBack(): void {
    this.router.navigate(['/more/salaries-and-performance-indicators']);
  }

  trackItem(_: number, item: SalaryItem): number {
    return item.id;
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
