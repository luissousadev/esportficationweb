import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';

describe('Application routes', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter(routes)] }));

  it.each([
    ['/home', 'Your next chapter starts here.'],
    ['/account', 'Your account'],
    ['/login', 'Welcome back'],
    ['/forgot-password', 'Forgot your password?'],
    ['/sign-up', 'Join Sportfication'],
    ['/', 'Your next chapter starts here.'],
    ['/unknown', 'Your next chapter starts here.'],
  ])('should render %s', async (url, heading) => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe(heading);
  });
});
