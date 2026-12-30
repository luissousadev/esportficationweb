import { Injectable, computed, signal } from '@angular/core';
import { readStored, removeStored, storedKeys, writeStored } from '../platform/storage';
import { demoUser, isDemoId, newDemoUser } from './auth.mock-data';
import { AuthResult, NewUser, User } from './auth.models';
import { PasswordHash, hashPassword, matchesPassword } from './password';

interface Account extends User {
  password: PasswordHash;
}

const ACCOUNTS_KEY = 'sportfication.accounts.v1';
/** Id of the signed-in user. It stays after the browser closes, until the logout. */
const SESSION_KEY = 'sportfication.session.v1';
const NOT_SAVED = 'Este navegador não conseguiu gravar os dados. Libere espaço e tente de novo.';

/**
 * Accounts of the demonstration version. They exist only in this browser, work offline, and are
 * never sent anywhere. This separates the data of each person, but it is not real security:
 * whoever has the device can read the storage or set a new password.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly currentUser = signal<User | null>(readSession());

  readonly user = this.currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUser() !== null);
  readonly isDemo = computed(() => isDemoId(this.currentUser()?.id));

  /** Opens the fictional account from the start, deleting what the previous visit left. */
  enterDemo(): void {
    // The fourth part of a key is the account id. The accounts of people are never touched.
    for (const key of storedKeys()) {
      const [app, , , userId] = key.split('.');
      if (app === 'sportfication' && isDemoId(userId)) removeStored(key);
    }
    this.startSession(newDemoUser());
  }

  async signUp({ name, email, password }: NewUser): Promise<AuthResult> {
    const user = { id: crypto.randomUUID(), name: name.trim(), email: normalizeEmail(email) };
    const taken: AuthResult = {
      ok: false,
      message: 'Já existe uma conta com este e-mail neste aparelho.',
    };
    if (findAccount(email)) return taken;
    const account = { ...user, password: await hashPassword(password) };
    // Another tab may have created it in the meantime.
    if (findAccount(email)) return taken;
    if (!writeStored(ACCOUNTS_KEY, [...readAccounts(), account])) {
      return { ok: false, message: NOT_SAVED };
    }
    this.startSession(user);
    return { ok: true };
  }

  async login(email: string, password: string): Promise<AuthResult> {
    const account = findAccount(email);
    if (!account || !(await matchesPassword(password, account.password))) {
      return {
        ok: false,
        message:
          'E-mail ou senha incorretos. A conta só funciona no aparelho e no navegador em que foi criada.',
      };
    }
    this.startSession(account);
    return { ok: true };
  }

  hasAccount(email: string): boolean {
    return !!findAccount(email);
  }

  /** There is no email to confirm the identity, so this only suits the demonstration version. */
  async resetPassword(email: string, password: string): Promise<AuthResult> {
    const id = findAccount(email)?.id;
    const hash = await hashPassword(password);
    const accounts = readAccounts().map((account) =>
      account.id === id ? { ...account, password: hash } : account,
    );
    return id && writeStored(ACCOUNTS_KEY, accounts)
      ? { ok: true }
      : { ok: false, message: NOT_SAVED };
  }

  logout(): void {
    removeStored(SESSION_KEY);
    this.currentUser.set(null);
  }

  private startSession({ id, name, email }: User): void {
    writeStored(SESSION_KEY, id);
    this.currentUser.set({ id, name, email });
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function readAccounts(): Account[] {
  const stored = readStored(ACCOUNTS_KEY);
  return Array.isArray(stored) ? stored.filter(isAccount) : [];
}

function findAccount(email: string): Account | undefined {
  return readAccounts().find((account) => account.email === normalizeEmail(email));
}

function readSession(): User | null {
  const id = readStored(SESSION_KEY);
  if (typeof id === 'string' && isDemoId(id)) return demoUser(id);
  const user = readAccounts().find((account) => account.id === id);
  return user ? { id: user.id, name: user.name, email: user.email } : null;
}

function isAccount(value: unknown): value is Account {
  const account = value as Account | null;
  return [
    account?.id,
    account?.name,
    account?.email,
    account?.password?.salt,
    account?.password?.hash,
  ].every((field) => typeof field === 'string');
}
