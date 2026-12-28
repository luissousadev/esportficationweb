import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from './app.config';
import { AuthService } from './core/auth/auth.service';
import { MilestoneService } from './core/milestones/milestone.service';
import { ProfileService } from './core/profile/profile.service';
import { DEMO_SCENARIO, DemoScenario } from './core/runs/demo-scenario';
import { DEMO_RUNS } from './core/runs/run.fixtures';
import { RunRepository } from './core/runs/run.repository';
import { RunStore } from './core/runs/run.store';

describe('Prototype flow', () => {
  let harness: RouterTestingHarness;

  /** Starts the app as after a page load. Browser storage is kept between calls. */
  async function start(scenario: DemoScenario = 'default', newAccount = false): Promise<void> {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, { provide: DEMO_SCENARIO, useValue: scenario }],
    });
    const auth = TestBed.inject(AuthService);
    if (newAccount) {
      await auth.signUp({ name: 'Sam', email: 'sam@example.test', password: 'Secret123' });
    } else {
      auth.enterDemo();
    }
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

  it('should guide a new account from no goal to 0/3', async () => {
    await start('default', true);
    await open('/home');
    expect(text()).toContain('Defina sua meta semanal');
    await open('/history');
    expect(text()).toContain('Nenhuma corrida ainda');

    await open('/onboarding');
    await click('Salvar meta');
    expect(text()).toContain('Escolha o que move você.');
    expect(text()).toContain('Escolha quantas corridas');

    root().querySelector<HTMLInputElement>('input[type=radio]')!.click();
    const select = root().querySelector('select')!;
    select.selectedIndex = 3;
    select.dispatchEvent(new Event('change'));
    await click('Salvar meta');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/home'));
    await harness.fixture.whenStable();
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
