import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  AuthenticatedUser,
  CsrfTokenResponse,
  LegacyEmailRequest,
  LoginRequest,
  RegisterRequest,
  ResendVerificationRequest,
} from '../models/auth.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/auth`;

  readonly currentUser = signal<AuthenticatedUser | null>(null);
  readonly isAuthenticated = signal(false);
  readonly ready = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly needsVerification = signal(false);

  private csrfHeaderName = 'X-XSRF-TOKEN';
  private csrfTokenValue: string | null = null;

  async initialize(): Promise<void> {
    try {
      await this.refreshCsrfToken();
      const user = await firstValueFrom(
        this.http.get<AuthenticatedUser>(`${this.apiUrl}/me`),
      );
      this.setCurrentUser(user);
    } catch (error) {
      this.setCurrentUser(null);
      if (!(error instanceof HttpErrorResponse && error.status === 401)) {
        this.errorMessage.set('Could not connect to GameShelf. Check that the backend is running.');
      }
    } finally {
      this.ready.set(true);
    }
  }

  async login(credentials: LoginRequest): Promise<boolean> {
    this.errorMessage.set('');
    this.successMessage.set('');
    this.needsVerification.set(false);

    try {
      await this.refreshCsrfToken();
      const user = await firstValueFrom(
        this.http.post<AuthenticatedUser>(`${this.apiUrl}/login`, credentials),
      );
      await this.refreshCsrfToken();
      this.setCurrentUser(user);
      return true;
    } catch (error) {
      this.setCurrentUser(null);
      if (error instanceof HttpErrorResponse && error.status === 403) {
        this.needsVerification.set(true);
        this.errorMessage.set('Confirm your email address before signing in.');
      } else if (error instanceof HttpErrorResponse && error.status === 401) {
        this.errorMessage.set('The username or password is incorrect.');
      } else {
        this.errorMessage.set('Could not sign in. Check that the backend is running and try again.');
      }
      return false;
    }
  }

  async register(credentials: RegisterRequest): Promise<boolean> {
    this.errorMessage.set('');
    this.successMessage.set('');

    try {
      await this.refreshCsrfToken();
      await firstValueFrom(
        this.http.post<void>(`${this.apiUrl}/register`, credentials),
      );
      this.successMessage.set(
        `We sent a confirmation link to ${credentials.email}. Confirm your email before signing in.`,
      );
      return true;
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 409) {
        this.errorMessage.set('That username or email is already in use.');
      } else if (error instanceof HttpErrorResponse && error.status === 400) {
        this.errorMessage.set('Check the username and password requirements and try again.');
      } else if (error instanceof HttpErrorResponse && error.status === 503) {
        this.errorMessage.set('Email delivery is unavailable. Please try again later.');
      } else {
        this.errorMessage.set('Could not create your account. Check that the backend is running.');
      }
      return false;
    }
  }

  async resendVerification(request: ResendVerificationRequest): Promise<boolean> {
    this.errorMessage.set('');
    this.successMessage.set('');

    try {
      await this.refreshCsrfToken();
      await firstValueFrom(
        this.http.post<void>(`${this.apiUrl}/verification/resend`, request),
      );
      this.successMessage.set(
        'If that address belongs to an unverified account, a new link will arrive shortly.',
      );
      return true;
    } catch {
      this.errorMessage.set('Could not request a new link. Please try again later.');
      return false;
    }
  }

  async verifyEmail(token: string): Promise<boolean> {
    this.errorMessage.set('');
    this.successMessage.set('');

    try {
      await this.refreshCsrfToken();
      await firstValueFrom(
        this.http.post<void>(`${this.apiUrl}/verify-email`, { token }),
      );
      this.successMessage.set('Your email is confirmed. You can now sign in.');
      return true;
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 400) {
        this.errorMessage.set('This confirmation link is invalid or has expired.');
      } else {
        this.errorMessage.set('Could not confirm your email. Please try again later.');
      }
      return false;
    }
  }

  async addEmailToLegacyAccount(request: LegacyEmailRequest): Promise<boolean> {
    this.errorMessage.set('');
    this.successMessage.set('');

    try {
      await this.refreshCsrfToken();
      await firstValueFrom(
        this.http.post<void>(`${this.apiUrl}/legacy-email`, request),
      );
      this.successMessage.set(
        'If the account details are eligible, a confirmation link will be sent to that address.',
      );
      return true;
    } catch {
      this.errorMessage.set('Could not submit the request. Check the information and try again.');
      return false;
    }
  }

  async logout(): Promise<boolean> {
    this.errorMessage.set('');

    try {
      if (this.csrfTokenValue === null) {
        await this.refreshCsrfToken();
      }
      await firstValueFrom(this.http.post<void>(`${this.apiUrl}/logout`, {}));
      this.setCurrentUser(null);
      this.csrfTokenValue = null;
      return true;
    } catch {
      this.errorMessage.set('Could not sign out. Please try again.');
      return false;
    }
  }

  getCsrfHeader(): { name: string; value: string } | null {
    return this.csrfTokenValue === null
      ? null
      : { name: this.csrfHeaderName, value: this.csrfTokenValue };
  }

  private async refreshCsrfToken(): Promise<void> {
    const csrf = await firstValueFrom(
      this.http.get<CsrfTokenResponse>(`${this.apiUrl}/csrf`),
    );
    this.csrfHeaderName = csrf.headerName;
    this.csrfTokenValue = csrf.token;
  }

  private setCurrentUser(user: AuthenticatedUser | null): void {
    this.currentUser.set(user);
    this.isAuthenticated.set(user !== null);
  }
}
