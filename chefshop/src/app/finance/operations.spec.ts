import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FinanceService } from '../core/finance.service';
import { Transaction } from '../core/models';
import { OperationsPage } from './operations';

describe('Operations sales and net income', () => {
  it('counts sales income by department and keeps other income in the net result', () => {
    const entry: Transaction = {
      id: 'meal-sale', date: '2026-11-04', department: 'Kitchen', description: 'Lunch',
      type: 'income', category: 'sales', amount: 160,
    };
    const transactions: Transaction[] = [
      entry,
      { ...entry, id: 'tool-sale', department: 'Store', amount: 70 },
      { ...entry, id: 'event-grant', department: 'Catering', category: 'other', amount: 100 },
      { ...entry, id: 'produce', type: 'expense', category: 'ingredients', amount: 20 },
      { ...entry, id: 'later-sale', date: '2026-12-01', amount: 500 },
    ];
    TestBed.configureTestingModule({ providers: [{ provide: FinanceService, useValue: {
      db: { data: signal({ transactions }) }, payroll: () => signal([{ net: 40 }]),
    } }] });
    const page = TestBed.runInInjectionContext(() => new OperationsPage());
    expect(page.sales()).toBe(230);
    expect(page.departmentSales()).toEqual([160, 0, 70]);
    expect(page.direct()).toBe(20);
    expect(page.net()).toBe(270);
  });
});
