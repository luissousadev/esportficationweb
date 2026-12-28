import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

const newUser = { name: ' Sam ', email: 'Sam@Example.test', password: 'Secret123' };

describe('AuthService', () => {
  let auth: AuthService;

  beforeEach(() => {
    sessionStorage.clear();
    auth = TestBed.inject(AuthService);
  });

  it('should reject wrong credentials', async () => {
    const result = await auth.login({ email: 'demo@sportfication.test', password: 'wrong' });
    expect(result.ok).toBe(false);
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('should sign up, log out and log in again', async () => {
    expect(await auth.signUp(newUser)).toEqual({ ok: true });
    expect(auth.user()).toEqual({ name: 'Sam', email: 'sam@example.test' });
    auth.logout();
    expect(auth.isAuthenticated()).toBe(false);
    expect(await auth.login(newUser)).toEqual({ ok: true });
  });

  it('should reject a duplicate email', async () => {
    await auth.signUp(newUser);
    auth.logout();
    expect((await auth.signUp(newUser)).ok).toBe(false);
  });

  it('should never store the password', async () => {
    await auth.signUp(newUser);
    expect(JSON.stringify({ ...sessionStorage })).toContain('sam@example.test');
    expect(JSON.stringify({ ...sessionStorage })).not.toContain(newUser.password);
  });
});
