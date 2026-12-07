import { Injectable, inject } from '@angular/core';
import { DatabaseService } from './database.service';
import { Product, ProductOption } from './models';
@Injectable({ providedIn: 'root' })
export class CatalogService {
  private db = inject(DatabaseService);
  get products(): Product[] {
    return this.db.products();
  }
  readonly related: Record<string, string[]> = {
    alfredo: ['pepper', 'saucepan', 'tongs'],
    bolognese: ['oregano', 'basil', 'saucepan', 'knife'],
    pesto: ['basil', 'pepper', 'mortar', 'tongs'],
    pizza: ['basil', 'oregano', 'stone', 'wheel'],
    souvlaki: ['oregano', 'thyme', 'grill', 'citrus'],
    spanakopita: ['pepper', 'thyme', 'knife', 'board'],
    gyro: ['oregano', 'paprika', 'grill', 'knife'],
    halloumi: ['sumac', 'oregano', 'grill', 'citrus'],
    taameya: ['cumin', 'coriander', 'frying', 'colander'],
    ful: ['cumin', 'dukkah', 'saucepan', 'citrus'],
    hawawshi: ['cumin', 'paprika', 'board', 'knife'],
    liver: ['cumin', 'chili', 'frying', 'knife'],
  };
  readonly allergens: Record<string, string> = {
    alfredo: 'Wheat · Milk',
    bolognese: 'Wheat · Milk',
    pesto: 'Wheat · Milk · Nuts',
    pizza: 'Wheat · Milk',
    souvlaki: 'Wheat · Milk',
    spanakopita: 'Wheat · Milk',
    gyro: 'Wheat · Milk',
    halloumi: 'Wheat · Milk',
    taameya: 'Wheat · Sesame',
    ful: 'Wheat · Sesame',
    hawawshi: 'Wheat',
    liver: 'Wheat',
    dukkah: 'Nuts · Sesame',
  };
  get(key: string): Product | undefined {
    return this.products.find((p) => p.key === key);
  }
  image(p: Product): string {
    return p.category === 'meal'
      ? 'assets/motion/' + p.key + '-meal.webp'
      : 'assets/catalog/product-' + p.key + '.png';
  }
  options(p: Product): ProductOption[] {
    return p.options || [{ label: p.unit, price: p.price }];
  }
}
