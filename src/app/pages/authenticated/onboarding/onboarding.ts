import { Component, ElementRef, computed, effect, inject, input, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ONBOARDING_SUMMARY } from '../../../core/profile/profile.guards';
import { ProfileService } from '../../../core/profile/profile.service';
import { QUESTIONS, answerLabel } from '../../../core/profile/runner-questions';
import { ThemeToggle } from '../../../shared/theme-toggle/theme-toggle';

/** First-access questions, one per screen, followed by a summary. */
@Component({
  selector: 'app-onboarding-page',
  imports: [RouterLink, ThemeToggle],
  templateUrl: './onboarding.html',
  styleUrl: './onboarding.css',
})
export class OnboardingPage {
  private readonly profiles = inject(ProfileService);
  private readonly router = inject(Router);
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');

  /** Route parameter: 1, 2, 3 or `summary`. */
  readonly step = input.required<string>();

  protected readonly questions = QUESTIONS;
  protected readonly total = QUESTIONS.length;
  protected readonly answers = this.profiles.answers;
  protected readonly index = computed(() =>
    this.step() === ONBOARDING_SUMMARY ? QUESTIONS.length : Number(this.step()) - 1,
  );
  protected readonly question = computed(() => QUESTIONS.at(this.index()) ?? null);
  protected readonly backTo = computed(() => {
    if (this.index() > 0) return `/onboarding/${this.index()}`;
    return this.profiles.profile() ? '/profile' : '/login';
  });
  protected readonly comfortDistance = computed(() =>
    answerLabel('comfortDistance', this.answers()),
  );
  protected readonly frequency = computed(() => answerLabel('weeklyFrequency', this.answers()));
  protected readonly objective = computed(() => answerLabel('objective', this.answers()));

  constructor() {
    // Each step reuses this component, so screen readers need the focus on the new question.
    effect(() => {
      this.step();
      this.heading()?.nativeElement.focus();
    });
  }

  protected async choose(value: string | number): Promise<void> {
    const question = this.question();
    if (!question) return;
    this.answers.update((answers) => ({ ...answers, [question.key]: value }));
    const next = this.index() + 2;
    await this.router.navigate(['/onboarding', next > this.total ? ONBOARDING_SUMMARY : next]);
  }

  protected async finish(): Promise<void> {
    this.profiles.finishOnboarding();
    await this.router.navigateByUrl('/home');
  }
}
