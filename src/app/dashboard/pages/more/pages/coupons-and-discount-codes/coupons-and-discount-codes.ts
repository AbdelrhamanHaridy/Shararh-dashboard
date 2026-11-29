import {
  Component,
  inject,
  OnInit,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { DialogService } from 'primeng/dynamicdialog';
import { CouponsAndDiscountCodesService } from './services/coupons-and-discount-codes.service';
import { takeUntil } from 'rxjs';
import { MenuItem } from 'primeng/api';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { SharedTableComponent } from '../../../../shared/components/shared-table/shared-table.component';
import { SharedKpiCard } from '../../../../shared/components/shared-kpi-card/shared-kpi-card';
import { Router } from '@angular/router';
import { BaseComponent } from '../../../../shared/services/base.component';
import { Coupon, CouponStats } from './models/coupons-and-discount-codes.model';
import { AddCouponDialog } from './components/add-coupon-dialog/add-coupon-dialog';
import { EditCouponDialog } from './components/edit-coupon-dialog/edit-coupon-dialog';
import { AssignCouponResponsibleDialog } from './components/assign-coupon-responsible-dialog/assign-coupon-responsible-dialog';

@Component({
  selector: 'app-coupons-and-discount-codes',
  imports: [PageHeaderComponent, SharedTableComponent, SharedKpiCard],
  providers: [DialogService],
  templateUrl: './coupons-and-discount-codes.html',
  styleUrl: './coupons-and-discount-codes.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CouponsAndDiscountCodes extends BaseComponent {
  private router = inject(Router);
  private dialogService = inject(DialogService);
  private couponsService = inject(CouponsAndDiscountCodesService);

  home: MenuItem = { label: 'لوحة التحكم', routerLink: '/home' };

  breadcrumbItems: MenuItem[] = [
    { label: 'المزيد' },
    { label: 'كوبونات واكواد الخصم', routerLink: '/coupons-and-discount-codes' },
  ];

  columns = [
    { field: 'code', header: 'الكوبون', style: { color: '#1A1C18' } },
    { field: 'target_type_label', header: 'المستهدفين', style: { color: '#1A1C18' } },
    { field: 'responsibleFullName', header: 'المسؤول', style: { color: '#1A1C18' } },
    {
      field: 'used_count',
      header: 'عدد المستخدمين',
      style: { fontWeight: 'bold', fontSize: '14px', color: '#1A1C18' },
    },
    { field: 'created_at', header: 'تاريخ الإنشاء' },
    { field: 'lastUsed', header: 'آخر استخدام' },
    { field: 'discountDisplay', header: 'الخصم', style: { color: '#1A1C18' } },
    { field: 'coupon_status', header: 'الحالة' },
    { field: 'coupon_actions', header: '' },
  ];

  coupons = signal<Coupon[]>([]);
  totalCoupons = signal(0);
  stats = signal<CouponStats | null>(null);
  isLoading: boolean = false;
  currentPage = signal(1);
  readonly rowsPerPage = 15;

  ngOnInit(): void {
    this.loadCoupons();
    this.loadStats();
  }

  private loadCoupons(page = this.currentPage()): void {
    this.isLoading = true;
    this.couponsService
      .getCoupons({ page, per_page: this.rowsPerPage })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.coupons.set(
            data.data.map((coupon) => {
              const discountDisplay =
                coupon.discount_type === 'percentage'
                  ? `${coupon.discount_value}%`
                  : `${coupon.discount_value} EGP`;

              return {
                ...coupon,
                responsibleFullName: coupon.responsible?.full_name ?? 'غير معين',
                lastUsed: coupon.latest_usage_at ?? coupon.last_used_at ?? '-',
                discountDisplay,
                coupon_status: coupon.status,
              };
            }),
          );
          this.totalCoupons.set(data.pagination.total);
          this.currentPage.set(data.pagination.current_page);
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Failed to load coupons:', error);
          this.isLoading = false;
        },
      });
  }

  onPageChange(page: number): void {
    this.loadCoupons(page);
  }

  private loadStats(): void {
    this.couponsService
      .getCouponStats()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.stats.set(response.data);
        },
        error: () => {
          // Handle error
        },
      });
  }

  onAddCoupon(): void {
    this.router.navigate(['/coupons/add-new-coupon']);
  }


  onActionClick(event: { action: string; row: any }): void {
    const { action, row } = event;
    console.log(action, row);

    switch (action) {
      case 'edit':
        this.editCoupon(row);
        break;
      case 'editTargetCustomers':
        this.editTargetCustomers(row);
        break;
      case 'assignManager':
        this.assignManager(row);
        break;
      case 'toggleStatus':
        this.toggleCouponStatus(row);
        break;
    }
  }

  showAddCouponDialog() {
    const ref = this.dialogService.open(AddCouponDialog, {
      header: 'إضافة كوبون جديد',
      width: '650px',
      modal: true,
      closable: true,
      breakpoints: { '960px': '75vw', '640px': '90vw' },
    });
    if (ref) {
      ref.onClose.pipe(takeUntil(this.destroy$)).subscribe((created) => {
        if (created) {
          // console.log(created);
          this.loadCoupons();
          // this.coupons.update((coupons) => [created, ...coupons]);
        }
      });
    }
  }
  openEditCouponDialog(row: any) {
    this.couponsService
      .getCouponById(row.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          // console.log(res.data.coupon);

          const ref = this.dialogService.open(EditCouponDialog, {
            header: 'تعديل الكوبون',
            width: '650px',
            modal: true,
            closable: true,
            breakpoints: { '960px': '75vw', '640px': '90vw' },
            data: { coupon: res.data.coupon },
          });
          if (ref) {
            ref.onClose.pipe(takeUntil(this.destroy$)).subscribe((updated) => {
              if (updated) {
                // replace the row immutably, same pattern as the FAQ list
                this.loadCoupons();
              }
            });
          }
        },
        error: (err) => console.error('Error fetching coupon:', err),
      });
  }
  private editCoupon(row: any): void {
    this.openEditCouponDialog(row);
  }

  private editTargetCustomers(row: any): void {
    this.router.navigate(['/coupons/edit-target-customers', row.id]);
  }

  private assignManager(row: any): void {
    const ref = this.dialogService.open(AssignCouponResponsibleDialog, {
      header: 'تعيين مسؤول للكوبون',
      width: '420px',
      modal: true,
      closable: true,
      breakpoints: { '960px': '75vw', '640px': '90vw' },
      data: {
        couponId: row.id,
        responsibleId: row.assigned_to ?? null,
      },
    });

    ref?.onClose.pipe(takeUntil(this.destroy$)).subscribe((result) => {
      if (result?.success) {
        this.loadCoupons();
      }
    });
  }

  private toggleCouponStatus(row: any): void {
    const newStatus = row.coupon_status === 'active' ? 'inactive' : 'active';
    this.couponsService
      .toggleCouponStatus(row.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          // Update the row status
          row.coupon_status = newStatus;
          // Reload stats
          this.loadStats();
        },
        error: () => {
          // Handle error
        },
      });
  }
}
