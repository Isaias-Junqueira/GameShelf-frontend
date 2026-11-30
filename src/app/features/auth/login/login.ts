import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-login',
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly submitting = signal(false);
  readonly showPassword = signal(false);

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

  get errorMessage(): string {
    return this.auth.errorMessage();
  }

  async submit(): Promise<void> {
    if (this.loginForm.invalid || this.submitting()) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    const signedIn = await this.auth.login(this.loginForm.getRawValue());
    this.submitting.set(false);

    if (signedIn) {
      await this.router.navigateByUrl('/studios');
    }
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
  }
}
