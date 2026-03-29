import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators
} from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule],
  templateUrl: './auth.component.html',
  styleUrls: ['./auth.component.css']
})
export class AuthComponent {
  private authService = inject(AuthService);
  private router = inject(Router);
  private formBuilder = inject(FormBuilder);

  isLogin = signal(true);
  isReset = signal(false);
  otpSent = signal(false);
  otpVerified = signal(false);
  notification = signal<{ msg: string; type: 'success' | 'error' } | null>(null);
  passwordStrength = signal('');
  strengthPercent = signal(0);
  profilePreview = signal('');
  isUploadingProfilePic = signal(false);

  generatedOtp = '';
  showLoginPassword = false;
  showRegisterPassword = false;
  showResetPassword = false;

  readonly loginForm = this.formBuilder.nonNullable.group({
    identifier: ['', [Validators.required, this.loginIdentifierValidator()]],
    password: ['', Validators.required]
  });

  readonly registerForm = this.formBuilder.nonNullable.group({
    firstName: ['', [Validators.required, this.alphaValidator()]],
    lastName: ['X'],
    username: ['', [Validators.required, Validators.pattern(/^[a-zA-Z0-9._]+$/)]],
    empId: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    dob: ['', Validators.required],
    gender: ['', Validators.required],
    contactNumber: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
    profilePic: [''],
    role: ['EMPLOYEE'],
    location: [''],
    password: ['', [Validators.required, Validators.minLength(9)]]
  });

  resetData = {
    email: '',
    otp: '',
    newPassword: ''
  };

  toggleForm(): void {
    this.isLogin.set(!this.isLogin());
    this.isReset.set(false);
    this.resetAll();
  }

  showReset(): void {
    this.isReset.set(true);
    this.isLogin.set(false);
    this.resetAll();
  }

  togglePassword(mode: 'login' | 'register' | 'reset'): void {
    if (mode === 'login') {
      this.showLoginPassword = !this.showLoginPassword;
      return;
    }

    if (mode === 'register') {
      this.showRegisterPassword = !this.showRegisterPassword;
      return;
    }

    this.showResetPassword = !this.showResetPassword;
  }

  resetAll(): void {
    this.otpSent.set(false);
    this.otpVerified.set(false);
    this.generatedOtp = '';
    this.profilePreview.set('');
    this.isUploadingProfilePic.set(false);
    this.showLoginPassword = false;
    this.showRegisterPassword = false;
    this.showResetPassword = false;
    this.resetData = { email: '', otp: '', newPassword: '' };
    this.loginForm.reset({ identifier: '', password: '' });
    this.registerForm.reset({
      firstName: '',
      lastName: '',
      username: '',
      empId: '',
      email: '',
      dob: '',
      gender: '',
      contactNumber: '',
      profilePic: '',
      role: 'EMPLOYEE',
      location: '',
      password: ''
    });
    this.checkPasswordStrength();
  }

  checkPasswordStrength(): void {
    const pass = this.registerForm.controls.password.value;
    if (!pass) {
      this.passwordStrength.set('');
      this.strengthPercent.set(0);
    } else if (pass.length < 6) {
      this.passwordStrength.set('Weak');
      this.strengthPercent.set(33);
    } else if (pass.length < 9) {
      this.passwordStrength.set('Medium');
      this.strengthPercent.set(66);
    } else {
      this.passwordStrength.set('Strong');
      this.strengthPercent.set(100);
    }
  }

  shouldShowError(controlName: string, form: 'login' | 'register'): boolean {
    const control = form === 'login'
      ? this.loginForm.get(controlName)
      : this.registerForm.get(controlName);

    return Boolean(control && control.invalid && (control.touched || control.dirty));
  }

