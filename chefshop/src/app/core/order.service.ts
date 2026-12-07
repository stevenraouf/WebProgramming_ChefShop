import { Injectable, inject } from '@angular/core';
import { CartService } from './cart.service';
import { DatabaseService } from './database.service';
import { StorageService } from './storage.service';
import { Order } from './models';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private cart = inject(CartService);
  private db = inject(DatabaseService);
  private storage = inject(StorageService);
  async place(data: Pick<Order, 'contact' | 'fulfillment' | 'slot' | 'payment'>): Promise<Order> {
    if (!this.cart.count()) throw Error('Your bag is empty.');
    const items = this.cart
      .lines()
      .map(({ productKey, option, qty }) => ({ productKey, option, qty }));
    const order = await this.db.submitOnce<Order>('orders', { ...data, items });
    this.cart.clear();
    this.storage.remove('checkout', true);
    return order;
  }
  get(id: string): Promise<Order> {
    return this.db.request('GET', 'orders/' + encodeURIComponent(id));
  }
  history(): Order[] {
    return this.db.data().orders.filter((o) => o.userId === this.db.user()?.id);
  }
}
