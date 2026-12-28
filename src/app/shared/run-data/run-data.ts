import { Component, inject } from '@angular/core';
import { RunStore } from '../../core/runs/run.store';

/** Shows its content only when the runs are loaded, with loading and recoverable error states. */
@Component({
  selector: 'app-run-data',
  template: `
    @switch (store.state()) {
      @case ('loading') {
        <p class="card muted" role="status">Carregando suas corridas…</p>
      }
      @case ('error') {
        <div class="card" role="alert">
          <h2>Não foi possível carregar suas corridas</h2>
          <p class="muted">Sua meta e seu perfil estão salvos. Tente de novo.</p>
          <button class="button" type="button" (click)="store.load()">Tentar de novo</button>
        </div>
      }
      @case ('ready') {
        <ng-content />
        <p class="demo-note">
          {{
            store.isRecorded()
              ? 'Corridas registradas por GPS e salvas só neste navegador.'
              : 'Dados de demonstração. Estas corridas são fictícias.'
          }}
        </p>
      }
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .demo-note {
      margin: 0;
      color: var(--color-muted);
      font-size: 12px;
      text-align: center;
    }
  `,
})
export class RunData {
  protected readonly store = inject(RunStore);
}
