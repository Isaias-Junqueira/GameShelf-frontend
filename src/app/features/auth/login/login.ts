import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-login',
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class Login implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly submitting = signal(false);
  readonly showPassword = signal(false);
  readonly isRegister = signal(false);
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
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(12), Validators.maxLength(72)],
    }),
    confirmPassword: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  ngOnInit(): void {
    this.route.data.pipe(takeUntilDestroyed()).subscribe((data) => {
      this.isRegister.set(data['mode'] === 'register');
      this.auth.errorMessage.set('');
      this.passwordMismatch.set(false);
    });
  }

  get errorMessage(): string {
    return this.auth.errorMessage();
  }

  async submit(): Promise<void> {
    const form = this.isRegister() ? this.registerForm : this.loginForm;
    if (form.invalid || this.submitting()) {
      form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    let signedIn: boolean;
    if (this.isRegister()) {
      const { username, password, confirmPassword } = this.registerForm.getRawValue();
      this.passwordMismatch.set(password !== confirmPassword);
      signedIn = password === confirmPassword
        ? await this.auth.register({ username, password })
        : false;
      if (password !== confirmPassword) {
        this.auth.errorMessage.set('');
      }
    } else {
      signedIn = await this.auth.login(this.loginForm.getRawValue());
    }
    this.submitting.set(false);

    if (signedIn) {
      await this.router.navigateByUrl('/studios');
    }
  }

  clearPasswordMismatch(): void {
    this.passwordMismatch.set(false);
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
  }
}
