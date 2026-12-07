import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  imports: [RouterLink],
  selector: 'app-verify-email',
  styleUrl: '../login/login.scss',
  templateUrl: './verify-email.html',
})
export class VerifyEmail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  readonly auth = inject(AuthService);

  readonly token = signal('');
  readonly submitting = signal(false);

  ngOnInit(): void {
    this.auth.errorMessage.set('');
    this.auth.successMessage.set('');
    this.token.set(this.route.snapshot.queryParamMap.get('token') ?? '');
    if (!this.token()) {
      this.auth.errorMessage.set('This confirmation link is missing its token.');
    }
  }

  async confirm(): Promise<void> {
    if (!this.token() || this.submitting()) {
      return;
    }

    this.submitting.set(true);
    try {
      await this.auth.verifyEmail(this.token());
    } finally {
      this.submitting.set(false);
    }
  }
}
