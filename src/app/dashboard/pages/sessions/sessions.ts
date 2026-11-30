import { Component, inject, OnInit, signal } from '@angular/core';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { MenuItem } from 'primeng/api';
import { SharedKpiCard } from '../../shared/components/shared-kpi-card/shared-kpi-card';
import { SharedSelectComponent } from '../../shared/components/shared-select/shared-select.component';
import { SharedTableComponent } from '../../shared/components/shared-table/shared-table.component';
import { Router } from '@angular/router';
import { SessionsService } from './services/sessions.service';
import { ApiSession, AdminSessionsQueryParams, SessionRow } from './models/session.model';
import { ToastService } from '../../shared/services/toast.service';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';

interface SessionSelectOption {
  label: string;
  value: string | number;
}

@Component({
  selector: 'app-sessions',
  imports: [
    PageHeaderComponent,
    SharedKpiCard,
    SharedSelectComponent,
    SharedTableComponent,
    ReactiveFormsModule,
  ],
  templateUrl: './sessions.html',
  styleUrl: './sessions.scss',
})
export class Sessions implements OnInit {
  private readonly router = inject(Router);
  private readonly sessionsService = inject(SessionsService);
  private readonly toastService = inject(ToastService);

  home: MenuItem = { label: 'لوحة التحكم', routerLink: '/' };
  breadcrumbItems: MenuItem[] = [{ label: 'الجلسات', routerLink: '/sessions' }];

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

  isLoading = signal(false);
  errorMessage = signal<string | null>(null);

  sessions = signal<SessionRow[]>([]);
  totalSessions = signal(0);
  currentPage = signal(1);

  sessionsToday = signal(0);
  totalPointsToday = signal(0);
  communicationsToday = signal(0);
  averageSessionDuration = signal('00:00');

  ngOnInit(): void {
    this.loadFilterOptions();
    this.fetchSessions();
  }

  private loadFilterOptions(): void {
    this.filtersLoading.set(true);
    this.filterOptionsError.set(null);
    this.sessionsService.getAdminSessionFilterOptions().subscribe({
      next: (response) => {
        this.dateOptions = [
          { label: 'كل الفترات', value: '' },
          ...response.data.date_options,
        ];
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
      error: (error) => {
        console.error('Failed to load session filter options', error);
        const message = error?.error?.message || 'تعذر تحميل خيارات التصفية';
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
    this.fetchSessions(1);
  }

  fetchSessions(page: number = 1): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    const filterValues = this.filterForm.getRawValue();
    const params: AdminSessionsQueryParams = { page, per_page: this.perPage };
    if (filterValues.date) {
      params.date = filterValues.date;
    }
    if (filterValues.employeeId !== '') {
      params.employee = filterValues.employeeId;
    }
    if (filterValues.type) {
      params.type = filterValues.type;
    }

    this.sessionsService.getAdminSessions(params).subscribe({
      next: (res) => {
        const payload = res.data;
        const stats = payload.stats ?? payload;

        this.sessionsToday.set(stats.sessions_today);
        this.totalPointsToday.set(stats.total_points_today);
        this.communicationsToday.set(stats.communications_today);
        this.averageSessionDuration.set(stats.average_session_duration);

        this.sessions.set(payload.data.data.map((s) => this.mapSession(s)));
        this.totalSessions.set(payload.data.total);
        this.currentPage.set(payload.data.current_page);

        this.isLoading.set(false);
      },
      error: (error) => {
        this.isLoading.set(false);
        const message = error?.error?.message || 'حدث خطأ أثناء تحميل الجلسات، حاول مرة أخرى';
        this.errorMessage.set(message);
        this.toastService.error('فشل تحميل الجلسات', message);
      },
    });
  }

  onPageChange(page: number): void {
    this.fetchSessions(page);
  }

  private mapSession(s: ApiSession): SessionRow {
    const started = s.started_at ? new Date(s.started_at) : null;
    const ended = s.ended_at ? new Date(s.ended_at) : null;

    return {
      id: s.id,
      is_archived: s.is_archived ?? false,
      avatarUrl: s.user.avatar || 'assets/testing/avatar.png',
      employeeName: s.user.name,
      jobTitle: s.user.job_title,
      startTime: started ? this.formatTime(started) : '-',
      startDate: started ? this.formatDate(started) : '-',
      endTime: ended ? this.formatTime(ended) : '-',
      endDate: ended ? this.formatDate(ended) : '-',
      duration: this.formatDuration(s.duration, s.status),
      status: s.status,
      rating: s.rating_label ?? '-',
      operations: s.operations_count,
    };
  }

  private formatDuration(duration: string | null, status: string): string {
    if (status === 'active') return 'جارية';
    if (!duration) return '-';

    const [hh, mm] = duration.split(':');
    const hours = parseInt(hh, 10);
    const minutes = parseInt(mm, 10);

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

  onSessionAction(event: { action: string; row: SessionRow }): void {
    if (event.action === 'viewSession') {
      this.router.navigate(['/sessions/session-details', event.row.id]);
      return;
    }

    if (event.action !== 'archiveSession') return;
    if (!confirm('هل أنت متأكد من أرشفة هذه الجلسة؟')) return;

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.sessionsService.archiveSession(event.row.id).subscribe({
      next: () => {
        this.toastService.success('تمت الأرشفة', 'تمت أرشفة الجلسة بنجاح');
        this.fetchSessions(this.currentPage());
      },
      error: (error) => {
        this.isLoading.set(false);
        const message = error?.error?.message || 'حدث خطأ أثناء أرشفة الجلسة';
        this.errorMessage.set(message);
        this.toastService.error('فشل أرشفة الجلسة', message);
      },
    });
  }
}
