import { Injectable, inject } from '@angular/core';
import { CatalogService } from '../core/catalog.service';
import { Product } from '../core/models';
import { classify } from './intent-model';

type Link = { label: string; path: string };
export interface Answer { text: string; links: Link[]; productKey?: string }

const categoryWords: [Product['category'], RegExp][] = [
  ['essential', /\b(essentials?|uniforms?|kits?)\b/i],
  ['tool', /\b(tools?|equipment|utensils?)\b/i],
  ['spice', /\b(spices?|seasonings?)\b/i],
  ['meal', /\b(meals?|menu|sandwiches|pastas?|pizzas?|lunch|dinner|food)\b/i],
];
const cuisines: [string, RegExp][] = [
  ['Greece', /\b(greek|greece)\b/i],
  ['Italy', /\b(italian|italy)\b/i],
  ['Egypt', /\b(egyptian|egypt)\b/i],
];
const link = (p: Product): Link => ({ label: p.name, path: '/product/' + p.key });

@Injectable({ providedIn: 'root' })
export class CatalogGuide {
  private readonly catalog = inject(CatalogService);

  private named(text: string): Product | undefined {
    const normalized = ' ' + text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
    // Prefer "pizza stone" or "knife kit" over the shorter product names they contain.
    let best = 0;
    let found: Product | undefined;
    for (const product of this.catalog.products) {
      for (const label of [product.key.replace(/-/g, ' '), product.name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()]) {
        if (label.length > best && normalized.includes(' ' + label + ' ')) {
          found = product;
          best = label.length;
        }
      }
    }
    return found;
  }

  answer(text: string, previousKey?: string): Answer {
    const intent = classify(text);
    const named = this.named(text);
    const region = cuisines.find(([, pattern]) => pattern.test(text))?.[0];
    const category = categoryWords.find(([, pattern]) => pattern.test(text))?.[0];
    const budget = text.match(/\b(under|below|less than|up to|at most|no more than|max(?:imum)?)\s*(?:egp\s*)?(\d+(?:\.\d{1,2})?)/i);
    const previous = previousKey ? this.catalog.get(previousKey) : undefined;
    const item = named || previous;

    if (intent === 'fulfillment') return {
      text: 'At checkout, choose campus pickup for free collection or delivery for EGP 30. Choose an available time slot before placing your demo order.',
      links: [{ label: 'Open bag', path: '/cart' }],
    };
    if (intent === 'fees') return {
      text: 'Sign in with your student account, open Student Fees and choose an outstanding module invoice. After a demo payment, open its receipt in your fee history.',
      links: [{ label: 'Student fees', path: '/fees' }],
    };

    const asksForList = Boolean(region || budget || intent === 'browse' || (!item && category));
    if (!named && asksForList && !(previous && (intent === 'related' || intent === 'allergens'))) {
      const chosen = category || 'meal';
      const matches = this.catalog.products.filter(p => {
        if (p.category !== chosen || (region && p.region !== region)) return false;
        const price = Math.min(...this.catalog.options(p).map(o => o.price));
        if (!budget) return true;
        return /^(under|below|less than)$/i.test(budget[1]) ? price < +budget[2] : price <= +budget[2];
      });
      const description = [region, { meal: 'meals', tool: 'kitchen tools', spice: 'spices', essential: 'student essentials' }[chosen]].filter(Boolean).join(' ');
      if (!matches.length) return { text: 'I found no ' + description + ' matching that request. Try a higher budget or another cuisine.', links: [] };
      const first = matches.slice(0, 5);
      const names = first.map(p => p.name + ' (from EGP ' + Math.min(...this.catalog.options(p).map(o => o.price)) + ')');
      return {
        text: (matches.length > first.length ? 'Here are five of the ' + matches.length + ' matching ' : 'Matching ') + description + ': ' + names.join(', ') + '.',
        links: first.map(link), productKey: first.length === 1 ? first[0].key : undefined,
      };
    }
    if (item && (named || ['price','related','allergens','details'].includes(intent || ''))) {
      if (intent === 'related') {
        let related = (this.catalog.related[item.key] || []).map(key => this.catalog.get(key)!).filter(Boolean);
        if (category === 'tool' || category === 'spice') related = related.filter(p => p.category === category);
        return { productKey: item.key, links: related.map(link), text: related.length ?
          'To recreate ' + item.name + ', browse ' + related.map(p => p.name).join(', ') + '.' :
          'There are no matching linked products listed for ' + item.name + '.' };
      }
      if (intent === 'allergens') return {
        text: this.catalog.allergens[item.key] ? item.name + ' lists these allergens: ' + this.catalog.allergens[item.key] + '.'
          : 'The catalog has no allergen entry for ' + item.name + '. Ask the kitchen before ordering if you have an allergy.',
        links: [link(item)], productKey: item.key,
      };
      return {
        text: item.name + '. ' + (intent === 'price' ? '' : item.copy + ' ') +
          this.catalog.options(item).map(o => o.label + ': EGP ' + o.price).join('; ') + '.',
        links: [link(item)], productKey: item.key,
      };
    }
    if (['related','price','allergens','details'].includes(intent || '')) return {
      text: 'Which ChefShop product do you mean? Try “Fettuccine Alfredo” or “taameya”.', links: [],
    };
    return { text: 'I can help with ChefShop products, ingredient and tool links, or campus pickup. Try “Greek meals under EGP 150”.', links: [] };
  }
}
