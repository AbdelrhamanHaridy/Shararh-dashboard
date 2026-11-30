import { Component, OnInit, inject, signal } from '@angular/core';
import { ConfirmationService, MenuItem } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { SharedKpiCard } from '../../../../shared/components/shared-kpi-card/shared-kpi-card';
import { SharedSelectComponent } from '../../../../shared/components/shared-select/shared-select.component';
import { SharedTableComponent } from '../../../../shared/components/shared-table/shared-table.component';
import { Router } from '@angular/router';
import { SessionsService } from '../../../sessions/services/sessions.service';
import {
  AdminSessionsQueryParams,
  ApiSession,
  SessionRow,
} from '../../../sessions/models/session.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';

interface SessionSelectOption {
  label: string;
  value: string | number;
}

@Component({
  selector: 'app-archive-sessions',
  imports: [
    PageHeaderComponent,
    SharedKpiCard,
    SharedSelectComponent,
    SharedTableComponent,
    ReactiveFormsModule,
    ConfirmDialogModule,
  ],
  providers: [ConfirmationService],
  templateUrl: './archive-sessions.html',
  styleUrl: './archive-sessions.scss',
})
export class ArchiveSessions implements OnInit {
  private readonly router = inject(Router);
  private readonly sessionsService = inject(SessionsService);
  private readonly toastService = inject(ToastService);
  private readonly confirmationService = inject(ConfirmationService);

  home: MenuItem = { label: 'لوحة التحكم', routerLink: '/' };
  breadcrumbItems: MenuItem[] = [
    { label: 'الأرشيف', routerLink: '/archive' },
    { label: 'أرشيف الجلسات', routerLink: '/archive/sessions' },
  ];

  readonly perPage = 15;
  readonly filterForm = new FormGroup({
    date: new FormControl({ value: '', disabled: true }, { nonNullable: true }),
    employeeId: new FormControl<string | number>(
      { value: '', disabled: true },
      { nonNullable: true },
    ),
    type: new FormControl({ value: '', disabled: true }, { nonNullable: true }),
  });
  dateOptions: SessionSelectOption[] = [{ label: 'كل الفترات', value: '' }];
  employeeOptions: SessionSelectOption[] = [{ label: 'كل الموظفين', value: '' }];
  sessionTypeOptions: SessionSelectOption[] = [{ label: 'كل الأنواع', value: '' }];
  filtersLoading = signal(true);
  filterOptionsError = signal<string | null>(null);

  columns = [
    { field: 'employeeName', header: 'اسم الموظف' },
    { field: 'startTime', header: 'وقت البدء' },
    { field: 'endTime', header: 'وقت الانتهاء' },
    {
      field: 'duration',
      header: 'المدة',
      style: { fontWeight: 'bold', color: '#191C19', fontSize: '16px' },
    },
    { field: 'status', header: 'حالة الجلسة' },
    { field: 'rating', header: 'التقييم' },
    {
      field: 'operations',
      header: 'العمليات',
      style: { fontWeight: 'bold', color: '#191C19', fontSize: '16px' },
    },
    { field: 'session_actions', header: '' },
  ];

  sessions = signal<SessionRow[]>([]);
  totalSessions = signal(0);
  currentPage = signal(1);
  isLoading = signal(true);
  errorMessage = signal<string | null>(null);
  sessionsToday = signal(0);
  totalPointsToday = signal(0);
  communicationsToday = signal(0);
  averageSessionDuration = signal('00:00');

  ngOnInit(): void {
    this.loadFilterOptions();
    this.fetchArchivedSessions();
  }

  private loadFilterOptions(): void {
    this.filtersLoading.set(true);
    this.filterOptionsError.set(null);
    this.sessionsService.getAdminSessionFilterOptions().subscribe({
      next: (response) => {
        this.dateOptions = [{ label: 'كل الفترات', value: '' }, ...response.data.date_options];
        this.employeeOptions = [
          { label: 'كل الموظفين', value: '' },
          ...response.data.employees.map((employee) => ({
            label: employee.name,
            value: employee.id,
          })),
        ];
        this.sessionTypeOptions = [
          { label: 'كل الأنواع', value: '' },
          ...response.data.types,
        ];
        this.filtersLoading.set(false);
        this.filterForm.enable({ emitEvent: false });
      },
      error: (error: unknown) => {
        console.error('Failed to load archived-session filter options:', error);
        const message = this.getErrorMessage(error) || 'تعذر تحميل خيارات التصفية';
        this.filterOptionsError.set(message);
        this.filtersLoading.set(false);
        this.toastService.error('فشل تحميل خيارات التصفية', message);
      },
    });
  }

