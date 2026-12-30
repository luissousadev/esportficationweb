import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from './app.config';
import { AuthService } from './core/auth/auth.service';
import { GameProfile } from './core/game-profile/game-profile';
import { GameProfileService } from './core/game-profile/game-profile.service';
import { MilestoneService } from './core/milestones/milestone.service';
import { ProfileService, RunnerProfile } from './core/profile/profile.service';
import { DEMO_SCENARIO, DemoScenario } from './core/runs/demo-scenario';
import { DEMO_RUNS } from './core/runs/run.fixtures';
import { RunRepository } from './core/runs/run.repository';
import { localDate } from './core/platform/dates';
import { RunStore } from './core/runs/run.store';
import { WorkoutService } from './core/workouts/workout.service';

const PROFILE: RunnerProfile = {
  displayName: '',
  comfortDistance: '5-to-10',
  weeklyFrequency: 3,
  objective: 'pace',
  goals: { day: null, week: { unit: 'runs', target: 3 }, month: null },
  showAchievements: true,
};

const GAME_PROFILE: GameProfile = {
  birthDate: '1990-05-10',
  country: 'PT',
  gender: 'undisclosed',
  weightKg: 70.5,
  heightCm: 175,
  conditions: null,
};

/** The code derived from a password takes long on purpose. */
const SLOW = { timeout: 10_000 };

