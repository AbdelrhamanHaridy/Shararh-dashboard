import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ProgressBarModule } from 'primeng/progressbar';
import { SharedTextInputComponent } from '../../../../shared/components/shared-text-input/shared-text-input.component';

@Component({
  selector: 'app-session-password-reset',
  imports: [CommonModule, ReactiveFormsModule, RouterLink, ProgressBarModule, SharedTextInputComponent],
  templateUrl: './session-password-reset.html',
  styleUrl: './session-password-reset.scss',
})
export class SessionPasswordReset {
  private readonly fb = inject(FormBuilder);

  private readonly passwordsMatchValidator = (control: AbstractControl): ValidationErrors | null => {
    const password = String(control.get('password')?.value ?? '');
    const confirmation = String(control.get('confirmPassword')?.value ?? '');
    return !confirmation || password === confirmation ? null : { passwordsMismatch: true };
  };

  readonly step = signal(1);
  readonly progress = computed(() => Math.round((this.step() / 3) * 100));
  readonly notice = signal<string | null>(null);

  readonly emailForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
  });
  readonly tokenForm: FormGroup = this.fb.group({
    reset_token: ['', Validators.required],
  });
  readonly passwordForm: FormGroup = this.fb.group(
    {
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required, Validators.minLength(8)]],
    },
    { validators: this.passwordsMatchValidator },
  );

  continueFromEmail(): void {
    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }

    this.notice.set('واجهة إرسال رمز التحقق غير مرتبطة بـ API حالياً.');
    this.step.set(2);
  }

  continueFromToken(): void {
    if (this.tokenForm.invalid) {
      this.tokenForm.markAllAsTouched();
      return;
    }

    this.notice.set(null);
    this.step.set(3);
  }

  submitPasswordReset(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.notice.set('لم يتم تغيير كلمة المرور؛ واجهة إعادة التعيين غير مرتبطة بـ API حالياً.');
  }

  backToEmail(): void {
    this.tokenForm.reset();
    this.notice.set(null);
    this.step.set(1);
  }

  backToToken(): void {
    this.passwordForm.reset();
    this.notice.set(null);
    this.step.set(2);
  }
}
