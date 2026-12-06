import { Component, signal, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { Sidebar } from './core/components/sidebar/sidebar';
import { Header } from './core/components/header/header';
import { filter } from 'rxjs';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { ContextMenuComponent } from './dashboard/shared/components/context-menu/context-menu.component';
import { AuthService } from './dashboard/pages/auth/services/auth.service';
import { SessionTerminationDialog } from './core/components/session-termination-dialog/session-termination-dialog';

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    Sidebar,
    Header,
    ToastModule,
    ContextMenuComponent,
    SessionTerminationDialog,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly title = signal('sharara-project');
  private router = inject(Router);
  protected isAuthRoute = signal(false);
  protected isMobileSidebarOpen = signal(false);
  private readonly authService = inject(AuthService);
  openMenu = signal(false);
  user = toSignal(this.authService.currentUser$, {
    initialValue: this.authService.getCurrentUser(),
  });
  avatarSrc = computed(() => {
    const u = this.user();
    return u?.avatar_url || 'assets/testing/avatar.png';
  });

  constructor(private messageService: MessageService) {
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
      this.isAuthRoute.set(this.router.url.includes('/auth'));
      this.isMobileSidebarOpen.set(false);
    });
    // Check initial route
    this.isAuthRoute.set(this.router.url.includes('/auth'));
  }

  protected openMobileSidebar(): void {
    this.isMobileSidebarOpen.set(true);
  }

  protected closeMobileSidebar(): void {
    this.isMobileSidebarOpen.set(false);
  }

  toggleMenu(): void {
    this.openMenu.set(!this.openMenu());
  }

  logout(): void {
    this.authService.logout();
  }
}
