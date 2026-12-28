import { Injectable, computed, signal } from '@angular/core';
import { DEMO_USER, MOCK_DELAY_MS } from './auth.mock-data';
import { AuthResult, NewUser, User } from './auth.models';

const SESSION_KEY = 'sportfication.mock-session';

/**
 * Mock authentication. Replace the method bodies with API calls when the backend exists.
 * Passwords are never stored. Accounts live in memory only, and the session keeps just the id, name and email.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly users: User[] = [DEMO_USER];
  private readonly currentUser = signal<User | null>(readSession());

  readonly user = this.currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUser() !== null);

  /** The prototype does not check credentials. */
  enterDemo(): void {
    this.startSession(DEMO_USER);
  }

  async signUp({ name, email }: NewUser): Promise<AuthResult> {
    await mockDelay();
    if (this.findUser(email)) {
      return { ok: false, message: 'Já existe uma conta com este e-mail.' };
    }
    const account = { id: crypto.randomUUID(), name: name.trim(), email: normalizeEmail(email) };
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

  private findUser(email: string): User | undefined {
    return this.users.find((user) => user.email === normalizeEmail(email));
  }

  private startSession({ id, name, email }: User): void {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id, name, email }));
    this.currentUser.set({ id, name, email });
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
    return typeof value?.id === 'string' &&
      typeof value.name === 'string' &&
      typeof value.email === 'string'
      ? { id: value.id, name: value.name, email: value.email }
      : null;
  } catch {
    return null;
  }
}
