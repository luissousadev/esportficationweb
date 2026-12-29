import { Component, computed, input } from '@angular/core';
import { goalAmount } from '../../core/goals/goals';
import { formatNumber } from '../../core/platform/numbers';
import { GoalProgress } from '../../core/progress/progress';

/** Progress of one goal, in numbers, bar, and text. The bar stops at 100%. */
@Component({
  selector: 'app-goal-row',
  template: `
    <div class="head">
      <h3>{{ label() }}</h3>
      <span>{{ goal().percent }}%</span>
    </div>
    <p class="score">
      <strong>{{ score() }}</strong> {{ unit() }}
    </p>
    <div class="bar" aria-hidden="true"><span [style.width.%]="goal().percent"></span></div>
    <p class="left">{{ left() }}</p>
  `,
  styles: `
    :host {
      display: block;
    }
    .head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
      font-weight: 700;
    }
    h3 {
      margin: 0;
      font-size: 15px;
      font-weight: 700;
    }
    .score {
      margin: 2px 0 0;
      font-size: 14px;
    }
    .score strong {
      font-size: 30px;
      font-weight: 750;
      letter-spacing: -0.8px;
      line-height: 1.2;
    }
    .bar {
      height: 10px;
      margin: 8px 0;
      overflow: hidden;
      border-radius: 5px;
      background: var(--goal-track, var(--color-raised));
    }
    .bar span {
      display: block;
      height: 100%;
      border-radius: 5px;
      background: var(--goal-fill, var(--color-link));
    }
    .left {
      margin: 0;
      font-size: 14px;
    }
  `,
})
export class GoalRow {
  readonly label = input.required<string>();
  readonly goal = input.required<GoalProgress>();

  protected readonly score = computed(
    () => `${formatNumber(this.goal().done)}/${formatNumber(this.goal().target)}`,
  );
  protected readonly unit = computed(() => {
    const { unit, target } = this.goal();
    return {
      runs: target === 1 ? 'corrida completa' : 'corridas completas',
      km: 'km',
      minutes: 'min',
    }[unit];
  });
  protected readonly left = computed(() => {
    const { reached, remaining, unit } = this.goal();
    if (reached) return 'Meta atingida. Não precisa fazer mais nada.';
    return `${remaining === 1 ? 'Falta' : 'Faltam'} ${goalAmount(remaining, unit)}.`;
  });
}
