import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HttpTestingController } from '@angular/common/http/testing';
import { testProviders } from '../core/test-storage';
import { ChatPage } from './chat';

describe('Kitchen assistant', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [ChatPage],
      providers: [provideRouter([]), ...testProviders],
    }),
  );
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('posts locally by default, displays product links and keeps only the product key for a follow-up', async () => {
    const fixture = TestBed.createComponent(ChatPage),
      page = fixture.componentInstance,
      http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/chat/options').flush({ hostedAvailable: true });
    const first = page.ask('Alfredo?');
    const req = http.expectOne('/api/chat');
    expect(req.request.body).toEqual({ message: 'Alfredo?', engine: 'local', productKey: null });
    req.flush({
      text: 'Regular portion EGP 160',
      links: [{ label: 'See Alfredo', path: '/product/alfredo' }],
      engine: 'local',
      productKey: 'alfredo',
    });
    await first;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('a').getAttribute('href')).toContain(
      '/product/alfredo',
    );
    const second = page.ask('What does it cost?');
    const next = http.expectOne('/api/chat');
    expect(next.request.body.productKey).toBe('alfredo');
    expect(next.request.body.history).toBeUndefined();
    next.flush({ text: 'EGP 160', links: [], engine: 'local', productKey: 'alfredo' });
    await second;
    page.clear();
    expect(page.turns()).toEqual([]);
  });

  it('recovers from a failed request and prevents duplicate messages while waiting', async () => {
    const page = TestBed.createComponent(ChatPage).componentInstance,
      http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/chat/options').flush({ hostedAvailable: false });
    const first = page.ask('How do I pay a fee?');
    await page.ask('How do I pay a fee?');
    http
      .expectOne('/api/chat')
      .flush({ message: 'Too many requests.' }, { status: 429, statusText: 'Rate limit' });
    await first;
    expect(page.turns().length).toBe(1);
    expect(page.turns()[0].error).toContain('Too many requests');
    expect(page.busy()).toBeFalse();
  });
});
