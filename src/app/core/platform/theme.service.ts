import { DOCUMENT, Injectable, inject, signal } from '@angular/core';
import { readStored, writeStored } from './storage';

export type Theme = 'light' | 'dark';

/** Also read by the script in `index.html`, which avoids a flash of the other theme. */
const KEY = 'sportfication.theme.v1';

/** Follows the device until the user chooses a theme, which is then kept in this browser. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly current = signal<Theme>(initialTheme(this.document.defaultView));
  readonly theme = this.current.asReadonly();

  constructor() {
    this.apply();
  }

  toggle(): void {
    this.current.update((theme) => (theme === 'dark' ? 'light' : 'dark'));
    writeStored(KEY, this.current());
    this.apply();
  }

  private apply(): void {
    this.document.documentElement.dataset['theme'] = this.current();
  }
}

function initialTheme(window: Window | null): Theme {
  const stored = readStored(KEY);
  if (stored === 'light' || stored === 'dark') return stored;
  return window?.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
