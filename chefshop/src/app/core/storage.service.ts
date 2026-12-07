import { Injectable, signal } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class StorageService {
  readonly warning = signal('');
  read<T>(key: string, fallback: T, session = false): T {
    try {
      const raw = (session ? sessionStorage : localStorage).getItem('chefshop:' + key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      this.warning.set('Saved data could not be read. Your saved choice could not be restored.');
      return fallback;
    }
  }
  write(key: string, value: unknown, session = false): void {
    try {
      (session ? sessionStorage : localStorage).setItem('chefshop:' + key, JSON.stringify(value));
    } catch {
      this.warning.set(
        'Browser storage is full or unavailable. Changes remain in memory until this page closes.',
      );
    }
  }
  hasLegacyData(): boolean {
    try {
      return (
        localStorage.getItem('chefshop:database') !== null ||
        sessionStorage.getItem('chefshop:guest-orders') !== null
      );
    } catch {
      return false;
    }
  }
  removeLegacyData(): void {
    this.remove('database');
    for (const key of ['guest-orders', 'last-order', 'session']) this.remove(key, true);
  }
  remove(key: string, session = false): void {
    try {
      (session ? sessionStorage : localStorage).removeItem('chefshop:' + key);
    } catch {}
  }
}
