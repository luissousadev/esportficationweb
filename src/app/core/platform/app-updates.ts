import { DOCUMENT, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { RunTracker } from '../tracking/run-tracker';

const SAFE_URL = /^\/(login|home)(\?|$)/;

/**
 * The app opens from the browser cache, so a new version arrives in background. It is applied on
 * the next visit to a screen without unsaved data, and never during a run.
 */
export function watchAppUpdates(): void {
  const updates = inject(SwUpdate);
  const router = inject(Router);
  const tracker = inject(RunTracker);
  const window = inject(DOCUMENT).defaultView;
  if (!updates.isEnabled) return;
  let isReady = false;
  updates.versionUpdates.subscribe(({ type }) => (isReady ||= type === 'VERSION_READY'));
  router.events.subscribe((event) => {
    if (!isReady || !(event instanceof NavigationEnd)) return;
    if (SAFE_URL.test(event.urlAfterRedirects) && !tracker.session()) window?.location.reload();
  });
}
