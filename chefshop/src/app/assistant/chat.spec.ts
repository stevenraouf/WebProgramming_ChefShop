import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CatalogGuide } from './catalog-guide';
import { ChatPage } from './chat';
import { classify } from './intent-model';

describe('Offline kitchen assistant', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

  it('recognises held-out phrasing with the trained classifier', () => {
    expect(classify('Could you tell me the cost?')).toBe('price');
    expect(classify('Tell me the allergens please')).toBe('allergens');
    expect(classify('Where can I collect this?')).toBe('fulfillment');
    expect(classify('Who won yesterday?')).toBeUndefined();
  });

  it('filters by cuisine and the lower-priced legitimate variant under the stated ceiling', () => {
    const guide = TestBed.inject(CatalogGuide);
    const greek = guide.answer('Greek meals under EGP 150');
    expect(greek.links.map(l => l.path)).toEqual(['/product/souvlaki','/product/spanakopita','/product/halloumi']);
    expect(guide.answer('Greek meals up to EGP 150').links.map(l => l.path)).toContain('/product/gyro');
    expect(guide.answer('Italian meals under EGP 155').links.map(l => l.path)).toEqual(['/product/pizza']);
    expect(guide.answer('Italian meals under EGP 10').links).toEqual([]);
  });

  it('keeps product context for prices, allergens and related tools', () => {
    const guide = TestBed.inject(CatalogGuide);
    const item = guide.answer('How much is Alfredo?');
    expect(item.productKey).toBe('alfredo');
    expect(item.text).toContain('EGP 160');
    expect(item.text).toContain('EGP 200');
    expect(guide.answer('What tools are used to make it?', item.productKey).links.map(l => l.path))
      .toEqual(['/product/saucepan','/product/tongs']);
    expect(guide.answer('Does it contain milk?',item.productKey).text).toContain('Wheat · Milk');
    expect(guide.answer('How much is the pizza stone?').productKey).toBe('stone');
  });

  it('handles unknown prompts, fee navigation and keyboard-friendly clearing', async () => {
    const fixture = TestBed.createComponent(ChatPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    const root = fixture.nativeElement as HTMLElement;
    page.ask('How do I pay a module invoice?');
    expect(page.turns()[0].answer.links[0].path).toBe('/fees');
    page.ask('Who won yesterday?');
    fixture.detectChanges();
    expect(root.querySelector('[role="log"]')?.textContent).toContain('I can help with ChefShop');
    const clear = Array.from(root.querySelectorAll('button')).find(b => b.textContent.includes('Clear'))!;
    clear.click();
    fixture.detectChanges();
    expect(page.turns()).toEqual([]);
    expect(document.activeElement).toBe(root.querySelector('input'));
  });
});
