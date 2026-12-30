import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from './app.config';
import { DEMO_USER } from './core/auth/auth.mock-data';
import { AuthService } from './core/auth/auth.service';

describe('Application routes', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.configureTestingModule({ providers: appConfig.providers });
  });

  it.each([
    ['/', '/login', 'Boas-vindas de volta'],
    ['/unknown', '/login', 'Boas-vindas de volta'],
    ['/login', '/login', 'Boas-vindas de volta'],
    ['/forgot-password', '/forgot-password', 'Esqueceu a senha?'],
    ['/sign-up', '/sign-up', 'Crie sua conta'],
    ['/home', '/login', 'Boas-vindas de volta'],
    ['/history/demo-1', '/login', 'Boas-vindas de volta'],
    ['/onboarding/1', '/login', 'Boas-vindas de volta'],
  ])('without login, %s should open %s', async (url, finalUrl, heading) => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    expect(TestBed.inject(Router).url).toBe(finalUrl);
    expect(harness.fixture.nativeElement.querySelector('h1')?.textContent).toBe(heading);
  });

  it.each([
    ['/', '/onboarding/1', 'Qual distância você corre hoje com conforto?'],
    ['/home', '/home', 'Olá, Alex Demo'],
    ['/run', '/run', 'Corrida com GPS'],
    ['/history', '/history', 'Histórico'],
    ['/evolution', '/evolution', 'Evolução'],
    ['/profile', '/profile', 'Perfil'],
    ['/account', '/profile', 'Perfil'],
    ['/complete-profile', '/complete-profile', 'Completar perfil'],
    ['/goal', '/onboarding/1', 'Qual distância você corre hoje com conforto?'],
    ['/onboarding', '/onboarding/1', 'Qual distância você corre hoje com conforto?'],
    ['/onboarding/3', '/onboarding/1', 'Qual distância você corre hoje com conforto?'],
    ['/onboarding/summary', '/onboarding/1', 'Qual distância você corre hoje com conforto?'],
    ['/onboarding/9', '/onboarding/1', 'Qual distância você corre hoje com conforto?'],
  ])('with login, %s should open %s', async (url, finalUrl, heading) => {
    TestBed.inject(AuthService).enterDemo();
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    expect(TestBed.inject(Router).url).toBe(finalUrl);
    expect(harness.fixture.nativeElement.querySelector('h1')?.textContent).toBe(heading);
  });

  it('should open the demonstration in one tap, without questions', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/login');
    const root = harness.fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('.demo')?.click();
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/home'));
    expect(TestBed.inject(AuthService).user()).toEqual(DEMO_USER);
  });

  it.each([
    ['/forgot-password', '/login'],
    ['/sign-up', '/login'],
    ['/run', '/home'],
    ['/history', '/home'],
    ['/history/demo-1', '/history'],
    ['/evolution', '/home'],
    ['/profile', '/home'],
    ['/complete-profile', '/profile'],
    ['/onboarding', '/login'],
  ])('Back on %s should open %s', async (url, parentUrl) => {
    TestBed.inject(AuthService).enterDemo();
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    const root = harness.fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLAnchorElement>('.back-link')?.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe(parentUrl);
  });
});
