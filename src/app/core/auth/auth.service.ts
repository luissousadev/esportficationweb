import { Injectable, computed, signal } from '@angular/core';
import { MOCK_DELAY_MS, MOCK_USERS } from './auth.mock-data';
import { AuthResult, Credentials, NewUser, User } from './auth.models';

const SESSION_KEY = 'sportfication.mock-session';

/**
 * Mock authentication. Replace the method bodies with API calls when the backend exists.
 * Accounts and passwords live in memory only; the session keeps just the name and email.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly users: NewUser[] = [...MOCK_USERS];
  private readonly currentUser = signal<User | null>(readSession());

  readonly user = this.currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUser() !== null);

  async login({ email, password }: Credentials): Promise<AuthResult> {
    await mockDelay();
    const account = this.findUser(email);
    if (!account || account.password !== password) {
      return { ok: false, message: 'Incorrect email or password.' };
    }
    this.startSession(account);
    return { ok: true };
  }

  async signUp({ name, email, password }: NewUser): Promise<AuthResult> {
    await mockDelay();
    if (this.findUser(email)) {
      return { ok: false, message: 'An account with this email already exists.' };
    }
    const account = { name: name.trim(), email: normalizeEmail(email), password };
    this.users.push(account);
    this.startSession(account);
    return { ok: true };
  }

  /** Never reveals whether the email is registered. No email is sent by the mock. */
  async requestPasswordReset(_email: string): Promise<void> {
    await mockDelay();
  }

  logout(): void {
    sessionStorage.removeItem(SESSION_KEY);
    this.currentUser.set(null);
  }

  private findUser(email: string): NewUser | undefined {
    return this.users.find((user) => user.email === normalizeEmail(email));
  }

  private startSession({ name, email }: User): void {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ name, email }));
    this.currentUser.set({ name, email });
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function mockDelay(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
}

function readSession(): User | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? 'null');
    return typeof value?.name === 'string' && typeof value?.email === 'string'
      ? { name: value.name, email: value.email }
      : null;
  } catch {
    return null;
  }
}
