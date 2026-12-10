import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { routes } from '../../app.routes';
import { Welcome } from './welcome';

describe('Welcome', () => {
  let fixture: ComponentFixture<Welcome>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Welcome],
      providers: [provideRouter(routes)],
    }).compileComponents();

    fixture = TestBed.createComponent(Welcome);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('offers navigation to login and account registration', () => {
    const links = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>(
        '.welcome-actions a',
      ),
    );

    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/login',
      '/register',
    ]);
  });

  it('shows the animated GameShelf wordmark', () => {
    const title = (fixture.nativeElement as HTMLElement).querySelector('.game-title');

    expect(title?.textContent?.replace(/\s+/g, '')).toBe('GAMESHELF');
    expect(title?.getAttribute('aria-label')).toBe('GameShelf');
  });

  it('uses the welcome screen as the root route', () => {
    expect(routes.find((route) => route.path === '')?.redirectTo).toBe('welcome');
  });
});
