import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  readonly auth = inject(AuthService);
  readonly loggingOut = signal(false);

  private readonly router = inject(Router);

  async logout(): Promise<void> {
    this.loggingOut.set(true);
    const signedOut = await this.auth.logout();
    this.loggingOut.set(false);

    if (signedOut) {
      await this.router.navigateByUrl('/login');
    }
  }
}
