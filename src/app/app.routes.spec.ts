import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { AuthService } from './core/auth/auth.service';

const demo = { email: 'demo@sportfication.test', password: 'Demo1234' };

describe('Application routes', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });

  async function expectPage(url: string, finalUrl: string, heading: string): Promise<void> {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    expect(TestBed.inject(Router).url).toBe(finalUrl);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe(heading);
  }

  it.each([
    ['/login', '/login', 'Welcome back'],
    ['/forgot-password', '/forgot-password', 'Forgot your password?'],
    ['/sign-up', '/sign-up', 'Join Sportfication'],
    ['/home', '/login', 'Welcome back'],
    ['/account', '/login', 'Welcome back'],
    ['/', '/login', 'Welcome back'],
    ['/unknown', '/login', 'Welcome back'],
  ])('signed out: %s should open %s', expectPage);

  it.each([
    ['/home', '/home', 'Your next chapter starts here.'],
    ['/account', '/account', 'Your account'],
    ['/login', '/home', 'Your next chapter starts here.'],
    ['/forgot-password', '/home', 'Your next chapter starts here.'],
    ['/sign-up', '/home', 'Your next chapter starts here.'],
    ['/', '/home', 'Your next chapter starts here.'],
  ])('signed in: %s should open %s', async (url, finalUrl, heading) => {
    await TestBed.inject(AuthService).login(demo);
    await expectPage(url, finalUrl, heading);
  });

  it.each([
    ['/forgot-password', '/login', false],
    ['/sign-up', '/login', false],
    ['/account', '/home', true],
  ])('Back on %s should open %s', async (url, parentUrl, signedIn) => {
    if (signedIn) await TestBed.inject(AuthService).login(demo);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    harness.routeNativeElement?.querySelector<HTMLAnchorElement>('.back-link')?.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe(parentUrl);
  });
});