  retryFilterOptions(): void {
    this.loadFilterOptions();
  }

  onFilterChange(): void {
    this.fetchArchivedSessions(1);
  }

  fetchArchivedSessions(page = this.currentPage()): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    const filterValues = this.filterForm.getRawValue();
    const params: AdminSessionsQueryParams = { page, per_page: this.perPage };
    if (filterValues.date) params.date = filterValues.date;
    if (filterValues.employeeId !== '') params.employee = filterValues.employeeId;
    if (filterValues.type) params.type = filterValues.type;

    this.sessionsService.getArchivedAdminSessions(params).subscribe({
      next: (response) => {
        const data = response.data;
        const pagination = response.data.data;
        if (pagination.data.length === 0 && page > 1) {
          this.fetchArchivedSessions(page - 1);
          return;
        }

        const stats = data.stats ?? data;
        this.sessionsToday.set(stats.sessions_today);
        this.totalPointsToday.set(stats.total_points_today);
        this.communicationsToday.set(stats.communications_today);
        this.averageSessionDuration.set(stats.average_session_duration);
        this.sessions.set(pagination.data.map((session) => this.mapSession(session)));
        this.totalSessions.set(pagination.total);
        this.currentPage.set(pagination.current_page);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        console.error('Failed to load archived sessions:', error);
        const message =
          this.getErrorMessage(error) || 'حدث خطأ أثناء تحميل الجلسات المؤرشفة';
        this.errorMessage.set(message);
        this.isLoading.set(false);
        this.toastService.error('فشل تحميل أرشيف الجلسات', message);
      },
    });
  }

  onPageChange(page: number): void {
    this.fetchArchivedSessions(page);
  }

  onSessionAction(event: { action: string; row: SessionRow }): void {
    if (event.action === 'viewSession') {
      this.router.navigate(['/sessions/session-details', event.row.id]);
      return;
    }

    if (event.action !== 'unarchiveSession') return;

    this.confirmationService.confirm({
      header: 'تأكيد إلغاء الأرشفة',
      message: 'هل أنت متأكد من إلغاء أرشفة هذه الجلسة؟',
      icon: 'pi pi-undo',
      acceptLabel: 'إلغاء الأرشفة',
      rejectLabel: 'إلغاء',
      acceptButtonProps: { severity: 'success' },
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: () => this.unarchiveSession(event.row),
    });
  }

  private unarchiveSession(session: SessionRow): void {
    this.sessionsService.unarchiveSession(session.id).subscribe({
      next: () => {
        this.toastService.success('تم إلغاء الأرشفة', 'تمت إعادة الجلسة من الأرشيف');
        this.fetchArchivedSessions(this.currentPage());
      },
      error: (error: unknown) => {
        console.error('Failed to unarchive session:', error);
        this.toastService.error(
          'فشل إلغاء الأرشفة',
          this.getErrorMessage(error) || 'حدث خطأ أثناء إلغاء أرشفة الجلسة',
        );
      },
    });
  }

  onSessionRowClick(session: SessionRow): void {
    this.router.navigate(['/sessions/session-details', session.id]);
  }

  private mapSession(session: ApiSession): SessionRow {
    const started = session.started_at ? new Date(session.started_at) : null;
    const ended = session.ended_at ? new Date(session.ended_at) : null;

    return {
      id: session.id,
      is_archived: session.is_archived ?? true,
      avatarUrl: session.user.avatar || 'assets/testing/avatar.png',
      employeeName: session.user.name,
      jobTitle: session.user.job_title,
      startTime: started ? this.formatTime(started) : '-',
      startDate: started ? this.formatDate(started) : '-',
      endTime: ended ? this.formatTime(ended) : '-',
      endDate: ended ? this.formatDate(ended) : '-',
      duration: this.formatDuration(session.duration, session.status),
      status: session.status,
      rating: session.rating_label ?? '-',
      operations: session.operations_count,
    };
  }

  private formatDuration(duration: string | null, status: string): string {
    if (status === 'active') return 'جارية';
    if (!duration) return '-';

    const [hoursPart, minutesPart] = duration.split(':');
    const hours = parseInt(hoursPart, 10);
    const minutes = parseInt(minutesPart, 10);
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes} min`;
  }

  private formatTime(date: Date): string {
    return new Intl.DateTimeFormat('ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  }

  private formatDate(date: Date): string {
    return new Intl.DateTimeFormat('ar-EG', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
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
