import { Injectable, effect, inject, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';

import { AuthService } from '../auth/auth.service';
import { ShopApi } from '../shop/shop.api';
import type { Wishlist } from '../shop/shop.types';

/** The hearts on product cards: the customer's first wishlist, made on the first save. Signed out, it asks to sign in. */
@Injectable({ providedIn: 'root' })
export class WishlistService {
  private readonly api = inject(ShopApi);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly saved = signal<ReadonlySet<string>>(new Set());
  private listId: string | null = null;

  constructor() {
    this.auth.ensureLoaded();
    effect(() => {
      const signedIn = this.auth.isLoggedIn();
      untracked(() => {
        this.listId = null;
        this.saved.set(new Set());
        if (signedIn) this.api.wishlists().subscribe({ next: (r) => this.use(r.items[0]), error: () => {} });
      });
    });
  }

  toggle(skuId: string): void {
    if (!this.auth.isLoggedIn()) {
      void this.router.navigate(['/login'], { queryParams: { redirect: this.router.url } });
      return;
    }
    const done = { next: (list: Wishlist) => this.use(list), error: () => {} };
    if (this.saved().has(skuId)) {
      this.api.removeFromWishlist(this.listId!, skuId).subscribe(done);
    } else if (this.listId) {
      this.api.addToWishlist(this.listId, skuId).subscribe(done);
    } else {
      const id = crypto.randomUUID();
      this.api.saveWishlist(id, 'Favourites').subscribe({
        next: () => this.api.addToWishlist(id, skuId).subscribe(done),
        error: () => {},
      });
    }
  }

  private use(list: Wishlist | undefined): void {
    if (!list) return;
    this.listId = list.wishlist_id;
    this.saved.set(new Set(list.items.map((i) => i.sku_id)));
  }
}
