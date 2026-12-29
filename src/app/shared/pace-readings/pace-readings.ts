import { Component, input } from '@angular/core';
import { PaceReading } from '../../core/tracking/pace-readings';
import { comparePace, formatPace } from '../../core/workouts/pace';

/** Measured paces, with the target and the comparison in text when there is a target. */
@Component({
  selector: 'app-pace-readings',
  template: `
    <dl>
      @for (reading of readings(); track reading.label) {
        <div>
          <dt>
            {{ reading.label }}
            @if (reading.target !== null) {
              <span>Alvo {{ formatPace(reading.target) }}</span>
            }
          </dt>
          <dd>
            {{ reading.actual === null ? '–' : formatPace(reading.actual) }}
            @if (reading.actual !== null && reading.target !== null) {
              <span>{{ comparePace(reading.actual, reading.target) }}</span>
            }
          </dd>
        </div>
      }
    </dl>
    <p>Ritmos em minutos por km.</p>
  `,
  styles: `
    dl {
      margin: 0;
    }
    div {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-height: 50px;
      padding: 6px 0;
      border-bottom: 1px solid var(--color-border);
    }
    dt {
      font-size: 14px;
    }
    dd {
      margin: 0;
      color: var(--color-heading);
      font-size: 20px;
      font-variant-numeric: tabular-nums;
      font-weight: 700;
      text-align: right;
    }
    span {
      display: block;
      font-size: 13px;
      font-weight: 500;
      letter-spacing: 0;
    }
    dt span {
      color: var(--color-muted);
    }
    dd span {
      color: var(--color-link);
      font-weight: 650;
    }
    p {
      margin: 8px 0 0;
      color: var(--color-muted);
      font-size: 12px;
    }
  `,
})
export class PaceReadingsView {
  readonly readings = input.required<readonly PaceReading[]>();
  protected readonly comparePace = comparePace;
  protected readonly formatPace = formatPace;
}
