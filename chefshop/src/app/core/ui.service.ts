import { Injectable, inject, signal } from '@angular/core';
import { Consent, DatabaseService } from './database.service';
@Injectable({ providedIn: 'root' })
export class UiService {
  private db = inject(DatabaseService);
  readonly toast = signal('');
  readonly theme = this.db.theme.asReadonly();
  readonly cookieChoice = this.db.consent.asReadonly();
  readonly preferencesOpen = signal(false);
  private timer: ReturnType<typeof setTimeout> | undefined;
  notify(message: string): void {
    this.toast.set(message);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.toast.set(''), 5000);
  }
  async setTheme(theme: 'dark' | 'light'): Promise<void> {
    try {
      await this.db.request('PUT', 'preferences', { theme });
      this.db.theme.set(theme);
    } catch (e) {
      this.notify((e as Error).message);
    }
  }
  async acceptCookies(preferences: Consent = 'essential'): Promise<void> {
    try {
      await this.db.request('PUT', 'preferences', { preferences });
      this.db.setConsent(preferences);
      this.preferencesOpen.set(false);
    } catch (e) {
      this.notify((e as Error).message);
    }
  }
  download(name: string, data: unknown): void {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
      url = URL.createObjectURL(blob),
      a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  sound(): void {
    try {
      const ctx = new AudioContext(),
        osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      gain.gain.setValueAtTime(0.025, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
      osc.onended = () => ctx.close();
    } catch {}
  }
}
