import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from './app.config';
import { AuthService } from './core/auth/auth.service';
import { ProfileService } from './core/profile/profile.service';
import { RunStore } from './core/runs/run.store';
import { LocationError, LocationProvider } from './core/tracking/location.provider';
import { WorkoutService } from './core/workouts/workout.service';
import { Fix } from './core/tracking/run-session';
import { RunTracker } from './core/tracking/run-tracker';

const MONDAY = new Date(2026, 11, 28, 7, 0, 0).getTime();

class FakeLocation {
  watching = 0;
  onFix: (fix: Fix) => void = () => undefined;
  onError: (error: LocationError) => void = () => undefined;

  watch(onFix: (fix: Fix) => void, onError: (error: LocationError) => void): () => void {
    this.watching++;
    this.onFix = onFix;
    this.onError = onError;
    return () => void this.watching--;
  }
}

describe('GPS run', () => {
  let harness: RouterTestingHarness;
  let gps: FakeLocation;
  let step = 0;

  /** Starts the app as after a page load. Browser storage is kept between calls. */
  async function start(): Promise<void> {
    TestBed.resetTestingModule();
    gps = new FakeLocation();
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, { provide: LocationProvider, useValue: gps }],
    });
    const auth = TestBed.inject(AuthService);
    if (!auth.isAuthenticated()) auth.enterDemo();
    TestBed.inject(ProfileService).save({
      displayName: '',
      comfortDistance: '5-to-10',
      weeklyFrequency: 3,
      objective: 'pace',
      goals: { day: null, week: { unit: 'runs', target: 3 }, month: null },
      showAchievements: true,
    });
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

  /** Moves about 11.1 m every 4 seconds. */
  async function move(times: number): Promise<void> {
    for (let index = 0; index < times; index++) {
      vi.setSystemTime(Date.now() + 4000);
      step++;
      gps.onFix({ lat: -23.5 + step * 0.0001, lng: -46.6, accuracyM: 8 });
    }
    await harness.fixture.whenStable();
  }

  async function startRunning(): Promise<void> {
    await open('/run');
    await click('Ativar localização');
    await move(1);
    await click('Iniciar corrida');
  }

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    step = 0;
    vi.useFakeTimers({ toFake: ['Date'], now: MONDAY });
  });

  afterEach(() => {
    TestBed.inject(RunTracker).discard();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('should explain the purpose and read the location only after the tap', async () => {
    await start();
    await open('/run');
    expect(text()).toContain('Por que pedimos sua localização');
    expect(gps.watching).toBe(0);
    await click('Ativar localização');
    expect(gps.watching).toBe(1);
    expect(text()).toContain('Procurando sua localização');
    await move(1);
    expect(text()).toContain('Localização encontrada, com precisão de 8 m.');
    await click('Voltar');
    expect(gps.watching).toBe(0);
  });

  it('should record, pause, save once, and update history and progress', async () => {
    await start();
    await startRunning();
    await move(45);
    expect(text()).toContain('3:00');
    expect(text()).toContain('0,50 km');
    expect(root().querySelectorAll('polyline.line')).toHaveLength(1);

    await click('Pausar');
    expect(gps.watching).toBe(0);
    vi.setSystemTime(Date.now() + 600_000);
    await click('Retomar');
    expect(gps.watching).toBe(1);
    expect(text()).toContain('3:00');

    await click('Finalizar');
    await click('Salvar corrida');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toMatch(/^\/history\/.+/));
    await TestBed.inject(RunTracker).finish();
    expect(gps.watching).toBe(0);

    // After a reload the run is still there, once, and the fictional ones are not added up.
    await start();
    await open('/history');
    expect(root().querySelectorAll('li a')).toHaveLength(1);
    expect(text()).toContain('seg., 28/12');
    expect(text()).toContain('salvas só neste navegador');
    await open('/home');
    expect(text()).toContain('segunda-feira, 28 de dezembro');
    expect(text()).toContain('1/3');

    await open('/history');
    root().querySelector<HTMLElement>('li a')!.click();
    await harness.fixture.whenStable();
    expect(text()).toContain('GPS');
    expect(text()).toContain('6:00 min/km');
    expect(root().querySelector('app-route-map polyline')).toBeTruthy();

    await click('Apagar corrida');
    await click('Apagar');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/history'));
    await open('/home');
    expect(text()).toContain('2/3');
    expect(JSON.stringify({ ...localStorage })).not.toContain('-46.6');
  });

  it('should pause at once on Finalizar and resume on Continuar', async () => {
    await start();
    await startRunning();
    await move(10);
    await click('Finalizar');
    expect(text()).toContain('Finalizar a corrida?');
    expect(text()).toContain('Pausada');
    expect(gps.watching).toBe(0);

    // Neither time nor movement counts while the user decides.
    await move(10);
    vi.setSystemTime(Date.now() + 60_000);
    expect(text()).toContain('0:40');
    expect(text()).toContain('0,11 km');
    await click('Continuar');
    expect(text()).toContain('Em andamento');
    expect(text()).toContain('0:40');
    expect(text()).not.toContain('Finalizar a corrida?');
    expect(gps.watching).toBe(1);

    // A run that was already paused also resumes.
    await click('Pausar');
    await click('Finalizar');
    await click('Continuar');
    expect(text()).toContain('Em andamento');
    await move(11);
    await click('Finalizar');
    vi.setSystemTime(Date.now() + 60_000);
    await click('Salvar corrida');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toMatch(/^\/history\/.+/));
    await open(TestBed.inject(Router).url);
    expect(text()).toContain('1 min 24 s');
  });

  it('should pause without losing the run when the permission is revoked', async () => {
    await start();
    await startRunning();
    await move(10);
    gps.onError('denied');
    await harness.fixture.whenStable();
    expect(gps.watching).toBe(0);
    expect(text()).toContain('A localização não está permitida');
    expect(text()).toContain('nada foi perdido');
    expect(text()).toContain('Pausada');
    expect(text()).toContain('0,11 km');
  });

  it('should let the user leave when the permission is denied', async () => {
    await start();
    await open('/run');
    await click('Ativar localização');
    gps.onError('denied');
    await harness.fixture.whenStable();
    expect(text()).toContain('Tentar de novo');
    await click('Agora não');
    expect(TestBed.inject(Router).url).toBe('/home');
  });

  it('should keep recording on other screens and return paused after a reload', async () => {
    await start();
    await startRunning();
    expect(text()).not.toContain('Corrida em andamento');
    await open('/history');
    await move(10);
    expect(gps.watching).toBe(1);
    expect(text()).toContain('Corrida em andamento: 0:40');
    window.dispatchEvent(new Event('pagehide'));

    await start();
    await open('/run');
    expect(gps.watching).toBe(0);
    expect(text()).toContain('O app foi fechado durante a corrida');
    expect(text()).toContain('0:40');
    expect(text()).toContain('0,11 km');
  });

  it('should retry a failed save without duplicating the run', async () => {
    await start();
    await startRunning();
    await move(10);
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Full');
    });
    await click('Finalizar');
    await click('Salvar corrida');
    expect(text()).toContain('A corrida ainda não foi salva');
    await click('Tentar salvar de novo');
    expect(text()).toContain('A corrida ainda não foi salva');
    setItem.mockRestore();
    await click('Tentar salvar de novo');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toMatch(/^\/history\/.+/));
    await open('/history');
    expect(root().querySelectorAll('li a')).toHaveLength(1);
  });

  it('should follow intervals with rest, stay stopped on Finalizar, and save the result', async () => {
    await start();
    TestBed.inject(WorkoutService).save({
      id: 'w1',
      name: '',
      date: '2026-12-28',
      plan: { kind: 'intervals', repetitions: 3, distanceM: 100, restSeconds: 30 },
    });
    await open('/run?workout=w1');
    expect(text()).toContain('Treino: 3 x 100 m');
    await click('Ativar localização');
    await move(1);
    await click('Iniciar treino');
    expect(text()).toContain('Tiro 1 de 3');
    expect(text()).not.toContain('Corrida em andamento');
    await move(5);
    expect(text()).toContain('50 m');
    await move(5);
    expect(text()).toContain('Descanso');
    expect(text()).toContain('Depois: tiro 2 de 3');

    // The rest stops with the run and continues from the same point.
    const left = root().querySelector('.step .left')!.textContent;
    await click('Finalizar');
    vi.setSystemTime(Date.now() + 90_000);
    expect(text()).not.toContain('Pular descanso');
    await click('Continuar');
    expect(root().querySelector('.step .left')!.textContent).toBe(left);
    await click('Pular descanso');
    expect(text()).toContain('Tiro 2 de 3');
    await move(11);
    expect(text()).toContain('Depois: tiro 3 de 3');

    // Closing the page brings the workout back paused, in the same step.
    window.dispatchEvent(new Event('pagehide'));
    await start();
    await open('/run');
    expect(text()).toContain('Depois: tiro 3 de 3');
    await click('Finalizar');
    expect(text()).toContain('ainda não foi atingida: 2 de 3 tiros');
    await click('Salvar corrida');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toMatch(/^\/history\/.+/));
    await open(TestBed.inject(Router).url);
    expect(text()).toContain('Meta não atingida: 2 de 3 tiros.');
    expect(text()).toContain('Sem ritmo estabelecido');
    expect(root().querySelectorAll('tbody tr')).toHaveLength(3);
    expect(root().querySelector('tbody tr:last-child')!.textContent).toContain('Não feito');

    // The run counts for the periods, and deleting the workout keeps the result.
    TestBed.inject(WorkoutService).remove('w1');
    await open('/goals');
    expect(text()).toContain('1/3');
    expect(text()).toContain('2 de 3 tiros');
  });

  it('should compare the three paces with the target, on the run and in the history', async () => {
    await start();
    TestBed.inject(WorkoutService).save({
      id: 'w3',
      name: '',
      date: null,
      plan: { kind: 'intervals', repetitions: 2, distanceM: 100, restSeconds: 30 },
      pace: { kind: 'varied', parts: [{ target: 360 }, { target: 300 }] },
    });
    await open('/run?workout=w3');
    expect(text()).toContain('Ritmos por tiro');
    await click('Ativar localização');
    await move(1);
    await click('Iniciar treino');
    expect(text()).toContain('Alvo: 6:00 min/km');
    await move(7);
    const readings = () =>
      [...root().querySelectorAll('app-pace-readings dl > div')].map((element) =>
        element.textContent!.replace(/\s+/g, ' ').trim(),
      );
    expect(readings()).toHaveLength(3);
    for (const reading of readings()) expect(reading).toMatch(/Alvo 6:00.*No ritmo/);
    expect(text()).toContain('Mais rápido');
    await move(3);
    expect(text()).toContain('Alvo do próximo tiro: 5:00 min/km');
    expect(readings()[1]).toBe('Volta (tiro) –');
    await click('Pular descanso');
    await move(11);
    await click('Finalizar');
    await click('Salvar corrida');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toMatch(/^\/history\/.+/));
    await open(TestBed.inject(Router).url);
    const rows = [...root().querySelectorAll('tbody tr')].map((row) => row.textContent);
    expect(rows[0]).toMatch(/Alvo 6:00.*No ritmo/);
    expect(rows[1]).toMatch(/Alvo 5:00.*mais lento/);
    await open('/history');
    expect(text()).toMatch(/Ritmo total\s*[56]:\d\d, alvo 5:30/);
  });

  it('should keep the distance of a time workout as it was at the goal', async () => {
    await start();
    TestBed.inject(WorkoutService).save({
      id: 'w2',
      name: 'Leve',
      date: null,
      plan: { kind: 'time', minutes: 1 },
    });
    await open('/run?workout=w2');
    await click('Ativar localização');
    await move(1);
    await click('Iniciar treino');
    await move(5);
    expect(text()).toContain('0:40');
    await move(10);
    expect(text()).toContain('Meta do treino atingida!');
    expect(gps.watching).toBe(1);
    await move(10);
    await click('Finalizar');
    expect(text()).not.toContain('ainda não foi atingida');
    await click('Salvar corrida');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toMatch(/^\/history\/.+/));
    await open('/history');
    const [run] = TestBed.inject(RunStore).runs();
    expect(run.distanceKm).toBeCloseTo(0.278, 2);
    expect(run.workout).toMatchObject({ reached: true });
    expect(run.workout!.laps[0].seconds).toBe(60);
    expect(run.workout!.laps[0].distanceM).toBeCloseTo(155.7, 0);
  });

  it('should tell about the street map before loading it, and remember when it is hidden', async () => {
    await start();
    await open('/run');
    expect(text()).toContain('OpenStreetMap, que recebe a região mostrada');
    expect(root().querySelector('image')).toBeNull();
    await startRunning();
    await move(3);
    expect(root().querySelector('image')?.getAttribute('href')).toMatch(
      /^https:\/\/tile\.openstreetmap\.org\/17\/\d+\/\d+\.png$/,
    );
    expect(text()).toContain('colaboradores do OpenStreetMap');
    await click('Ocultar ruas');
    expect(root().querySelector('image')).toBeNull();
    window.dispatchEvent(new Event('pagehide'));
    await start();
    await open('/run');
    expect(root().querySelector('svg polyline')).not.toBeNull();
    expect(root().querySelector('image')).toBeNull();
  });
});
