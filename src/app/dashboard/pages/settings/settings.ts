import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormGroup, FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { MenuItem } from 'primeng/api';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SharedSelectComponent } from '../../shared/components/shared-select/shared-select.component';
import { SharedTextInputComponent } from '../../shared/components/shared-text-input/shared-text-input.component';
import { ToastService } from '../../shared/services/toast.service';
import { AuthService } from '../auth/services/auth.service';
import { ProfileService } from './services/profile.service';
import { UpdateProfilePayload, UserProfile } from './models/profile.model';

interface SelectOption {
  label: string;
  value: string;
}

const DEFAULT_AVATAR = 'assets/testing/avatar.png';
const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB

const GOVERNORATES = [
  'القاهرة',
  'الجيزة',
  'الإسكندرية',
  'القليوبية',
  'الشرقية',
  'الدقهلية',
  'البحيرة',
  'المنوفية',
  'الغربية',
  'كفر الشيخ',
  'دمياط',
  'بورسعيد',
  'الإسماعيلية',
  'السويس',
  'شمال سيناء',
  'جنوب سيناء',
  'الفيوم',
  'بني سويف',
  'المنيا',
  'أسيوط',
  'سوهاج',
  'قنا',
  'الأقصر',
  'أسوان',
  'البحر الأحمر',
  'الوادي الجديد',
  'مطروح',
];

@Component({
  selector: 'app-settings',
  imports: [
    PageHeaderComponent,
    SharedTextInputComponent,
    SharedSelectComponent,
    ReactiveFormsModule,
    ToggleSwitchModule,
    CommonModule,
  ],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class Settings implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly profileService = inject(ProfileService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  home: MenuItem = { label: 'لوحة التحكم', routerLink: '/home' };
  breadcrumbItems: MenuItem[] = [{ label: 'الإعدادات' }];

  userForm!: FormGroup;

  profile = signal<UserProfile | null>(null);
  isLoading = signal(true);
  loadError = signal(false);
  isSaving = signal(false);

  // New photo picked by the user (null = unchanged)
  avatarPreview = signal<string | null>(null);
  private newAvatar: File | null = null;

  readonly defaultAvatar = DEFAULT_AVATAR;

  roleOptions: SelectOption[] = [];
  governorateOptions: SelectOption[] = GOVERNORATES.map((name) => ({ label: name, value: name }));

  ngOnInit(): void {
    this.userForm = this.fb.group({
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', Validators.required],
      branch: [''],
      // The role cannot be changed through PUT /profile, so it is shown read-only
      role: [{ value: '', disabled: true }],
      governorate: [''],
      city: [''],
      postalCode: [''],
    });

    this.loadProfile();
  }

  get hasChanges(): boolean {
    return this.userForm.dirty || this.newAvatar !== null;
  }

  // ---------- Load ----------
  loadProfile(): void {
    this.isLoading.set(true);
    this.loadError.set(false);

    this.profileService
      .getProfile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (user) => {
          this.applyProfile(user);
          this.isLoading.set(false);
        },
        error: (err) => {
          console.error('Failed to load profile', err);
          this.isLoading.set(false);
          this.loadError.set(true);
        },
      });
  }

  private applyProfile(user: UserProfile): void {
    this.profile.set(user);
    this.authService.updateCurrentUser(user);

    // A saved governorate that is not in the list would show a blank select, so add it
    if (user.governorate && !this.governorateOptions.some((o) => o.value === user.governorate)) {
      this.governorateOptions = [
        { label: user.governorate, value: user.governorate },
        ...this.governorateOptions,
      ];
    }
    this.roleOptions = [{ label: user.role_label || user.role, value: user.role }];

    this.userForm.reset({
      firstName: user.first_name ?? '',
      lastName: user.last_name ?? '',
      email: user.email ?? '',
      phone: user.phone ?? '',
      branch: user.branch_name ?? '',
      role: user.role,
      governorate: user.governorate ?? '',
      city: user.city ?? '',
      postalCode: user.postal_code ?? '',
    });

    this.avatarPreview.set(null);
    this.newAvatar = null;
  }

  // ---------- Photo ----------
  onAvatarSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // lets the same file be picked again later
    if (!file) return;

    const allowedAvatarTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedAvatarTypes.includes(file.type)) {
      this.toastService.error('ملف غير صالح', 'يرجى اختيار صورة');
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      this.toastService.error('حجم الصورة كبير', 'الحد الأقصى لحجم الصورة 2 ميجابايت');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      this.avatarPreview.set(dataUrl);
    };
    this.newAvatar = file;
    reader.readAsDataURL(file);
  }

  // ---------- Save / cancel ----------
  onSubmit(): void {
    if (this.userForm.invalid || this.isSaving() || !this.hasChanges) return;

    const v = this.userForm.getRawValue();
    const payload: UpdateProfilePayload = {
      first_name: v.firstName.trim(),
      last_name: v.lastName.trim(),
      email: v.email.trim(),
      phone: v.phone.trim(),
      branch_name: this.emptyToNull(v.branch),
      governorate: this.emptyToNull(v.governorate),
      city: this.emptyToNull(v.city),
      postal_code: this.emptyToNull(v.postalCode),
    };
    if (this.newAvatar) {
      payload.avatar = this.newAvatar;
    }

    this.isSaving.set(true);
    this.profileService
      .updateProfile(payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.toastService.success('تم الحفظ', 'تم تحديث بيانات الملف الشخصي بنجاح');
          // Reload so the screen shows exactly what the server stored (e.g. the new avatar_url)
          this.loadProfile();
        },
        error: (err) => {
          this.isSaving.set(false);
          this.toastService.error('فشل الحفظ', this.getErrorMessage(err));
        },
      });
  }

  onCancel(): void {
    const user = this.profile();
    if (user) {
      this.applyProfile(user);
    }
  }

  private emptyToNull(value: string | null | undefined): string | null {
    const trimmed = (value ?? '').trim();
    return trimmed === '' ? null : trimmed;
  }

  // Laravel validation errors: { message, errors: { field: [msg] } }
  private getErrorMessage(err: any): string {
    const fieldErrors = Object.values(err?.error?.errors ?? {}).flat() as string[];
    if (fieldErrors.length > 0) return fieldErrors.join(' ');
    return err?.error?.message || 'حدث خطأ، يرجى المحاولة مرة أخرى';
  }
}
