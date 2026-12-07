import { TestBed } from '@angular/core/testing';
import {
  provideRouter,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  Router,
  UrlTree,
} from '@angular/router';
import { FormControl, FormGroup } from '@angular/forms';
import { AuthService } from './auth.service';
import { DatabaseService } from './database.service';
import { StorageService } from './storage.service';
import { testProviders, sampleState, useSampleState } from './test-storage';
import { HttpTestingController } from '@angular/common/http/testing';
import { CatalogService } from './catalog.service';
import { CartService } from './cart.service';
import { FinanceService } from './finance.service';
import { OrderService } from './order.service';
import { roleGuard, safeReturnUrl } from './guards';
import { demoCard, expiry, passwordMatch } from './validators';

const setup = () =>
  TestBed.configureTestingModule({
    providers: [provideRouter([]), ...testProviders],
  });
describe('Server session and actor-scoped state', () => {
  let auth: AuthService, db: DatabaseService, http: HttpTestingController;
  beforeEach(() => {
    setup();
    auth = TestBed.inject(AuthService);
    db = TestBed.inject(DatabaseService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('hydrates from the server independently of legacy browser records', async () => {
    const storage = TestBed.inject(StorageService);
    storage.write('database', { users: ['private'] });
    storage.write('session', { id: 'admin' }, true);
    const ready = db.initialize();
    http.expectOne('/api/bootstrap').flush(sampleState('alex'));
    await ready;
    expect(auth.user()?.role).toBe('student');
    expect(storage.read<unknown>('database', null)).toEqual({ users: ['private'] });
    expect(storage.read<unknown>('session', null, true)).toEqual({ id: 'admin' });
  });
  it('accepts the server login identity and keeps credentials out of browser storage', async () => {
    const done = auth.login(' alex ', 'example');
    const req = http.expectOne('/api/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ username: 'alex', password: 'example' });
    req.flush({ message: 'Signed in' });
    await Promise.resolve();
    await Promise.resolve();
    http.expectOne('/api/bootstrap').flush(sampleState('alex'));
    await done;
    expect(auth.user()?.role).toBe('student');
    expect(TestBed.inject(StorageService).read('session', null, true)).toBeNull();
  });
  it('shows server validation feedback without creating a session', async () => {
    const done = auth.login('admin', 'invalid');
    http
      .expectOne('/api/login')
      .flush({ message: 'Credentials are incorrect.' }, { status: 422, statusText: 'Invalid' });
    await expectAsync(done).toBeRejectedWithError('Credentials are incorrect.');
    expect(auth.user()).toBeNull();
  });
  it('sends only masked payment information on student registration', async () => {
    const done = auth.signup({
      username: 'alex',
      name: 'New Alex',
      email: 'alex@example.test',
      password: 'CoursePass1',
      picture: '',
      cardNumber: '4242 4242 4242 4242',
      expiry: '12/28',
      cuisine: 'Italy',
      vegetarian: true,
      newsletter: false,
    });
    const req = http.expectOne('/api/register');
    expect(req.request.body.card.last4).toBe('4242');
    expect(req.request.body.cardNumber).toBeUndefined();
    expect(req.request.body.role).toBeUndefined();
    req.flush(
      { errors: { username: ['That username is already taken.'] } },
      { status: 422, statusText: 'Invalid' },
    );
    await expectAsync(done).toBeRejectedWithError('That username is already taken.');
  });
  it('forwards a profile edit and keeps the old data when validation fails', async () => {
    useSampleState('alex');
    const done = auth.updateProfile({ email: 'bad' });
    const req = http.expectOne('/api/profile');
    expect(req.request.method).toBe('PATCH');
    req.flush(
      { errors: { email: ['Enter a valid email.'] } },
      { status: 422, statusText: 'Invalid' },
    );
    await expectAsync(done).toBeRejectedWithError('Enter a valid email.');
    expect(auth.user()?.email).not.toBe('bad');
  });
  it('requires server confirmation before closing an account', async () => {
    useSampleState('alex');
    const done = auth.deleteProfile('incorrect');
    const req = http.expectOne('/api/profile');
    expect(req.request.method).toBe('DELETE');
    expect(req.request.body.password).toBe('incorrect');
    req.flush({ message: 'Incorrect password.' }, { status: 422, statusText: 'Invalid' });
    await expectAsync(done).toBeRejectedWithError('Incorrect password.');
    expect(auth.user()?.username).toBe('alex');
  });
  it('clears private state and the checkout draft after a server logout', async () => {
    useSampleState('alex');
    const storage = TestBed.inject(StorageService);
    storage.write('checkout', { slot: 'old' }, true);
    const done = auth.logout();
    http.expectOne('/api/logout').flush({ message: 'Signed out' });
    await Promise.resolve();
    await Promise.resolve();
    expect(auth.user()).toBeNull();
    expect(storage.read('checkout', null, true)).toBeNull();
    http.expectOne('/api/bootstrap').flush(sampleState());
    await done;
  });
  it('redirects guests to login and students away from finance routes', async () => {
    spyOn(db, 'initialize').and.resolveTo();
    const router = TestBed.inject(Router),
      route = { data: { roles: ['admin', 'accounting'] } } as unknown as ActivatedRouteSnapshot;
    const state = { url: '/payroll' } as RouterStateSnapshot;
    expect(
      router.serializeUrl(
        (await TestBed.runInInjectionContext(() => roleGuard(route, state))) as UrlTree,
      ),
    ).toContain('/login');
    useSampleState('alex');
    expect(
      router.serializeUrl(
        (await TestBed.runInInjectionContext(() => roleGuard(route, state))) as UrlTree,
      ),
    ).toBe('/forbidden');
  });
  it('accepts an internal return route', () => {
    expect(safeReturnUrl('//other.example')).toBeNull();
    expect(safeReturnUrl('https://other.example')).toBeNull();
    expect(safeReturnUrl('/profile')).toBe('/profile');
  });
  it('rejects a repeated in-flight write to the same resource', async () => {
    const first = db.mutate('PATCH', 'profile', { name: 'Chef' });
    await expectAsync(db.mutate('PATCH', 'profile', { name: 'Chef' })).toBeRejectedWithError(
      'Your request is already being processed.',
    );
    http
      .expectOne('/api/profile')
      .flush({ message: 'Invalid name' }, { status: 422, statusText: 'Invalid' });
    await expectAsync(first).toBeRejected();
  });
  it('keeps committed writes successful if the following refresh fails', async () => {
    const done = db.mutate('POST', 'invoices', {});
    http.expectOne('/api/invoices').flush({ message: 'Saved' });
    await Promise.resolve();
    await Promise.resolve();
    http.expectOne('/api/bootstrap').flush({}, { status: 503, statusText: 'Unavailable' });
    expect((await done).message).toBe('Saved');
    expect(db.unavailable()).toContain('saved');
  });
});
describe('Cart calculations', () => {
  let cart: CartService, catalog: CatalogService;
  beforeEach(() => {
    setup();
    useSampleState();
    cart = TestBed.inject(CartService);
    catalog = TestBed.inject(CatalogService);
  });
  it('keeps different portion options separate', () => {
    const p = catalog.get('alfredo')!,
      opts = catalog.options(p);
    cart.add(p, opts[0].label, 2);
    cart.add(p, opts[1].label, 1);
    expect(cart.lines().length).toBe(2);
    expect(cart.count()).toBe(3);
    expect(cart.subtotal()).toBe(520);
  });
  it('updates totals and removes a line when its quantity reaches zero', () => {
    const p = catalog.get('pepper')!;
    cart.add(p, catalog.options(p)[0].label, 2);
    const id = cart.lines()[0].id;
    cart.change(id, -1);
    expect(cart.subtotal()).toBe(40);
    cart.change(id, -1);
    expect(cart.count()).toBe(0);
  });
  it('rejects unavailable options and quantity overflow', () => {
    const p = catalog.get('alfredo')!,
      option = catalog.options(p)[0].label;
    expect(() => cart.add(p, 'Invented option', 1)).toThrowError();
    cart.add(p, option, 10);
    expect(() => cart.add(p, option, 1)).toThrowError();
  });
  it('persists only normalized catalog prices when restoring a bag', () => {
    const storage = TestBed.inject(StorageService),
      p = catalog.get('alfredo')!;
    storage.write('cart', [
      { id: 'fake', productKey: 'alfredo', option: catalog.options(p)[0].label, price: 1, qty: 2 },
    ]);
    const restored = TestBed.runInInjectionContext(() => new CartService());
    expect(restored.subtotal()).toBe(320);
  });
});
describe('Finance service and store API', () => {
  let finance: FinanceService, db: DatabaseService;
  beforeEach(() => {
    setup();
    useSampleState('accounts');
    finance = TestBed.inject(FinanceService);
    db = TestBed.inject(DatabaseService);
  });
  it('derives a partial balance and settlement status from recorded payments', () => {
    const invoice = {
      id: 'test',
      studentId: 'student-1',
      module: 'Pasta',
      amount: 700,
      due: '2026-12-10',
      created: '2026-12-01',
      payments: [{ id: 'p', date: '2026-12-02', method: 'Test', amount: 150, receiptId: 'r' }],
    };
    expect(finance.balance(invoice)).toBe(550);
    expect(finance.status(invoice)).toBe('Part paid');
    invoice.payments[0].amount = 700;
    expect(finance.status(invoice)).toBe('Paid');
  });
  it('uses the server ledger for department create, edit and delete actions', async () => {
    const save = spyOn(db, 'mutate').and.resolveTo({ message: 'Saved' });
    const entry = db.data().transactions[0],
      { id, ...fields } = entry;
    await finance.saveTransaction({ ...entry, id: '' });
    expect(save).toHaveBeenCalledWith('POST', 'transactions', fields);
    await finance.saveTransaction(entry);
    expect(save).toHaveBeenCalledWith('PATCH', 'transactions/' + id, fields);
    await finance.removeTransaction(id);
    expect(save).toHaveBeenCalledWith('DELETE', 'transactions/' + id);
  });
  it('downloads the snapshot returned by Laravel', async () => {
    const report = { month: '2026-11', total: 46400, rows: [] };
    spyOn(db, 'mutate').and.resolveTo(report);
    expect(await finance.report('2026-11')).toEqual(jasmine.objectContaining({ total: 46400 }));
  });
  it('uses the same retry key after an ambiguous payment failure', async () => {
    const requests: string[] = [];
    const mutate = spyOn(db, 'mutate');
    mutate.and.callFake(async (_method, _path, body) => {
      requests.push((body as { requestId: string }).requestId);
      throw Error('Offline');
    });
    await expectAsync(finance.payInvoice('a', 125, 'Cash')).toBeRejected();
    await expectAsync(finance.payInvoice('a', 125, 'Cash')).toBeRejected();
    expect(requests[0]).toBeTruthy();
    expect(requests[0]).toBe(requests[1]);
    await expectAsync(finance.payInvoice('a', 150, 'Cash')).toBeRejected();
    expect(requests[2]).not.toBe(requests[0]);
  });
  it('submits product options and quantities, leaving price calculation to Laravel', async () => {
    const cart = TestBed.inject(CartService),
      catalog = TestBed.inject(CatalogService),
      service = TestBed.inject(OrderService);
    const product = catalog.get('alfredo')!,
      option = catalog.options(product)[0].label;
    cart.add(product, option, 1);
    const submit = spyOn(db, 'submitOnce').and.resolveTo({ id: 'CS-01', total: 190 });
    const draft = {
      contact: {
        name: 'Alex',
        email: 'alex@example.test',
        phone: '01000000000',
        address: '10 Olive Lane',
      },
      fulfillment: 'delivery' as const,
      slot: 'Today · 14:00–16:00',
      payment: 'Pay on delivery',
    };
    const result = await service.place(draft);
    expect(submit).toHaveBeenCalledWith('orders', {
      ...draft,
      items: [{ productKey: 'alfredo', option, qty: 1 }],
    });
    expect(result.total).toBe(190);
    expect(cart.count()).toBe(0);
  });
  it('keeps the bag intact when the server refuses checkout', async () => {
    const cart = TestBed.inject(CartService),
      catalog = TestBed.inject(CatalogService);
    const product = catalog.get('alfredo')!;
    cart.add(product, catalog.options(product)[0].label, 1);
    spyOn(db, 'submitOnce').and.rejectWith(Error('Unavailable option.'));
    await expectAsync(
      TestBed.inject(OrderService).place({
        contact: { name: 'a', email: 'e', phone: '1', address: '' },
        fulfillment: 'pickup',
        slot: 'today',
        payment: 'pay',
      }),
    ).toBeRejectedWithError('Unavailable option.');
    expect(cart.count()).toBe(1);
  });
});
describe('Form validators', () => {
  it('accepts only the demo card', () => {
    expect(demoCard(new FormControl('4242 4242 4242 4242'))).toBeNull();
    expect(demoCard(new FormControl('1234'))).toBeTruthy();
  });
  it('rejects expired and malformed expiry dates', () => {
    expect(expiry(new FormControl('01/20'))).toBeTruthy();
    expect(expiry(new FormControl('13/28'))).toBeTruthy();
    expect(expiry(new FormControl('12/99'))).toBeNull();
  });
  it('requires matching signup passwords', () => {
    const group = new FormGroup({
      password: new FormControl('Apassword1'),
      confirm: new FormControl('different'),
    });
    expect(passwordMatch(group)).toEqual({ passwordMatch: true });
    group.controls.confirm.setValue('Apassword1');
    expect(passwordMatch(group)).toBeNull();
  });
});
