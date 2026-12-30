import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import {
  ApplicationConfig,
  LOCALE_ID,
  inject,
  isDevMode,
  provideBrowserGlobalErrorListeners,
  provideEnvironmentInitializer,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { watchAppUpdates } from './core/platform/app-updates';
import { DEMO_SCENARIO } from './core/runs/demo-scenario';
import { routes } from './app.routes';

registerLocaleData(localePt);

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    // Keeps the app in the browser, so that it opens without internet.
    provideServiceWorker('ngsw-worker.js', { enabled: !isDevMode() }),
    provideEnvironmentInitializer(watchAppUpdates),
    // Reads ?scenario= before the first redirect removes it from the URL.
    provideEnvironmentInitializer(() => void inject(DEMO_SCENARIO)),
  ],
};
