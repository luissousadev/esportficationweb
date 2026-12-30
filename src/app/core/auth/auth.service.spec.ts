import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

const newUser = { name: ' Sam ', email: 'Sam@Example.test', password: 'Secret123' };

// The code derived from a password takes long on purpose.
describe('AuthService', { timeout: 40_000 }, () => {
  /** A new instance, as after closing and opening the browser. */
  function start(): AuthService {
    TestBed.resetTestingModule();
    return TestBed.inject(AuthService);
  }

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  afterEach(() => vi.restoreAllMocks());

  it('should open and close the demo session', () => {
    const auth = start();
    auth.enterDemo();
    expect(auth.isDemo()).toBe(true);
    const user = auth.user();
    expect(user?.name).toBe('Usuário demonstração');
    expect(start().user()).toEqual(user);
    auth.logout();
    expect(auth.isAuthenticated()).toBe(false);
    expect(start().isAuthenticated()).toBe(false);
  });

  it('should keep the account and the session after the browser closes', async () => {
    expect(await start().signUp(newUser)).toEqual({ ok: true });
    const auth = start();
    expect(auth.user()).toMatchObject({ name: 'Sam', email: 'sam@example.test' });
    auth.logout();
    expect((await auth.login('sam@example.test', 'secret123')).ok).toBe(false);
    expect((await auth.login('other@example.test', 'Secret123')).ok).toBe(false);
    expect(auth.isAuthenticated()).toBe(false);
    expect(await auth.login(' SAM@example.test ', 'Secret123')).toEqual({ ok: true });
    expect(auth.user()?.name).toBe('Sam');
  });

  it('should reject a duplicate email', async () => {
    const auth = start();
    await auth.signUp(newUser);
    expect((await auth.signUp({ ...newUser, email: 'sam@example.test' })).ok).toBe(false);
  });

  it('should change only the password of the chosen account', async () => {
    const auth = start();
    await auth.signUp(newUser);
    const id = auth.user()!.id;
    await auth.signUp({ name: 'Ana', email: 'ana@example.test', password: 'Another123' });
    auth.logout();
    expect(await auth.resetPassword('sam@example.test', 'Changed123')).toEqual({ ok: true });
    expect((await auth.login('sam@example.test', 'Secret123')).ok).toBe(false);
    expect((await auth.login('sam@example.test', 'Changed123')).ok).toBe(true);
    expect(auth.user()!.id).toBe(id);
    expect((await auth.login('ana@example.test', 'Another123')).ok).toBe(true);
    expect((await auth.resetPassword('none@example.test', 'Changed123')).ok).toBe(false);
  });

  it('should never store the password', async () => {
    await start().signUp(newUser);
    const stored = JSON.stringify({ ...sessionStorage, ...localStorage });
    expect(stored).toContain('sam@example.test');
    expect(stored).not.toContain(newUser.password);
  });

  it('should not sign in when the account could not be saved', async () => {
    const auth = start();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Full');
    });
    expect((await auth.signUp(newUser)).ok).toBe(false);
    expect(auth.isAuthenticated()).toBe(false);
  });
});
