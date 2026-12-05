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
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ConfirmationService, MenuItem } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogService } from 'primeng/dynamicdialog';
import { PageHeaderComponent } from '../../../../../../shared/components/page-header/page-header.component';
import { ToastService } from '../../../../../../shared/services/toast.service';
import { SalariesService } from '../../services/salaries.service';
import {
  AdminSalaryDetail,
  SalaryItemType,
  SalaryLineItem,
  roleLabel,
} from '../../models/salaries.model';
import { SalaryItemDialog } from '../../components/salary-item-dialog/salary-item-dialog';

const LIST_ROUTE = '/more/salaries-and-performance-indicators';

@Component({
  selector: 'app-salary-calculation',
  imports: [PageHeaderComponent, ConfirmDialogModule, DecimalPipe],
  providers: [DialogService, ConfirmationService],
  templateUrl: './salary-calculation.html',
  styleUrl: './salary-calculation.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SalaryCalculation implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly salariesService = inject(SalariesService);
  private readonly dialogService = inject(DialogService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  home: MenuItem = { label: 'لوحة التحكم', routerLink: '/home' };

  breadcrumbItems: MenuItem[] = [
    { label: 'المزيد' },
    { label: 'الرواتب ومؤشرات الاداء', routerLink: LIST_ROUTE },
    { label: 'حساب الرواتب' },
  ];

  // The route must be declared with the id: 'salary-calculation/:id'
  readonly salaryId = Number(this.route.snapshot.paramMap.get('id'));

  detail = signal<AdminSalaryDetail | null>(null);
  isLoading = signal(true);
  loadError = signal(false);
  isCalculating = signal(false);

  isPaid = computed(() => this.detail()?.salary.status === 'paid');
  roleName = computed(() => roleLabel(this.detail()?.employee.role));

  ngOnInit(): void {
    this.loadDetail();
  }

  loadDetail(options: { silent?: boolean } = {}): void {
    if (!Number.isFinite(this.salaryId) || this.salaryId <= 0) {
      this.isLoading.set(false);
      this.loadError.set(true);
      return;
    }

    if (!options.silent) {
      this.isLoading.set(true);
      this.loadError.set(false);
    }

    this.salariesService
      .getSalaryDetail(this.salaryId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (detail) => {
          this.detail.set(detail);
          this.isLoading.set(false);
          this.loadError.set(false);
        },
        error: (err) => {
          console.error('Failed to load salary details', err);
          if (!options.silent) this.loadError.set(true);
          this.isLoading.set(false);
        },
      });
  }

  // ---------- Bonuses / deductions ----------
  openAddItem(type: SalaryItemType): void {
    const ref = this.dialogService.open(SalaryItemDialog, {
      header: type === 'bonus' ? 'إضافة مكافأة' : 'إضافة خصم',
      width: '420px',
      modal: true,
      closable: true,
      breakpoints: { '960px': '75vw', '640px': '90vw' },
      data: { salaryId: this.salaryId, type },
    });

    ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((result) => {
      if (result?.success) this.loadDetail({ silent: true });
    });
  }

  confirmDeleteItem(item: SalaryLineItem): void {
    if (item.id === undefined || item.id === null) return;
    const itemId = item.id;

    this.confirmationService.confirm({
      header: 'تأكيد الحذف',
      message: `هل تريد حذف "${this.itemTitle(item)}"؟`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'حذف',
      rejectLabel: 'إلغاء',
      acceptButtonProps: { severity: 'danger' },
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: () => this.deleteItem(itemId),
    });
  }

  private deleteItem(itemId: number): void {
    this.salariesService
      .deleteItem(this.salaryId, itemId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.toastService.success('تم الحذف', 'تم الحذف بنجاح');
          this.loadDetail({ silent: true });
        },
        error: (err) =>
          this.toastService.error('فشل الحذف', err?.error?.message || 'تعذر الحذف، حاول مرة أخرى'),
      });
  }

  // ---------- Calculate and approve ----------
  calculate(): void {
    if (this.isCalculating() || this.isPaid()) return;

    this.isCalculating.set(true);
    this.salariesService
      .calculate(this.salaryId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isCalculating.set(false);
          this.toastService.success('تم الاعتماد', 'تم احتساب الراتب واعتماده، وأصبح جاهزاً للصرف');
          this.goBack();
        },
        error: (err) => {
          this.isCalculating.set(false);
          this.toastService.error('فشل الاحتساب', err?.error?.message || 'تعذر احتساب الراتب');
        },
      });
  }

  goBack(): void {
    this.router.navigate([LIST_ROUTE]);
  }

  // ---------- View helpers ----------
  // The guide leaves the item shape open, so the label falls back through the likely keys
  itemTitle(item: SalaryLineItem): string {
    return item.description || item.label || item.title || item.name || '-';
  }

  formatDate(value?: string | null): string {
    if (!value) return '';

    const datePart = value.slice(0, 10);
    const [year, month, day] = datePart.split('-').map(Number);
    const date = new Date(year, month - 1, day);

    return Number.isNaN(date.getTime())
      ? ''
      : date.toLocaleDateString('ar-EG', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        });
  }

  transactionDescription(description?: string | null): string {
    if (description === 'payroll.debt_payment') return 'سداد مديونية الراتب';
    return description || '-';
  }
}
