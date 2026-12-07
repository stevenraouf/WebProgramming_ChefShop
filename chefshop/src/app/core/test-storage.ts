import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { DatabaseService, Bootstrap } from './database.service';
import { StorageService } from './storage.service';
import { PRODUCTS } from './catalog-data';
import { SEED_DATABASE } from './seed';

export const testProviders = [
  provideHttpClient(),
  provideHttpClientTesting(),
  { provide: StorageService, useFactory: () => new MemoryStorage() },
];
export function sampleState(username?: string): Bootstrap {
  const user = SEED_DATABASE.users.find((u) => u.username === username) || null;
  const products = PRODUCTS.map((p) => ({
    ...p,
    options:
      p.key === 'alfredo'
        ? [
            { label: 'Regular · 1 serving', price: 160 },
            { label: 'Large · 1 generous serving', price: 200 },
          ]
        : [{ label: p.unit, price: p.price }],
  }));
  return { user, products, data: structuredClone(SEED_DATABASE), theme: 'dark', preferences: null };
}
export function useSampleState(username?: string): void {
  const db = TestBed.inject(DatabaseService);
  const state = sampleState(username);
  db.user.set(state.user);
  db.products.set(state.products);
  db.data.set(state.data);
}
export class MemoryStorage {
  values = new Map<string, unknown>();
  warning = () => '';
  read<T>(key: string, fallback: T, session = false): T {
    return this.values.has((session ? 's:' : 'l:') + key)
      ? (structuredClone(this.values.get((session ? 's:' : 'l:') + key)) as T)
      : fallback;
  }
  write(key: string, value: unknown, session = false): void {
    this.values.set((session ? 's:' : 'l:') + key, structuredClone(value));
  }
  remove(key: string, session = false): void {
    this.values.delete((session ? 's:' : 'l:') + key);
  }
}
