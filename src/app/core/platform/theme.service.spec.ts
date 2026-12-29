import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from '../../app.config';

describe('Theme', () => {
  const theme = () => document.documentElement.dataset['theme'];

  async function start(url: string): Promise<HTMLElement> {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: appConfig.providers });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    return harness.fixture.nativeElement;
  }

  const button = (root: HTMLElement) =>
    root.querySelector<HTMLButtonElement>('app-theme-toggle button')!;

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('should follow the device until the user chooses', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    await start('/login');
    expect(theme()).toBe('dark');
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    await start('/login');
    expect(theme()).toBe('light');
  });

  it('should switch and keep the choice after a reload', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    let root = await start('/login');
    expect(button(root).getAttribute('aria-label')).toBe('Usar modo escuro');
    button(root).click();
    expect(theme()).toBe('dark');
    root = await start('/home');
    expect(theme()).toBe('dark');
    expect(button(root).getAttribute('aria-label')).toBe('Usar modo claro');
    button(root).click();
    expect(theme()).toBe('light');
  });

  it.each([
    '/login',
    '/sign-up',
    '/forgot-password',
    '/onboarding/1',
    '/home',
    '/run',
    '/history',
    '/history/demo-1',
    '/evolution',
    '/profile',
    '/complete-profile',
  ])('should offer one theme button on %s', async (url) => {
    const root = await start(url);
    expect(root.querySelectorAll('app-theme-toggle button')).toHaveLength(1);
  });
});
