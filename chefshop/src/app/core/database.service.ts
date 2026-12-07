import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AppDatabase, Product, User } from './models';
import { StorageService } from './storage.service';

export type Consent = 'essential' | 'all';
export interface Bootstrap {
  user: User | null;
  products: Product[];
  data: AppDatabase;
  theme: 'light' | 'dark';
  preferences: Consent | null;
}
const emptyDatabase = (): AppDatabase => ({
  version: 1,
  users: [],
  orders: [],
  transactions: [],
  staff: [],
  events: [],
  adjustments: [],
  invoices: [],
  productPerformance: [],
  reports: [],
});

@Injectable({ providedIn: 'root' })
export class DatabaseService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private storage = inject(StorageService);
  private revision = 0;
  private pending = new Set<string>();
  readonly data = signal(emptyDatabase());
  readonly user = signal<User | null>(null);
  readonly products = signal<Product[]>([]);
  readonly theme = signal<'light' | 'dark'>('dark');
  readonly consent = signal<Consent | null>(null);
  readonly unavailable = signal('');
  readonly students = computed(() =>
    this.data().users.filter((u) => u.role === 'student' && u.active),
  );

  async initialize(): Promise<void> {
    try {
      await this.refresh();
    } catch (e) {
      this.unavailable.set((e as Error).message);
    }
  }

  async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    try {
      return await firstValueFrom(
        this.http.request<T>(method, '/api/' + path, {
          body,
          headers: { Accept: 'application/json' },
          timeout: 20000,
        }),
      );
    } catch (e) {
      if (!(e instanceof HttpErrorResponse)) throw e;
      if (
        path !== 'bootstrap' &&
        (e.status === 419 || (e.status === 401 && path !== 'login') || e.status === 403)
      ) {
        if (e.status === 401) this.clearPrivateState();
        // Laravel may have rotated the CSRF token or expired the session.
        await this.initialize();
        const route = this.router.routerState.snapshot.root.firstChild;
        if (route?.routeConfig?.canActivate?.length) {
          if (!this.user())
            void this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
          else if (route.data['roles'] && !route.data['roles'].includes(this.user()!.role)) {
            void this.router.navigate(['/forbidden']);
          }
        }
      }
      const validation = Object.values(e.error?.errors || {})
        .flat()
        .filter((v) => typeof v === 'string');
      throw new Error(
        validation[0] ||
          (e.status === 419
            ? 'Your session expired. Please try again.'
            : typeof e.error?.message === 'string' && e.status < 500
              ? e.error.message
              : e.status === 404
                ? 'The requested record could not be found.'
                : 'ChefShop could not reach its server. Check that Laravel is running and try again.'),
      );
    }
  }

  clearPrivateState(): void {
    ++this.revision;
    this.user.set(null);
    this.data.set(emptyDatabase());
    this.storage.remove('checkout', true);
  }

  async refresh(): Promise<void> {
    const revision = ++this.revision;
    const result = await this.request<Bootstrap>('GET', 'bootstrap');
    if (!result || !Array.isArray(result.products) || !Array.isArray(result.data?.users)) {
      throw new Error(
        'The API did not return ChefShop data. Check that the Angular proxy points to Laravel.',
      );
    }
    if (revision !== this.revision) return;
    this.data.set(result.data);
    this.user.set(result.user);
    this.products.set(result.products);
    this.theme.set(result.theme);
    this.setConsent(result.preferences);
    this.unavailable.set('');
  }

  setConsent(consent: Consent | null): void {
    this.consent.set(consent);
    window.dispatchEvent(new CustomEvent('chefshop-consent', { detail: consent || 'essential' }));
  }

  async mutate<T = { message: string }>(method: string, path: string, body?: unknown): Promise<T> {
    const action = method + ' ' + path;
    if (this.pending.has(action)) throw new Error('Your request is already being processed.');
    this.pending.add(action);
    try {
      const result = await this.request<T>(method, path, body);
      // A committed action remains successful even when the read-back fails. Stop editing
      // against stale data and let the user reload their workspace without repeating the action.
      try {
        await this.refresh();
      } catch {
        this.unavailable.set(
          'The server saved your change. Reload ChefShop to retrieve the updated records.',
        );
      }
      return result;
    } finally {
      this.pending.delete(action);
    }
  }

  // A dropped response may hide a committed order or fee. Reuse its key on a retry in this tab.
  async submitOnce<T>(path: string, body: object): Promise<T> {
    const buffer = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(JSON.stringify([this.user()?.id || 'guest', path, body])),
    );
    const fingerprint = Array.from(new Uint8Array(buffer), (b) =>
      b.toString(16).padStart(2, '0'),
    ).join('');
    const key = 'retry:' + path;
    const saved = this.storage.read<{ fingerprint: string; requestId: string } | null>(
      key,
      null,
      true,
    );
    const requestId = saved?.fingerprint === fingerprint ? saved.requestId : crypto.randomUUID();
    this.storage.write(key, { fingerprint, requestId }, true);
    const result = await this.mutate<T>('POST', path, { ...body, requestId });
    this.storage.remove(key, true);
    return result;
  }
}
