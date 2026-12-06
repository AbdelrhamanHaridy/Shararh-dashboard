import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { DatePickerModule } from 'primeng/datepicker';
import { MenuItem } from 'primeng/api';
import { Subject, catchError, of, switchMap } from 'rxjs';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { DonutChartComponent } from '../../shared/charts/donut-chart/donut-chart.component';
import {
  ProgressBoardService,
  Employee,
  ProgressBoardData,
  CurrentPerformance,
} from './progress-board.service';
import { AuthService, User } from '../auth/services/auth.service';

const MANAGEMENT_ROLES = ['admin', 'supervisor'];
const EMPLOYEE_ROLES = ['customer_service', 'sales', 'technical_support'];

function isEmployeeProgressUser(user: User | null): boolean {
  if (!user) return false;

  const roles = user.roles ?? [];
  if (
    MANAGEMENT_ROLES.includes(user.role ?? '') ||
    roles.some((role) => MANAGEMENT_ROLES.includes(role))
  ) {
    return false;
  }

  if (user.interface_type) return user.interface_type === 'employee';
  return EMPLOYEE_ROLES.includes(user.role ?? '') || roles.some((role) => EMPLOYEE_ROLES.includes(role));
}

@Component({
  selector: 'app-progress-board',
  imports: [CommonModule, FormsModule, DatePickerModule, PageHeaderComponent, DonutChartComponent],
  templateUrl: './progress-board.html',
  styleUrl: './progress-board.scss',
})
export class ProgressBoard implements OnInit {
  readonly blankAvatar = 'assets/images/blank-pfp.png';

  private readonly progressBoardService = inject(ProgressBoardService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly authService = inject(AuthService);
  readonly isEmployeeBoard = isEmployeeProgressUser(this.authService.getCurrentUser());

  home: MenuItem = { label: 'لوحة التحكم', routerLink: '/' };
  breadcrumbItems: MenuItem[] = [{ label: 'لوحة التقدم', routerLink: '/progress-board' }];

  // Podium slots in display order: [2nd, 1st, 3rd]. A slot is undefined when nobody holds it.
  topThree = signal<(Employee | undefined)[]>([]);
  rankedEmployees = signal<Employee[]>([]);
  description = signal<string>('');
  isLoading = signal<boolean>(true);
  error = signal<string | null>(null);
  currentPerformance = signal<CurrentPerformance | null>(null);
  taskCompletionChartData = computed(() => {
    const performance = this.currentPerformance();
    if (!performance) return [];

    const totalTasks = Math.max(0, performance.total_tasks_count);
    const completedTasks = Math.min(Math.max(0, performance.completed_tasks_count), totalTasks);

    if (totalTasks === 0) {
      return [{ value: 1, name: 'لا توجد مهام', color: '#E2E8F0' }];
    }

    return [
      { value: completedTasks, name: 'مكتملة', color: '#10A922' },
      { value: totalTasks - completedTasks, name: 'متبقية', color: '#E2E8F0' },
    ];
  });

  // Monthly filter
  readonly today = new Date();
  selectedMonth = signal<Date | null>(null);
  periodLabel = signal<string>('');

  hasPodium = computed(() => this.topThree().some((e) => !!e));

  // "YYYY-MM", or null to let the backend use the current month
  private readonly period$ = new Subject<string | null>();

  ngOnInit(): void {
    this.period$
      .pipe(
        // switchMap cancels the previous request if the month changes quickly
        switchMap((period) => {
          this.isLoading.set(true);
          this.error.set(null);

          const request$ = this.isEmployeeBoard
            ? this.progressBoardService.getEmployeeProgress(period)
            : this.progressBoardService.getProgressBoard(period);

          return request$.pipe(
            catchError((err) => {
              console.error('Failed to load progress board:', err);
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((response) => {
        this.isLoading.set(false);

        if (!response || !response.success || !response.data) {
          this.topThree.set([]);
          this.rankedEmployees.set([]);
          this.currentPerformance.set(null);
          this.error.set('تعذر تحميل بيانات لوحة التقدم');
          return;
        }

        this.applyData(response.data);
      });

    // First load: current month (no period sent)
    this.period$.next(null);
  }

  onMonthChange(date: Date | null): void {
    this.selectedMonth.set(date);
    this.period$.next(date ? this.toPeriod(date) : null);
  }

  avatarSource(avatar: string | null): string {
    return avatar?.trim() || this.blankAvatar;
  }

  onAvatarError(event: Event): void {
    const image = event.target;
    if (
      image instanceof HTMLImageElement &&
      image.getAttribute('src') !== this.blankAvatar
    ) {
      image.src = this.blankAvatar;
    }
  }

  private applyData(data: ProgressBoardData): void {
    const topPerformers = Array.isArray(data.top_performers) ? data.top_performers : [];
    const top = topPerformers.slice(0, 3);
    const otherEmployees = Array.isArray(data.other_employees)
      ? data.other_employees
      : Array.isArray(data.leaderboard)
        ? data.leaderboard.filter((employee) => !top.some((performer) => performer.id === employee.id))
        : [];

    // Podium order: rank 2, rank 1, rank 3. Missing ranks stay undefined so positions don't shift.
    this.topThree.set([top[1], top[0], top[2]]);
    this.rankedEmployees.set(otherEmployees);
    this.description.set(data.description);
    this.currentPerformance.set(data.current_performance ?? null);

    this.periodLabel.set(data.period?.label ?? data.period_label ?? '');
    this.selectedMonth.set(new Date(data.selected_year, data.selected_month - 1, 1));
  }

  private toPeriod(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${date.getFullYear()}-${month}`;
  }
}