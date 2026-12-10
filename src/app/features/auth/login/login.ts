import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  imports: [ReactiveFormsModule, RouterLink, RouterLinkActive],
  selector: 'app-login',
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class Login implements OnInit {
  readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly submitting = signal(false);
  readonly showPassword = signal(false);
  readonly isRegister = signal(false);
  readonly isLegacyEmail = signal(false);
  readonly passwordMismatch = signal(false);

  readonly loginForm = new FormGroup({
    username: new FormControl('demo', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(256)],
    }),
  });

  readonly registerForm = new FormGroup({
    username: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(30),
        Validators.pattern(/^[a-zA-Z0-9_-]+$/),
      ],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(254)],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(12), Validators.maxLength(72)],
    }),
    confirmPassword: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  readonly resendForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(254)],
    }),
  });

  readonly legacyEmailForm = new FormGroup({
    username: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(30),
        Validators.pattern(/^[a-zA-Z0-9_-]+$/),
      ],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(72)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(254)],
    }),
  });

  ngOnInit(): void {
    this.route.data.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((data) => {
      this.isRegister.set(data['mode'] === 'register');
      this.isLegacyEmail.set(data['mode'] === 'legacy-email');
      this.auth.errorMessage.set('');
      this.auth.successMessage.set('');
      this.auth.needsVerification.set(false);
      this.passwordMismatch.set(false);
    });
  }

  get errorMessage(): string {
    return this.auth.errorMessage();
  }

  async submit(): Promise<void> {
    const form = this.isLegacyEmail()
      ? this.legacyEmailForm
      : this.isRegister()
        ? this.registerForm
        : this.loginForm;
    if (form.invalid || this.submitting()) {
      form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    try {
      if (this.isLegacyEmail()) {
        await this.auth.addEmailToLegacyAccount(this.legacyEmailForm.getRawValue());
        return;
      }

      if (this.isRegister()) {
        const { username, email, password, confirmPassword } = this.registerForm.getRawValue();
        this.passwordMismatch.set(password !== confirmPassword);
        if (password !== confirmPassword) {
          return;
        }
        const registered = await this.auth.register({ username, email, password });
        if (registered) {
          this.resendForm.controls.email.setValue(email);
        }
        return;
      }

      const signedIn = await this.auth.login(this.loginForm.getRawValue());
      if (signedIn) {
        await this.router.navigateByUrl('/studios');
      }
    } finally {
      this.submitting.set(false);
    }
  }

  async resendVerification(): Promise<void> {
    if (this.resendForm.invalid || this.submitting()) {
      this.resendForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    try {
      await this.auth.resendVerification(this.resendForm.getRawValue());
    } finally {
      this.submitting.set(false);
    }
  }

  clearPasswordMismatch(): void {
    this.passwordMismatch.set(false);
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
  }
}