describe('Prototype flow', () => {
  let harness: RouterTestingHarness;

  /** Starts the app as after a page load. Browser storage is kept between calls. */
  async function start(scenario: DemoScenario = 'default', firstAccess = false): Promise<void> {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, { provide: DEMO_SCENARIO, useValue: scenario }],
    });
    const auth = TestBed.inject(AuthService);
    if (!auth.isAuthenticated()) auth.enterDemo();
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

  async function set(id: string, value: string): Promise<void> {
    const field = root().querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`)!;
    field.value = value;
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(new Event('change'));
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
    TestBed.inject(GameProfileService).save(GAME_PROFILE);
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

  it('should start each demonstration from zero, without touching other accounts', async () => {
    await start('default', true);
    const auth = TestBed.inject(AuthService);
    const workouts = TestBed.inject(WorkoutService);
    const plan = { kind: 'time', minutes: 30 } as const;
    await auth.signUp({ name: 'Sam', email: 'sam@example.test', password: 'Secret123' });
    const person = auth.user()!.id;
    workouts.save({ id: 'mine', name: 'Meu', date: null, plan });
    auth.logout();

    const enter = async () => {
      await harness.navigateByUrl('/login');
      await click('Ver demonstração');
      await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/onboarding/1'));
      expect(workouts.workouts()).toEqual([]);
      expect(TestBed.inject(ProfileService).answers()).toEqual({});
      for (const answer of ['Até 5 km', '1 vez', 'Melhorar meu ritmo', 'Começar']) {
        await click(answer);
      }
      await open('/home');
      expect(text()).toContain('Olá, Usuário demonstração');
      expect(text()).toContain('2/3');
    };
    await enter();
    auth.logout();
    await enter();
    expect(localStorage.getItem(`sportfication.workouts.v1.${person}`)).toContain('Meu');
    workouts.save({ id: 'demo', name: 'Da demonstração', date: null, plan });
    TestBed.inject(GameProfileService).save(GAME_PROFILE);
    const run = { ...DEMO_RUNS[0], id: 'real', source: 'gps' as const };
    await TestBed.inject(RunStore).save(auth.user()!.id, run);

    // Reloading keeps the open demonstration.
    await start();
    expect(TestBed.inject(WorkoutService).workouts()).toHaveLength(1);
    await open('/');
    expect(TestBed.inject(Router).url).toBe('/home');
  }, 40_000);

  it('should clear the open demonstration when another one starts', async () => {
    await start();
    const auth = TestBed.inject(AuthService);
    const workouts = TestBed.inject(WorkoutService);
    localStorage.setItem('sportfication.workouts.v1.person', '[]');
    localStorage.setItem('sportfication.workouts.v1.demo', '[]');
    workouts.save({ id: 'w', name: '', date: null, plan: { kind: 'time', minutes: 30 } });
    const old = auth.user()!.id;
    // Without a logout, straight from the login screen.
    await harness.navigateByUrl('/login');
    await click('Ver demonstração');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/onboarding/1'));
    expect(workouts.workouts()).toEqual([]);
    const keys = Object.keys(localStorage);
    expect(keys.some((key) => key.endsWith(old))).toBe(false);
    expect(keys).not.toContain('sportfication.workouts.v1.demo');
    expect(keys).toContain('sportfication.workouts.v1.person');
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
    const goals = { ...PROFILE.goals, week: { unit: 'runs', target: 5 } as const };
    profiles.save({ ...PROFILE, goals });
    profiles.answers.update((answers) => ({ ...answers, weeklyFrequency: 1 }));
    profiles.finishOnboarding();
    expect(profiles.profile()).toMatchObject({ weeklyFrequency: 1, goals });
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
    expect(profiles.profile()?.goals).toEqual({ day: null, week: null, month: null });

    await open('/home');
    expect(text()).toContain('Correr mais longe');
    await click('Definir minhas metas');
    await set('week-unit', 'runs');
    await set('week-target', '15');
    await click('Salvar metas');
    expect(text()).toContain('Digite um valor de 1 corrida a 14 corridas.');
    await set('week-target', '2');
    await set('day-unit', 'km');
    await set('day-target', '2,5');
    await click('Salvar metas');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/goals'));
    await open('/home');
    expect(text()).toContain('0/2,5');
    expect(text()).toContain('Faltam 2,5 km.');
    expect(text()).toContain('0/2');
    expect(text()).not.toContain('Mês');
  });

  it('should keep the weekly goal of a profile saved before the other periods', async () => {
    const { goals, ...older } = PROFILE;
    localStorage.setItem('sportfication.session.v1', '"demo"');
    localStorage.setItem(
      'sportfication.profile.v2.demo',
      JSON.stringify({ ...older, weeklyTarget: goals.week!.target }),
    );
    await start('default', true);
    expect(TestBed.inject(ProfileService).profile()).toEqual(PROFILE);
  });

  it('should follow the day, week, and month goals with the same runs', async () => {
    await start('goal-reached');
    TestBed.inject(ProfileService).save({
      ...PROFILE,
      goals: {
        day: { unit: 'minutes', target: 30 },
        week: { unit: 'runs', target: 3 },
        month: { unit: 'km', target: 50 },
      },
    });
    await open('/goals');
    expect(text()).toContain('23/30');
    expect(text()).toContain('Faltam 7 min.');
    expect(text()).toContain('3/3');
    expect(text()).toContain('17/50');
    expect(text()).toContain('Faltam 33 km.');
    expect(text()).toContain('dezembro de 2026');
  });

  it('should create, edit, duplicate, and delete a workout', async () => {
    await start();
    const workouts = TestBed.inject(WorkoutService).workouts;
    await open('/workouts');
    expect(text()).toContain('Nenhum treino ainda');
    await click('Criar treino');
    for (const id of ['repetitions', 'repetition-km', 'rest-minutes', 'rest-seconds']) {
      expect(root().querySelector<HTMLInputElement>(`#${id}`)!.value).toBe('');
    }
    expect(text()).toContain('Intervalado');
    expect(text()).toContain('Quantos tiros');
    expect(text()).not.toContain('Digite quantos tiros');
    await click('Salvar e escolher ritmo');
    expect(text()).toContain('Digite quantos tiros, de 1 a 50.');
    expect(text()).toContain('Digite os km por tiro, de 0,1 a 42.');
    expect(text()).toContain('Digite o descanso, de 0 a 10 minutos.');
    expect(workouts()).toHaveLength(0);

    await set('repetitions', '5');
    await set('repetition-km', '0,4');
    await set('rest-minutes', '10');
    await set('rest-seconds', '1');
    expect(text()).toContain('Digite o descanso, de 0 a 10 minutos.');
    await set('rest-minutes', '0');
    await set('rest-seconds', '');
    expect(text()).toContain('5 x 400 m = 2 km, sem descanso');
    await set('rest-minutes', '1');
    await set('rest-seconds', '20');
    expect(text()).toContain('5 x 400 m = 2 km, descanso de 1 min 20 s');
    expect(text()).not.toContain('Digite o descanso');
    await click('Salvar e escolher ritmo');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toMatch(/\/pace$/));
    expect(root().querySelector<HTMLInputElement>('input[type=radio]')!.checked).toBe(true);
    await click('Salvar');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/workouts'));
    expect(text()).toContain('Sem ritmo estabelecido');
    expect(workouts()[0]).toMatchObject({ date: localDate(new Date()), plan: { restSeconds: 80 } });

    await open('/home');
    expect(text()).toContain('Treino de hoje: 5 x 400 m');
    await open('/workouts');
    await click('Editar');
    expect(root().querySelector<HTMLInputElement>('#rest-seconds')!.value).toBe('20');
    await set('name', 'Pista');
    await click('Salvar e escolher ritmo');
    await start();
    await open('/workouts');
    expect(text()).toContain('Pista');
    expect(TestBed.inject(WorkoutService).workouts()).toHaveLength(1);

    await click('Editar');
    await click('Duplicar');
    expect(root().querySelector<HTMLInputElement>('#repetition-km')!.value).toBe('0,4');
    root().querySelectorAll<HTMLInputElement>('input[type=radio]')[1].click();
    await harness.fixture.whenStable();
    await set('minutes', '30');
    await click('Salvar e escolher ritmo');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toMatch(/\/pace$/));
    await click('Salvar e começar');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toMatch(/^\/run\?workout=/));
    expect(TestBed.inject(WorkoutService).workouts()).toHaveLength(2);

    const id = TestBed.inject(WorkoutService).workouts()[0].id;
    await open(`/workouts/${id}`);
    await click('Excluir treino');
    await click('Excluir');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/workouts'));
    expect(TestBed.inject(WorkoutService).workouts()).toHaveLength(1);
  });

  it('should set, copy, and review the paces of a workout', async () => {
    await start();
    const service = TestBed.inject(WorkoutService);
    const plan = { kind: 'intervals', repetitions: 3, distanceM: 1000, restSeconds: 60 } as const;
    service.save({ id: 'w', name: '', date: null, plan });
    const choose = async (index: number) => {
      root().querySelectorAll<HTMLInputElement>('input[type=radio]')[index].click();
      await harness.fixture.whenStable();
    };
    await open('/workouts/w/pace');
    await choose(1);
    expect(root().querySelector<HTMLInputElement>('#steady-minutes')!.value).toBe('');
    await click('Salvar');
    expect(text()).toContain('Digite o ritmo por km, de 2:00 a 20:00.');
    await set('steady-minutes', '5');
    await set('steady-seconds', '30');
    await click('Salvar');
    expect(service.find('w')!.pace).toEqual({ kind: 'steady', target: 330 });

    await open('/workouts/w/pace');
    await choose(2);
    await set('pace-0-minutes', '5');
    await click('Copiar para os próximos');
    await set('pace-2-seconds', '10');
    await click('Salvar');
    const parts = [{ target: 300 }, { target: 300 }, { target: 310 }];
    expect(service.find('w')!.pace).toEqual({ kind: 'varied', parts });

    // The paces no longer match, so the workout cannot start before a review.
    service.save({ ...service.find('w')!, plan: { ...plan, repetitions: 4 } });
    await open('/workouts');
    expect(text()).toContain('Revisar ritmo');
    expect(text()).not.toContain('Começar');
    await click('Revisar ritmo');
    expect(text()).toContain('O treino mudou');
    expect(root().querySelector<HTMLInputElement>('#pace-2-seconds')!.value).toBe('10');
    expect(root().querySelector<HTMLInputElement>('#pace-3-minutes')!.value).toBe('');
  });

  it('should only save stretches that add up to the workout', async () => {
    await start();
    const service = TestBed.inject(WorkoutService);
    service.save({ id: 'w', name: '', date: null, plan: { kind: 'distance', distanceM: 5000 } });
    await open('/workouts/w/pace');
    root().querySelectorAll<HTMLInputElement>('input[type=radio]')[2].click();
    await harness.fixture.whenStable();
    for (const index of [0, 1]) await set(`pace-${index}-minutes`, '6');
    await set('size-0', '2');
    expect(text()).toContain('Ainda sem trecho: 3 km.');
    await set('size-1', '3,5');
    expect(text()).toContain('Passou do total do treino: 500 m.');
    await click('Salvar');
    expect(service.find('w')!.pace).toBeUndefined();
    await set('size-1', '3');
    expect(text()).toContain('Os trechos fecham o total do treino.');
    await click('Salvar');
    expect(service.find('w')!.pace).toMatchObject({ parts: [{ size: 2000 }, { size: 3000 }] });
  });

  it('should create an account, sign in, and set a new password on the device', async () => {
    await start('default', true);
    TestBed.inject(AuthService).logout();
    const url = () => TestBed.inject(Router).url;
    await harness.navigateByUrl('/sign-up');
    await set('name', 'Sam');
    await set('email', 'sam@example.test');
    await set('password', 'Secret123');
    await set('confirm-password', 'Secret12');
    await click('Criar conta');
    root().querySelector<HTMLInputElement>('#confirm-password')!.dispatchEvent(new Event('blur'));
    await harness.fixture.whenStable();
    expect(text()).toContain('As senhas precisam ser iguais.');
    await set('confirm-password', 'Secret123');
    await click('Criar conta');
    await vi.waitFor(() => expect(url()).toBe('/onboarding/1'), SLOW);

    // Unfinished questions come back on the next login.
    await click('Até 5 km');
    TestBed.inject(AuthService).logout();
    await harness.navigateByUrl('/login');
    await click('Entrar');
    expect(text()).toContain('Digite sua senha.');
    await set('email', 'sam@example.test');
    await set('password', 'wrong-password');
    await click('Entrar');
    await vi.waitFor(() => expect(text()).toContain('E-mail ou senha incorretos.'), SLOW);
    expect(url()).toBe('/login');

    await click('Esqueceu a senha?');
    await vi.waitFor(() => expect(url()).toBe('/forgot-password'));
    await set('email', 'other@example.test');
    await click('Continuar');
    expect(text()).toContain('Não há conta com este e-mail');
    await set('email', 'sam@example.test');
    await click('Continuar');
    expect(text()).toContain('Crie uma nova senha');
    await set('password', 'Changed123');
    await set('confirm-password', 'Changed123');
    await click('Salvar nova senha');
    await vi.waitFor(() => expect(text()).toContain('Senha alterada'), SLOW);
    await click('Entrar');
    await vi.waitFor(() => expect(url()).toBe('/login'));
    await set('email', 'sam@example.test');
    await set('password', 'Changed123');
    await click('Entrar');
    await vi.waitFor(() => expect(url()).toBe('/onboarding/1'), SLOW);
    await open('/history');
    expect(text()).toContain('Nenhuma corrida ainda');
    expect(text()).not.toContain('fictícias');
  }, 40_000);

  it('should explain the empty history', async () => {
    await start('empty');
    await open('/history');
    expect(text()).toContain('Nenhuma corrida ainda');
    await open('/home');
    expect(text()).toContain('0/3');
    expect(text()).toContain('Faltam 3 corridas.');
  });

  it('should start the game only after the profile is complete', async () => {
    await start('goal-reached');
    await open('/home');
    expect(text()).toContain('3/3');
    expect(text()).toContain('Comece a gamificação');
    expect(TestBed.inject(MilestoneService).isEarned()).toBe(false);

    await click('Completar perfil');
    const type = (id: string, value: string) => {
      const field = root().querySelector<HTMLInputElement>(`#${id}`)!;
      field.value = value;
      field.dispatchEvent(new Event('input'));
    };
    const choose = (id: string, value: string) => {
      const field = root().querySelector<HTMLSelectElement>(`#${id}`)!;
      expect(field.value).toBe('');
      field.value = value;
      field.dispatchEvent(new Event('change'));
    };
    await click('Salvar perfil');
    expect(text()).toContain('Digite uma data de nascimento válida.');
    expect(text()).toContain('Digite o peso em quilos');
    expect(text()).toContain('Digite a altura em centímetros');
    expect(text()).toContain('Escolha uma opção.');

    expect(text()).toContain('Selecione o país.');
    expect(text()).toContain('Selecione uma opção.');

    type('birth-date', '1990-05-10');
    choose('country', 'PT');
    choose('gender', 'undisclosed');
    type('weight', '70,5');
    type('height', '175');
    root().querySelectorAll<HTMLInputElement>('input[type=radio]')[1].click();
    await harness.fixture.whenStable();
    await click('Salvar perfil');
    expect(text()).toContain('Descreva a condição');
    type('conditions', ' Dor no joelho ');

    await click('Voltar');
    await open('/complete-profile');
    expect(root().querySelector<HTMLInputElement>('#weight')!.value).toBe('70,5');
    await click('Salvar perfil');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/profile'));
    await harness.fixture.whenStable();
    expect(text()).toContain('36 anos');
    expect(text()).toContain('Portugal');
    expect(text()).toContain('Prefiro não informar');
    expect(text()).toContain('70,5 kg');
    expect(text()).toContain('175 cm');
    expect(text()).toContain('Dor no joelho');

    await open('/home');
    expect(text()).toContain('Primeira semana com a meta batida');
    expect(text()).not.toContain('Comece a gamificação');

    await start('goal-reached');
    expect(TestBed.inject(GameProfileService).profile()).toEqual({
      ...GAME_PROFILE,
      conditions: 'Dor no joelho',
    });
  });

  it('should delete the game profile only after a confirmation', async () => {
    await start();
    const game = TestBed.inject(GameProfileService);
    game.save(GAME_PROFILE);
    await open('/complete-profile');
    await click('Apagar meus dados');
    await click('Cancelar');
    expect(game.isComplete()).toBe(true);
    await click('Apagar meus dados');
    await click('Apagar');
    expect(game.isComplete()).toBe(false);
    expect(JSON.stringify({ ...localStorage })).not.toContain('birthDate');
    expect(TestBed.inject(ProfileService).profile()).toEqual(PROFILE);
  });

  it('should ask only for the missing fields of an older game profile', async () => {
    const { country, gender, ...older } = GAME_PROFILE;
    localStorage.setItem('sportfication.session.v1', '"demo"');
    localStorage.setItem('sportfication.game-profile.v1.demo', JSON.stringify(older));
    await start();
    const game = TestBed.inject(GameProfileService);
    expect(game.isComplete()).toBe(false);
    await open('/complete-profile');
    expect(root().querySelector<HTMLInputElement>('#weight')!.value).toBe('70,5');
    expect(text()).toContain('Apagar meus dados');
    for (const [id, value] of Object.entries({ country, gender })) {
      const field = root().querySelector<HTMLSelectElement>(`#${id}`)!;
      field.value = value;
      field.dispatchEvent(new Event('change'));
    }
    await click('Salvar perfil');
    await vi.waitFor(() => expect(game.profile()).toEqual(GAME_PROFILE));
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
    await click('Salvar metas');

    await start();
    await open('/profile');
    expect(text()).toContain('Lê');
    expect(TestBed.inject(RunStore).runs().length).toBe(DEMO_RUNS.length);
  });
});
