import { Injectable, Signal, computed, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, from, of, switchMap } from 'rxjs';
import { DatabaseService } from './database.service';
import {
  AppDatabase,
  Invoice,
  PayAdjustment,
  Payment,
  PayRow,
  ProductPerformance,
  Staff,
  Transaction,
  today,
  roundMoney,
} from './models';

@Injectable({ providedIn: 'root' })
export class FinanceService {
  readonly db = inject(DatabaseService);
  payroll(month: Signal<string>) {
    const scope = computed(() => ({ month: month(), snapshot: this.db.data() }));
    return toSignal(
      toObservable(scope).pipe(
        switchMap(({ month }) =>
          /^\d{4}-\d{2}$/.test(month)
            ? from(this.db.request<PayRow[]>('GET', 'payroll?month=' + month)).pipe(
                catchError((e: Error) => {
                  if (
                    this.db.user() &&
                    ['accounting', 'admin', 'chef'].includes(this.db.user()!.role)
                  )
                    this.db.unavailable.set(e.message);
                  return of([] as PayRow[]);
                }),
              )
            : of([] as PayRow[]),
        ),
      ),
      { initialValue: [] as PayRow[] },
    );
  }
  saveStaff({ id, ...staff }: Staff) {
    return this.db.mutate(
      id ? 'PATCH' : 'POST',
      id ? 'staff/' + encodeURIComponent(id) : 'staff',
      staff,
    );
  }
  adjustment(a: Omit<PayAdjustment, 'id'>) {
    return this.db.mutate('POST', 'adjustments', a);
  }
  removeAdjustment(id: string) {
    return this.db.mutate('DELETE', 'adjustments/' + encodeURIComponent(id));
  }
  approveEvent(id: string) {
    return this.db.mutate('POST', 'events/' + encodeURIComponent(id) + '/approve');
  }
  saveTransaction({ id, ...transaction }: Transaction) {
    return this.db.mutate(
      id ? 'PATCH' : 'POST',
      id ? 'transactions/' + encodeURIComponent(id) : 'transactions',
      transaction,
    );
  }
  removeTransaction(id: string) {
    return this.db.mutate('DELETE', 'transactions/' + encodeURIComponent(id));
  }
  savePerformance({ id, ...record }: ProductPerformance) {
    return this.db.mutate(
      id ? 'PATCH' : 'POST',
      id ? 'performance/' + encodeURIComponent(id) : 'performance',
      record,
    );
  }
  invoices(): Invoice[] {
    return this.db.data().invoices;
  }
  balance(i: Invoice): number {
    return roundMoney(i.amount - i.payments.reduce((n, p) => n + p.amount, 0));
  }
  status(i: Invoice): string {
    return this.balance(i) === 0
      ? 'Paid'
      : i.payments.length
        ? 'Part paid'
        : i.due < today()
          ? 'Overdue'
          : 'Unpaid';
  }
  createInvoice(data: Omit<Invoice, 'id' | 'payments' | 'created'>) {
    return this.db.mutate('POST', 'invoices', data);
  }
  async payInvoice(id: string, amount: number, method: string): Promise<string> {
    const payment = await this.db.submitOnce<Payment>(
      'invoices/' + encodeURIComponent(id) + '/payments',
      { amount, method },
    );
    return payment.receiptId;
  }
  report(month: string) {
    return this.db.mutate<AppDatabase['reports'][number]>(
      'POST',
      'reports',
      { month },
    );
  }
}
