import { Goals, NO_GOALS } from '../goals/goals';
import { User } from './auth.models';

export const DEMO_USER_ID = 'demo';

/** Fictional account opened by the "Ver demonstração" button. */
export const DEMO_USER: User = {
  id: DEMO_USER_ID,
  name: 'Alex Demo',
  email: 'demo@sportfication.test',
};

/** Goal of the fictional backlog scenario: 2 of 3 runs. */
export const DEMO_GOALS: Goals = { ...NO_GOALS, week: { unit: 'runs', target: 3 } };

export const MOCK_DELAY_MS = 500;
