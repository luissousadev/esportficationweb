import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from './app.config';
import { AuthService } from './core/auth/auth.service';
import { MilestoneService } from './core/milestones/milestone.service';
import { ProfileService, RunnerProfile } from './core/profile/profile.service';
import { DEMO_SCENARIO, DemoScenario } from './core/runs/demo-scenario';
import { DEMO_RUNS } from './core/runs/run.fixtures';
import { RunRepository } from './core/runs/run.repository';
import { RunStore } from './core/runs/run.store';

const PROFILE: RunnerProfile = {
  displayName: '',
  comfortDistance: '5-to-10',
  weeklyFrequency: 3,
  objective: 'pace',
  weeklyTarget: 3,
  showAchievements: true,
};

describe('Prototype flow', () => {
  let harness: RouterTestingHarness;

  /** Starts the app as after a page load. Browser storage is kept between calls. */
  async function start(scenario: DemoScenario = 'default', firstAccess = false): Promise<void> {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, { provide: DEMO_SCENARIO, useValue: scenario }],
    });
    const auth = TestBed.inject(AuthService);
    auth.enterDemo();
    const profiles = TestBed.inject(ProfileService);
    if (!firstAccess && !profiles.profile()) profiles.save(PROFILE);
    harness = await RouterTestingHarness.create();
  }

  const root = () => harness.fixture.nativeElement as HTMLElement;
  const text = () => (root().textContent ?? '').replace(/\s+/g, ' ');

  async function open(url: string): Promise<void> {
    await harness.navigateByUrl(url);
    await vi.waitFor(() => expect(TestBed.inject(RunStore).state()).not.toBe('loading'));
    await harness.fixture.whenStable();
  }

  async function click(label: string): Promise<void> {
    const target = [...root().querySelectorAll<HTMLElement>('a, button')].find(
      (element) => element.textContent?.trim() === label,
    );
    expect(target, label).toBeTruthy();
    target?.click();
    await harness.fixture.whenStable();
  }

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('should show 2/3, 67% and 1 run left on Home', async () => {
    await start();
    await open('/home');
    expect(text()).toContain('2/3');
    expect(text()).toContain('67%');
    expect(text()).toContain('Falta 1 corrida.');
    expect(text()).not.toContain('Primeira semana com a meta batida');
  });

  it('should list runs from newest to oldest and open one', async () => {
    await start();
    await open('/history');
    const links = [...root().querySelectorAll<HTMLAnchorElement>('li a')];
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/history/demo-3',
      '/history/demo-2',
      '/history/demo-1',
    ]);
    links[1].click();
    await harness.fixture.whenStable();
    expect(text()).toContain('8 km');
    expect(text()).toContain('5:42 min/km');
    expect(text()).toContain('Demonstração');
  });

  it('should never invent the distance of a run that was not completed', async () => {
    await start();
    await open('/history/demo-3');
    expect(text()).toContain('Não registrada');
    expect(text()).not.toContain('0 km');
  });

  it('should keep the history filters after opening a run', async () => {
    await start();
    await open('/history');
    TestBed.inject(RunStore).statusFilter.set('completed');
    await open('/history/demo-1');
    await click('Voltar');
    expect(TestBed.inject(Router).url).toBe('/history');
    expect(root().querySelectorAll('li a').length).toBe(2);
  });

  it('should show 2 runs, 13 km and the period on Evolution', async () => {
    await start();
    await open('/evolution');
    expect(text()).toContain('2 corridas completas');
    expect(text()).toContain('13 km no total');
    expect(text()).toContain('seg., 21/12 a dom., 27/12');
    expect(text()).toContain('Não há corridas completas na semana passada');
  });

  it('should celebrate the first goal week only once', async () => {
    await start('goal-reached');
    await open('/home');
    expect(text()).toContain('3/3');
    expect(text()).toContain('Não precisa fazer mais nada');
    expect(text()).toContain('Primeira semana com a meta batida');
    await open('/evolution');
    await open('/home');
    expect(text()).not.toContain('Primeira semana com a meta batida');

    await start('goal-reached');
    await open('/home');
    expect(text()).not.toContain('Primeira semana com a meta batida');
    expect(TestBed.inject(MilestoneService).isEarned()).toBe(true);
  });

  it('should keep the neutral version free of achievements', async () => {
    await start('goal-reached');
    const profiles = TestBed.inject(ProfileService);
    profiles.save({ ...profiles.profile()!, showAchievements: false });
    await open('/home');
    expect(text()).toContain('3/3');
    expect(text()).not.toContain('Primeira semana com a meta batida');
    await open('/evolution');
    expect(text()).not.toContain('Conquista pessoal');
  });

  it('should recover from a loading failure', async () => {
    await start('error');
    await open('/home');
    expect(text()).toContain('Não foi possível carregar suas corridas');
    await click('Tentar de novo');
    await vi.waitFor(() => expect(TestBed.inject(RunStore).state()).toBe('ready'));
    await harness.fixture.whenStable();
    expect(text()).toContain('2/3');
  });

  it('should count a duplicated run once', async () => {
    await start();
    vi.spyOn(TestBed.inject(RunRepository), 'list').mockResolvedValue([...DEMO_RUNS, ...DEMO_RUNS]);
    await open('/home');
    expect(text()).toContain('2/3');
  });

  it('should ask three questions, one per screen, and remember who the runner is', async () => {
    await start('default', true);
    await open('/home');
    expect(text()).toContain('Conte como você corre');
    await click('Responder agora');

    const url = () => TestBed.inject(Router).url;
    expect(text()).toContain('Pergunta 1 de 3');
    expect(root().querySelectorAll('.options button').length).toBe(4);
    await click('De 5 a 10 km');
    expect(url()).toBe('/onboarding/2');
    await click('2 vezes');
    expect(url()).toBe('/onboarding/3');

    await click('Voltar');
    expect(root().querySelector('[aria-pressed=true]')?.textContent?.trim()).toBe('2 vezes');
    await click('1 vez');
    await click('Melhorar meu ritmo');
    expect(url()).toBe('/onboarding/summary');
    expect(text()).toContain('Este é o seu ponto de partida');
    expect(TestBed.inject(ProfileService).profile()).toBeNull();

    await click('Começar');
    await vi.waitFor(() => expect(url()).toBe('/home'));
    await open('/home');
    expect(text()).toContain('2/3');
    expect(text()).toContain('Melhorar meu ritmo');
    expect(text()).toContain('Seu ritmo médio nesta semana: 5:37 min/km.');

    await start('default', true);
    expect(TestBed.inject(ProfileService).profile()).toEqual({ ...PROFILE, weeklyFrequency: 1 });
    await open('/profile');
    expect(text()).toContain('De 5 a 10 km');
  });

  it('should skip the questions after the first login', async () => {
    await start();
    await open('/login');
    root().querySelector<HTMLButtonElement>('button[type=submit]')?.click();
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/home'));
  });

  it.each([
    ['distance', 'Sua corrida mais longa nesta semana: 8 km.'],
    ['consistency', 'Corridas completas nesta semana: 2.'],
    ['race', 'Distância somada nesta semana: 13 km.'],
  ] as const)('should show what matters for the %s objective', async (objective, message) => {
    await start();
    TestBed.inject(ProfileService).save({ ...PROFILE, objective });
    await open('/home');
    expect(text()).toContain(message);
  });

  it('should never change the weekly goal when the questions are answered again', async () => {
    await start();
    const profiles = TestBed.inject(ProfileService);
    profiles.save({ ...PROFILE, weeklyTarget: 5 });
    profiles.answers.update((answers) => ({ ...answers, weeklyFrequency: 1 }));
    profiles.finishOnboarding();
    expect(profiles.profile()).toMatchObject({ weeklyFrequency: 1, weeklyTarget: 5 });
  });

  it('should not pass unfinished answers to another account', async () => {
    await start('default', true);
    const profiles = TestBed.inject(ProfileService);
    profiles.answers.set({ comfortDistance: 'over-21' });
    const auth = TestBed.inject(AuthService);
    auth.logout();
    await auth.signUp({ name: 'Sam', email: 'sam@example.test', password: 'Secret123' });
    expect(profiles.answers()).toEqual({});
  });

  it('should let a new account set its first goal', async () => {
    await start('default', true);
    const auth = TestBed.inject(AuthService);
    await auth.signUp({ name: 'Sam', email: 'sam@example.test', password: 'Secret123' });
    const profiles = TestBed.inject(ProfileService);
    profiles.answers.set({ comfortDistance: 'up-to-5', weeklyFrequency: 2, objective: 'distance' });
    profiles.finishOnboarding();
    expect(profiles.profile()?.weeklyTarget).toBeNull();

    await open('/home');
    expect(text()).toContain('Correr mais longe');
    await click('Definir minha meta');
    await click('Salvar meta');
    expect(text()).toContain('Escolha quantas corridas');
    const select = root().querySelector('select')!;
    select.selectedIndex = 2;
    select.dispatchEvent(new Event('change'));
    await click('Salvar meta');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/home'));
    await harness.fixture.whenStable();
    expect(text()).toContain('0/2');
  });

  it('should ask again on the next login when the questions were not finished', async () => {
    await start('default', true);
    await open('/onboarding/1');
    await click('Até 5 km');
    await start('default', true);
    await open('/login');
    root().querySelector<HTMLButtonElement>('button[type=submit]')?.click();
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/onboarding/1'));
  });

  it('should explain the empty history', async () => {
    await start('empty');
    await open('/history');
    expect(text()).toContain('Nenhuma corrida ainda');
    await open('/home');
    expect(text()).toContain('0/3');
    expect(text()).toContain('Faltam 3 corridas.');
  });

  it('should keep an unsaved goal and save an edited one across reloads', async () => {
    await start();
    await open('/goal');
    const type = () => root().querySelector<HTMLInputElement>('#display-name')!;
    type().value = 'Lê';
    type().dispatchEvent(new Event('input'));
    await click('Voltar');
    await open('/goal');
    expect(type().value).toBe('Lê');
    await click('Salvar meta');

    await start();
    await open('/profile');
    expect(text()).toContain('Lê');
    expect(TestBed.inject(RunStore).runs().length).toBe(DEMO_RUNS.length);
  });
});
