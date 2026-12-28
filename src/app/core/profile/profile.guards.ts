import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ProfileService } from './profile.service';
import { QUESTIONS, isAnswered } from './runner-questions';

export const ONBOARDING_SUMMARY = 'summary';

/** Keeps the questions in order: a later step opens only after the previous answers. */
export const onboardingStepGuard: CanActivateFn = (route) => {
  const answers = inject(ProfileService).answers();
  const router = inject(Router);
  const step = route.paramMap.get('step');
  const requested =
    step === ONBOARDING_SUMMARY
      ? QUESTIONS.length
      : QUESTIONS.findIndex((_, index) => String(index + 1) === step);
  const pending = QUESTIONS.findIndex((question) => !isAnswered(question, answers));
  const lastAllowed = pending === -1 ? QUESTIONS.length : pending;
  if (requested >= 0 && requested <= lastAllowed) return true;
  return router.createUrlTree(['/onboarding', requested < 0 ? 1 : lastAllowed + 1]);
};

/** The goal belongs to a profile, so the questions come first. */
export const profileGuard: CanActivateFn = () =>
  inject(ProfileService).profile() !== null || inject(Router).createUrlTree(['/onboarding', 1]);
