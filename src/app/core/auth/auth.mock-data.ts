import { NewUser } from './auth.models';

/** Fictional account for development only. Never add real credentials here. */
export const MOCK_USERS: readonly NewUser[] = [
  { name: 'Alex Demo', email: 'demo@sportfication.test', password: 'Demo1234' },
];

export const MOCK_DELAY_MS = 500;
