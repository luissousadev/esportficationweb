import { TestBed } from '@angular/core/testing';
import { DEMO_USER } from './auth.mock-data';
import { AuthService } from './auth.service';

const newUser = { name: ' Sam ', email: 'Sam@Example.test', password: 'Secret123' };

describe('AuthService', () => {
  let auth: AuthService;

  beforeEach(() => {
    sessionStorage.clear();
    auth = TestBed.inject(AuthService);
  });

  it('should open and close the demo session', () => {
    auth.enterDemo();
    expect(auth.user()).toEqual(DEMO_USER);
    auth.logout();
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('should sign up and reject a duplicate email', async () => {
    expect(await auth.signUp(newUser)).toEqual({ ok: true });
    expect(auth.user()).toMatchObject({ name: 'Sam', email: 'sam@example.test' });
    expect((await auth.signUp(newUser)).ok).toBe(false);
  });

  it('should never store the password', async () => {
    await auth.signUp(newUser);
    expect(JSON.stringify({ ...sessionStorage })).toContain('sam@example.test');
    expect(JSON.stringify({ ...sessionStorage })).not.toContain(newUser.password);
  });
});
