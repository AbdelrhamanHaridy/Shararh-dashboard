import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { ConfirmationService, MenuItem } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { SharedTableComponent } from '../../../../shared/components/shared-table/shared-table.component';
import { UserDatabaseService } from '../../../user-database/services/user-database.service';
import { User } from '../../../user-database/models/user-database.model';
import { ToastService } from '../../../../shared/services/toast.service';

@Component({
  selector: 'app-archive-users',
  imports: [SharedTableComponent, PageHeaderComponent, ConfirmDialogModule],
  providers: [ConfirmationService],
  templateUrl: './archive-users.html',
  styleUrl: './archive-users.scss',
})
export class ArchiveUsers implements OnInit {
  private router = inject(Router);
  private usersService = inject(UserDatabaseService);
  private cdr = inject(ChangeDetectorRef);
  private toastService = inject(ToastService);
  private confirmationService = inject(ConfirmationService);

  isLoading = false;

  home: MenuItem = { label: 'لوحة التحكم', routerLink: '/home' };

  breadcrumbItems: MenuItem[] = [
    { label: 'الأرشيف', routerLink: '/archive' },
    { label: 'أرشيف المستخدمين', routerLink: '/archive/users' },
  ];

  onAddUser(): void {
    this.router.navigate(['/user-database/add-new-user/add-merchant-for-first-time']);
  }

  columns = [
    { field: 'full_name', header: 'الاسم' },
    { field: 'email', header: 'البريد الإلكتروني' },
    { field: 'phone', header: 'رقم الهاتف' },
    {
      field: 'account_status',
      header: 'الحالة',
      style: { fontWeight: 'bold' },
    },
    {
      field: 'roles',
      header: 'الأدوار',
      style: { fontWeight: 'bold', color: '#B34E0A' },
      render: (row: User) => row.roles?.join(', ') || '-',
    },
    { field: 'archived_user_actions', header: '' },
  ];

  users: User[] = [];
  totalUsers = 0;

  ngOnInit(): void {
    this.loadArchivedUsers();
  }

  private loadArchivedUsers(): void {
    this.isLoading = true;
    this.usersService.getArchivedUsers().subscribe({
      next: (res) => {
        this.users = res.data;
        this.totalUsers = res.data.length;
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Failed to load archived users', err);
        this.isLoading = false;
        this.cdr.markForCheck();
      },
    });
  }

  onActionClick(event: { action: string; row: User }): void {
    if (event.action !== 'unarchiveUser') return;

    this.confirmationService.confirm({
      header: 'تأكيد إلغاء الأرشفة',
      message: `هل تريد إلغاء أرشفة المستخدم "${event.row.full_name}"؟`,
      icon: 'pi pi-undo',
      acceptLabel: 'إلغاء الأرشفة',
      rejectLabel: 'إلغاء',
      acceptButtonProps: { severity: 'success' },
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: () => this.unarchiveUser(event.row),
    });
  }

  private unarchiveUser(user: User): void {
    this.isLoading = true;
    this.usersService.unarchiveUser(user.id).subscribe({
      next: () => {
        this.toastService.success('تم إلغاء الأرشفة', 'تمت إعادة المستخدم من الأرشيف');
        this.loadArchivedUsers();
      },
      error: (error: unknown) => {
        console.error('Failed to unarchive user:', error);
        this.isLoading = false;
        this.toastService.error('فشل إلغاء الأرشفة', 'تعذر إعادة المستخدم من الأرشيف');
        this.cdr.markForCheck();
      },
    });
  }
}
