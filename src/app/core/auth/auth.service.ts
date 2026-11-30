import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AuthenticatedUser, CsrfTokenResponse, LoginRequest } from '../models/auth.model';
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
      if (error instanceof HttpErrorResponse && error.status === 401) {
        this.errorMessage.set('The username or password is incorrect.');
      } else {
        this.errorMessage.set('Could not sign in. Check that the backend is running and try again.');
      }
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