  getErrorMessage(controlName: string, form: 'login' | 'register'): string {
    const control = form === 'login'
      ? this.loginForm.get(controlName)
      : this.registerForm.get(controlName);

    if (!control?.errors) {
      return '';
    }

    if (control.errors['required']) {
      return 'This field is required';
    }

    if (control.errors['invalidCharacters']) {
      return 'Invalid characters not allowed';
    }

    if (control.errors['email']) {
      return 'Enter a valid email address';
    }

    if (control.errors['pattern'] && controlName === 'contactNumber') {
      return 'Enter a valid 10-digit phone number';
    }

    if (control.errors['pattern']) {
      return 'Invalid characters not allowed';
    }

    if (control.errors['minlength']) {
      return 'Minimum 9 characters required';
    }

    return 'Invalid value';
  }

  onProfilePicSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      this.registerForm.controls.profilePic.setErrors({ invalidCharacters: true });
      return;
    }

    this.profilePreview.set(URL.createObjectURL(file));
    this.registerForm.controls.profilePic.setValue('');
    this.isUploadingProfilePic.set(true);

    this.authService.uploadProfileImage(file).subscribe({
      next: ({ url }) => {
        this.registerForm.controls.profilePic.setValue(url);
        this.registerForm.controls.profilePic.updateValueAndValidity();
        this.isUploadingProfilePic.set(false);
      },
      error: (error) => {
        this.registerForm.controls.profilePic.setErrors({
          uploadFailed: error?.error?.message || 'Profile image upload failed'
        });
        this.isUploadingProfilePic.set(false);
      }
    });
  }

  submitLogin(): void {
    if (this.loginForm.invalid) {
      return;
    }

    const payload = this.loginForm.getRawValue();
    this.authService.login({
      identifier: payload.identifier.trim(),
      username: payload.identifier.trim(),
      email: payload.identifier.trim(),
      password: payload.password
    }).subscribe({
      next: (res: any) => {
        this.notify('Login successful', 'success');
        const target = res.role?.toLowerCase() || 'employee';
        setTimeout(() => this.router.navigate([`/${target}`]), 1200);
      },
      error: (err) => this.notify(err?.error?.message || 'Invalid credentials', 'error')
    });
  }

  submitRegister(): void {
    if (this.registerForm.invalid || this.isUploadingProfilePic()) {
      return;
    }

    const payload = this.registerForm.getRawValue();
    this.authService.register(payload).subscribe({
      next: () => {
        this.notify('Account created successfully!', 'success');
        this.isLogin.set(true);
        this.resetAll();
      },
      error: (err) => this.notify(err?.error?.message || 'Registration failed', 'error')
    });
  }

  sendOtp(): void {
    if (!this.resetData.email.includes('@')) {
      this.notify('Enter valid email', 'error');
      return;
    }

    this.generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
    alert(`OTP (Demo): ${this.generatedOtp}`);
    this.otpSent.set(true);
  }

  verifyOtp(): void {
    if (this.resetData.otp === this.generatedOtp) {
      this.otpVerified.set(true);
      this.notify('OTP verified successfully', 'success');
    } else {
      this.notify('Invalid OTP', 'error');
    }
  }

  resetPassword(): void {
    if (this.resetData.newPassword.length < 6) {
      this.notify('Password must be at least 6 characters', 'error');
      return;
    }

    this.notify('Password updated successfully! (Demo)', 'success');
    this.isLogin.set(true);
    this.isReset.set(false);
    this.resetAll();
  }

  notify(msg: string, type: 'success' | 'error'): void {
    this.notification.set({ msg, type });
    setTimeout(() => this.notification.set(null), 3000);
  }

  private alphaValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = String(control.value ?? '').trim();
      if (!value) {
        return null;
      }

      return /^[A-Za-z]+$/.test(value) ? null : { invalidCharacters: true };
    };
  }

  private loginIdentifierValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = String(control.value ?? '').trim();
      if (!value) {
        return null;
      }

      if (value.includes('@')) {
        return Validators.email(control);
      }

      return /^[a-zA-Z0-9._]+$/.test(value) ? null : { invalidCharacters: true };
    };
  }
}
