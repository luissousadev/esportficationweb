import { User } from './auth.models';

export const DEMO_USER_ID = 'demo';

/** Fictional account opened by the login button. */
export const DEMO_USER: User = {
  id: DEMO_USER_ID,
  name: 'Alex Demo',
  email: 'demo@sportfication.test',
};

export const MOCK_DELAY_MS = 500;
