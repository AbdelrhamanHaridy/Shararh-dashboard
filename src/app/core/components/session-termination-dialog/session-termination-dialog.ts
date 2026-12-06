import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { DialogModule } from 'primeng/dialog';
import { SessionTerminationService } from '../../services/session-termination.service';

@Component({
  selector: 'app-session-termination-dialog',
  imports: [DialogModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './session-termination-dialog.html',
})
export class SessionTerminationDialog {
  private readonly router = inject(Router);
  private readonly sessionTerminationService = inject(SessionTerminationService);

  readonly notification = this.sessionTerminationService.notification;

  returnToStart(): void {
    this.sessionTerminationService.clearNotification();
    void this.router.navigate(['/auth/start-session']);
  }
}
