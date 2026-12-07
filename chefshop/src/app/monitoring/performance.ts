import { signal } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
} from '@angular/router';
import { tap } from 'rxjs';

export const metrics = [
  {
    key: 'fcp',
    label: 'First contentful paint',
    event: 'ChefShop Paint',
    description: 'Time from opening the document to its first visible content.',
  },
  {
    key: 'route',
    label: 'Page navigation',
    event: 'ChefShop Navigation',
    description: 'Time from Angular starting a navigation to activating its destination.',
  },
  {
    key: 'api',
    label: 'API round trip',
    event: 'ChefShop API',
    description: 'Time from an Angular API request to its response or failure.',
  },
] as const;
type Metric = (typeof metrics)[number]['key'];
type Sample = { key: Metric; ms: number; area: string; outcome: string };
const history = signal<Sample[]>([]);
export const samples = history.asReadonly();
export const exportStatus = signal('Local measurements only');
const publicAreas = new Set([
  'bootstrap',
  'profile',
  'products',
  'shop',
  'product',
  'orders',
  'order',
  'checkout',
  'cart',
  'preferences',
  'theme',
  'consent',
  'login',
  'logout',
  'signup',
  'register',
  'student',
  'chef',
  'academy',
  'fees',
  'invoices',
  'receipt',
  'payroll',
  'reports',
  'finance',
  'admin',
  'users',
  'events',
  'staff',
  'account',
  'auth',
  'budgets',
  'operations',
  'profitability',
  'transactions',
  'performance',
  'adjustments',
  'guide',
  'forbidden',
]);

// Keep fixed resource names only. IDs, query strings and account details never become event labels.
export function metricArea(url: string): string {
  const path = url.split(/[?#]/, 1)[0].replace(/^\/(?:api\/)?/, '');
  const area = path.split('/')[0];
  return !area ? 'home' : publicAreas.has(area) ? area : 'other';
}
export function durationBand(ms: number): string {
  return ms < 250 ? 'under 250 ms' : ms < 1000 ? '250-999 ms' : '1 s or more';
}
let send: ((sample: Sample) => void) | undefined;
let optIn = false;
let connecting = false;
let paint: Sample | undefined;
function record(key: Metric, duration: number, area: string, outcome: string): void {
  if (!Number.isFinite(duration) || duration < 0) return;
  const sample = { key, ms: Math.round(duration), area, outcome };
  // Keep the single paint separately so a long-running tab can still show its initial paint.
  if (key === 'fcp') paint = sample;
  history.update((rows) => [...rows.slice(-199), sample]);
  if (optIn) send?.(sample);
}
export function latestPaint() {
  return paint;
}

async function consent(value: string): Promise<void> {
  optIn = value === 'all';
  const id = document
    .querySelector<HTMLMetaElement>('meta[name=chefshop-logrocket-app]')
    ?.content.trim();
  if (!optIn || !id || !/^[\w-]+\/[\w-]+$/.test(id)) {
    exportStatus.set(optIn ? 'LogRocket project ID required' : 'Local measurements only');
    return;
  }
  if (send) {
    exportStatus.set('LogRocket events enabled');
    return;
  }
  if (connecting) return;
  connecting = true;
  try {
    const { default: sdk } = await import('logrocket');
    if (!optIn) return;
    sdk.init(id, {
      dom: { isEnabled: false },
      network: { isEnabled: false },
      console: { isEnabled: false },
      shouldDetectExceptions: false,
      shouldCaptureIP: false,
      persistUserIdInfo: false,
      browser: { urlSanitizer: () => location.origin },
      shouldSendData: () => optIn,
    });
    send = (sample) => {
      const event = metrics.find((m) => m.key === sample.key)!.event;
      sdk.track(event, {
        durationMs: sample.ms,
        durationBand: durationBand(sample.ms),
        area: sample.area,
        outcome: sample.outcome,
      });
    };
    exportStatus.set('LogRocket events enabled');
    if (paint) send(paint);
  } catch {
    exportStatus.set('LogRocket initialization unavailable');
  } finally {
    connecting = false;
  }
}

export function startMonitoring(router: Router): void {
  window.addEventListener(
    'chefshop-consent',
    (event) => void consent((event as CustomEvent<string>).detail),
  );
  if (
    typeof PerformanceObserver !== 'undefined' &&
    PerformanceObserver.supportedEntryTypes.includes('paint')
  ) {
    const observer = new PerformanceObserver((list) => {
      const fcp = list.getEntriesByName('first-contentful-paint')[0];
      if (fcp) {
        record('fcp', fcp.startTime, 'document', 'painted');
        observer.disconnect();
      }
    });
    observer.observe({ type: 'paint', buffered: true });
  }
  const starts = new Map<number, number>();
  router.events.subscribe((event) => {
    if (event instanceof NavigationStart) starts.set(event.id, performance.now());
    if (
      event instanceof NavigationEnd ||
      event instanceof NavigationError ||
      event instanceof NavigationCancel
    ) {
      const start = starts.get(event.id);
      starts.delete(event.id);
      if (start !== undefined && event instanceof NavigationEnd)
        record(
          'route',
          performance.now() - start,
          metricArea(event.urlAfterRedirects),
          'completed',
        );
    }
  });
}

export const performanceInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/')) return next(request);
  const start = performance.now();
  const finish = (status: number) =>
    record(
      'api',
      performance.now() - start,
      metricArea(request.url),
      status ? String(status) : 'network error',
    );
  return next(request).pipe(
    tap({
      next: (event) => {
        if (event instanceof HttpResponse) finish(event.status);
      },
      error: (error: unknown) => finish(error instanceof HttpErrorResponse ? error.status : 0),
    }),
  );
};
