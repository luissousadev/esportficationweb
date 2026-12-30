import { Goals, NO_GOALS } from '../goals/goals';
import { User } from './auth.models';

const DEMO_ID = 'demo';

/** Fictional account. Each visit gets its own id, so it never sees the data of the previous one. */
export function newDemoUser(): User {
  return demoUser(`${DEMO_ID}-${crypto.randomUUID()}`);
}

export function demoUser(id: string): User {
  return { id, name: 'Usuário demonstração', email: 'demo@sportfication.test' };
}

export function isDemoId(userId: string | undefined): boolean {
  return userId === DEMO_ID || !!userId?.startsWith(`${DEMO_ID}-`);
}

/** Goal of the fictional backlog scenario: 2 of 3 runs. */
export const DEMO_GOALS: Goals = { ...NO_GOALS, week: { unit: 'runs', target: 3 } };

export const MOCK_DELAY_MS = 500;
