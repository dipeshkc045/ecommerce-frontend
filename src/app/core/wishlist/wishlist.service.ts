import { Injectable, effect, inject, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';

import { AuthService } from '../auth/auth.service';
import { messageFor } from '../shop/problem';
import { ShopApi } from '../shop/shop.api';
import type { Wishlist } from '../shop/shop.types';

/** The hearts on product cards: the customer's first wishlist, made on the first save. Signed out, it asks to sign in. */
@Injectable({ providedIn: 'root' })
export class WishlistService {
  private readonly api = inject(ShopApi);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly saved = signal<ReadonlySet<string>>(new Set());
  /** The sentence to show for the sku a toggle last failed on; cleared the moment any toggle succeeds. */
  readonly error = signal<{ skuId: string; message: string } | null>(null);
  /** Skus with a toggle in flight, so a fast double-click does not fire two requests for the same sku. */
  private readonly pending = signal<ReadonlySet<string>>(new Set());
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

  isPending(skuId: string): boolean {
    return this.pending().has(skuId);
  }

  toggle(skuId: string): void {
    if (!this.auth.isLoggedIn()) {
      void this.router.navigate(['/login'], { queryParams: { redirect: this.router.url } });
      return;
    }
    if (this.pending().has(skuId)) return;
    this.setPending(skuId, true);
    const done = {
      next: (list: Wishlist) => {
        this.setPending(skuId, false);
        this.error.set(null);
        this.use(list);
      },
      error: (e: unknown) => {
        this.setPending(skuId, false);
        this.error.set({ skuId, message: messageFor(e, 'We could not save that. Try again.') });
      },
    };
    const listId = this.listId;
    if (this.saved().has(skuId)) {
      if (!listId) return done.error(new Error('no wishlist to remove from'));
      this.api.removeFromWishlist(listId, skuId).subscribe(done);
    } else if (listId) {
      this.api.addToWishlist(listId, skuId).subscribe(done);
    } else {
      const id = crypto.randomUUID();
      this.api.saveWishlist(id, 'Favourites').subscribe({
        next: () => this.api.addToWishlist(id, skuId).subscribe(done),
        error: done.error,
      });
    }
  }

  private setPending(skuId: string, on: boolean): void {
    const next = new Set(this.pending());
    if (on) next.add(skuId); else next.delete(skuId);
    this.pending.set(next);
  }

  private use(list: Wishlist | undefined): void {
    if (!list) return;
    this.listId = list.wishlist_id;
    this.saved.set(new Set(list.items.map((i) => i.sku_id)));
  }
}
