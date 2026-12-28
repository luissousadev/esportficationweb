import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Title of an inner screen, always with a Back link to its parent. */
@Component({
  selector: 'app-page-header',
  imports: [RouterLink],
  template: `
    <a class="back-link" [routerLink]="backTo()">
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path
          d="m15 5-7 7 7 7"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      Voltar
    </a>
    <h1>{{ heading() }}</h1>
  `,
  styles: `
    :host {
      display: block;
    }
    .back-link {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      min-height: 44px;
      margin-left: -8px;
      padding-right: 12px;
      color: var(--color-navy);
      font-size: 15px;
      font-weight: 650;
      text-decoration: none;
    }
    h1 {
      margin: 4px 0 0;
    }
  `,
})
export class PageHeader {
  readonly heading = input.required<string>();
  readonly backTo = input.required<string>();
}
