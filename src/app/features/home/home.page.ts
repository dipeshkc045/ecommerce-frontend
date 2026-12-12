import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  LucideBanknote, LucideChevronRight, LucideHeart, LucideHouse, LucideLayoutGrid, LucideMapPin, LucidePackage,
  LucideSmartphone, LucideStar, LucideTag, LucideTruck,
  LucideTriangleAlert, LucideWallet,
} from '@lucide/angular';

import { I18nService } from '../../core/i18n/i18n.service';
import { MoneyPipe, NumPipe, TPipe } from '../../core/i18n/pipes';
import { ShopApi } from '../../core/shop/shop.api';
import type { Banner, CategoryNode } from '../../core/shop/shop.types';
import { ProductPicture } from '../shop/product-picture';
import { DistrictPicker } from '../../core/shop/district-picker';
import { WishlistService } from '../../core/wishlist/wishlist.service';
import { SHOP_CONTENT } from './home-content';
import { type Card, toCard } from './home-view';

const RAIL = 4;
const ICONS: Record<string, string> = {
  phones: 'phone', audio: 'star', fashion: 'tag', clothing: 'tag', home: 'home', beauty: 'heart',
};

/** The landing page, after UX-5 (ecommerce-platform #147, #170). Rails load and fail on their own. */
@Component({
  standalone: true,
  selector: 'app-home-page',
  imports: [
    NgTemplateOutlet, RouterLink, ProductPicture, TPipe, MoneyPipe, NumPipe,
    LucideBanknote, LucideChevronRight, LucideHeart, LucideHouse, LucideLayoutGrid, LucideMapPin, LucidePackage,
  LucideSmartphone, LucideStar, LucideTag, LucideTruck,
    LucideTriangleAlert, LucideWallet, DistrictPicker,
  ],
  templateUrl: './home.page.html',
  styleUrl: './home.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePage {
  private readonly api = inject(ShopApi);
  private readonly i18n = inject(I18nService);

  readonly wishlist = inject(WishlistService);
  readonly content = SHOP_CONTENT;
  readonly cards = signal<Card[] | null>(null);
  readonly failed = signal(false);
  /** null while the first request is in flight, so the nav can reserve its space instead of popping in (CLS). */
  readonly categories = signal<CategoryNode[] | null>(null);
  readonly banner = signal<Banner | null>(null);

  readonly deals = computed(() => (this.cards() ?? []).filter((c) => c.off !== null).slice(0, RAIL));
  /** Newest first: product ids are time-ordered (UUIDv7). Exact while the catalog fits in one page of 100. */
  readonly arrivals = computed(() => {
    const shown = new Set(this.deals().map((c) => c.id));
    return (this.cards() ?? []).filter((c) => !shown.has(c.id)).sort((a, b) => b.id.localeCompare(a.id)).slice(0, RAIL);
  });
  readonly bestOff = computed(() => Math.max(0, ...this.deals().map((c) => c.off ?? 0)));

  icon(slug: string): string {
    return ICONS[slug] ?? 'package';
  }

  constructor() {
    // Again whenever the language changes: names come from the server in that language
    effect(() => {
      const lang = this.i18n.lang();
      untracked(() => {
        this.loadProducts();
        this.api.categories().subscribe({ next: (t) => this.categories.set(t.items), error: () => this.categories.set([]) });
        this.api.banners('home-hero', lang).subscribe({
          next: (b) => this.banner.set(b.items.find((x) => x.link.startsWith('/') && !x.link.startsWith('//')) ?? null),
          error: () => this.banner.set(null),
        });
      });
    });
  }

  loadProducts(): void {
    this.failed.set(false);
    this.api.products(null, 100).subscribe({
      next: (page) => this.cards.set(page.items.map(toCard)),
      error: () => this.failed.set(true),
    });
  }
}
