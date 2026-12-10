import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, signal } from '@angular/core';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { Login } from './login';

@Component({
  standalone: true,
  template: '',
})
class StudiosStub {}

describe('Login', () => {
  let fixture: ComponentFixture<Login>;
  let auth: {
    errorMessage: ReturnType<typeof signal<string>>;
    successMessage: ReturnType<typeof signal<string>>;
    needsVerification: ReturnType<typeof signal<boolean>>;
    login: ReturnType<typeof vi.fn>;
    register: ReturnType<typeof vi.fn>;
    resendVerification: ReturnType<typeof vi.fn>;
    addEmailToLegacyAccount: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    auth = {
      errorMessage: signal(''),
      successMessage: signal(''),
      needsVerification: signal(false),
      login: vi.fn().mockResolvedValue(false),
      register: vi.fn().mockResolvedValue(false),
      resendVerification: vi.fn().mockResolvedValue(false),
      addEmailToLegacyAccount: vi.fn().mockResolvedValue(false),
    };

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([{ path: 'studios', component: StudiosStub }]),
        { provide: ActivatedRoute, useValue: { data: of({ mode: 'login' }) } },
        { provide: AuthService, useValue: auth },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('renders username, password, and a working sign-in form', () => {
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector('#username')).not.toBeNull();
    expect(page.querySelector('#password')).not.toBeNull();
    expect(page.querySelector('form button[type="submit"]')?.textContent?.trim())
      .toBe('Sign in');
  });

  it('provides a path to registration from sign in', () => {
    const registerLink = (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLAnchorElement>('.auth-tabs a[href="/register"]');

    expect(registerLink).not.toBeNull();
    expect(registerLink?.textContent?.trim()).toBe('Create account');
  });

  it('navigates to the studios app after a successful login', async () => {
    auth.login.mockResolvedValue(true);
    fixture.componentInstance.loginForm.setValue({
      username: 'demo',
      password: 'valid-demo-password',
    });

    await fixture.componentInstance.submit();

    expect(auth.login).toHaveBeenCalledWith({
      username: 'demo',
      password: 'valid-demo-password',
    });
    expect(TestBed.inject(Router).url).toBe('/studios');
  });
});
