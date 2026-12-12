import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  LucideChevronLeft, LucideChevronRight, LucideCircleCheck, LucideHeart, LucideSearchX, LucideTriangleAlert,
} from '@lucide/angular';

import { AuthService } from '../../core/auth/auth.service';
import { CartService } from '../../core/cart/cart.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { MoneyPipe, NumPipe, TPipe } from '../../core/i18n/pipes';
import { messageFor } from '../../core/shop/problem';
import { ShopApi } from '../../core/shop/shop.api';
import type { Money, Product, Sku } from '../../core/shop/shop.types';
import { WishlistService } from '../../core/wishlist/wishlist.service';
import { ProductPicture } from './product-picture';
import { discountPercent, skuBadge } from './product-view';

/** The quantity stepper's top end. Kept the same as the cart's own limit (cart.page.ts), not the 99 on the board,
 * so a number chosen here is never silently reduced once it reaches the cart. */
const MAX_QUANTITY = 20;

type Section = 'description' | 'specifications' | 'delivery';

@Component({
  standalone: true,
  selector: 'app-product-page',
  imports: [
    RouterLink, ProductPicture, TPipe, MoneyPipe, NumPipe,
    LucideChevronLeft, LucideChevronRight, LucideCircleCheck, LucideHeart, LucideSearchX, LucideTriangleAlert,
  ],
  templateUrl: './product.page.html',
  styleUrls: ['./shop.scss', './product.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductPage {
  private readonly api = inject(ShopApi);
  private readonly cart = inject(CartService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);

  readonly wishlist = inject(WishlistService);

  /** Route parameter (component input binding is on). */
  readonly id = input.required<string>();

  readonly product = signal<Product | null>(null);
  readonly notFound = signal(false);
  readonly error = signal<string | null>(null);
  readonly related = signal<Product[]>([]);

  readonly selectedId = signal('');
  readonly quantity = signal(1);
  readonly optionRequired = signal(false);
  readonly shownIndex = signal(0);
  readonly viewerOpen = signal(false);
  readonly openSection = signal<Section>('description');
  readonly descriptionExpanded = signal(false);

  readonly adding = signal(false);
  readonly added = signal(false);
  readonly addError = signal<string | null>(null);
  /** Set when the price that is charged differs from the one shown when the page was opened (UX-7 "price changed"). */
  readonly priceOverride = signal<{ skuId: string; price: Money } | null>(null);

  readonly images = computed(() => this.product()?.images ?? []);
  readonly shown = computed(() => this.images()[this.shownIndex()] ?? null);
  readonly selected = computed<Sku | null>(() => {
    const p = this.product();
    if (!p) return null;
    return p.skus.find((s) => s.sku_id === this.selectedId()) ?? p.skus[0] ?? null;
  });
  /** The price actually charged, once known to differ from the one first shown. */
  readonly displayedPrice = computed<Money | null>(() => {
    const s = this.selected();
    const override = this.priceOverride();
    return override && s && override.skuId === s.sku_id ? override.price : (s?.price ?? null);
  });
  readonly off = computed(() => {
    const s = this.selected();
    return s ? discountPercent({ price: this.displayedPrice(), compare_at: s.compare_at }) : null;
  });
  readonly badge = computed(() => (this.selected() ? skuBadge(this.selected()!) : null));
  /** Which icon the stock line gets (UX-7: a check for in stock, a warning triangle for low or out). */
  readonly stockState = computed<'ok' | 'low' | 'out'>(() => {
    const s = this.selected();
    if (!s || !s.purchasable || s.availability === 'OUT_OF_STOCK') return 'out';
    return s.availability === 'LOW_STOCK' ? 'low' : 'ok';
  });
  readonly canBuy = computed(() => {
    const s = this.selected();
    return !!s && s.purchasable && s.availability !== 'OUT_OF_STOCK' && !!s.price;
  });
  /** Every SKU shares one option list (ADR-0020): no separate colour/size axes. */
  readonly hasOptions = computed(() => (this.product()?.skus.length ?? 0) > 1);

  readonly specAttributes = computed(() => (this.product()?.attributes ?? []).filter((a) => a.display.length > 0));

  constructor() {
    effect(() => {
      const id = this.id();
      this.i18n.lang(); // read again in the new language: names, descriptions and image alt text come from the catalog
      untracked(() => this.loadProduct(id));
    });
  }

  private loadProduct(id: string): void {
    this.product.set(null);
    this.notFound.set(false);
    this.error.set(null);
    this.related.set([]);
    this.shownIndex.set(0);
    this.quantity.set(1);
    this.optionRequired.set(false);
    this.addError.set(null);
    this.added.set(false);
    this.priceOverride.set(null);
    this.openSection.set('description');
    this.descriptionExpanded.set(false);

    this.api.product(id).subscribe({
      next: (p) => {
        this.product.set(p);
        const first = p.skus.find((s) => s.purchasable && s.availability !== 'OUT_OF_STOCK') ?? p.skus[0];
        this.selectedId.set(first?.sku_id ?? '');
        this.loadRelated(p);
      },
      error: (e) => {
        if (e?.status === 404) this.notFound.set(true);
        else this.error.set(messageFor(e, 'We could not load this product.'));
      },
    });
  }

  /** "More in {category}": the catalog has no "list by category" call yet (ecommerce-platform #244), so this
   * reads the first page of products and keeps the ones that share this product's nearest category. */
  private loadRelated(p: Product): void {
    const categoryId = p.category_path?.at(-1)?.category_id;
    if (!categoryId) return;
    this.api.products(null, 100).subscribe({
      next: (page) => {
        const siblings = page.items
          .filter((item) => item.id !== p.id && item.category_path?.some((c) => c.category_id === categoryId))
          .sort((a, b) => b.id.localeCompare(a.id))
          .slice(0, 4);
        // The call above answers in the catalog's own order, with no per-item category_path on the list endpoint
        // yet; where that is missing, fall back to nothing shown rather than guessing.
        this.related.set(siblings);
      },
      error: () => this.related.set([]),
    });
  }

  readonly categoryLabel = computed(() => this.product()?.category_path?.at(-1)?.name ?? '');

  select(skuId: string): void {
    this.selectedId.set(skuId);
    this.priceOverride.set(null);
    this.optionRequired.set(false);
    this.added.set(false);
  }

  changeQuantity(delta: number): void {
    this.quantity.update((n) => Math.min(MAX_QUANTITY, Math.max(1, n + delta)));
  }

  toggleSection(section: Section): void {
    this.openSection.set(this.openSection() === section ? this.openSection() : section);
  }

  openViewer(index: number): void {
    this.shownIndex.set(index);
    this.viewerOpen.set(true);
  }
  closeViewer(): void {
    this.viewerOpen.set(false);
  }
  stepImage(delta: number): void {
    const count = this.images().length;
    if (count) this.shownIndex.update((i) => (i + delta + count) % count);
  }

  add(): void {
    if (!this.auth.isLoggedIn()) {
      void this.router.navigate(['/login'], { queryParams: { redirect: this.router.url } });
      return;
    }
    if (this.hasOptions() && !this.selectedId()) {
      this.optionRequired.set(true);
      return;
    }
    const s = this.selected();
    if (!s) return;
    this.adding.set(true);
    this.added.set(false);
    this.addError.set(null);
    this.cart.add(s.sku_id, this.quantity()).subscribe({
      next: (c) => {
        this.adding.set(false);
        this.added.set(true);
        const charged = c.lines.find((l) => l.sku_id === s.sku_id)?.unit_price;
        if (charged && s.price && charged.amount_minor !== s.price.amount_minor) {
          this.priceOverride.set({ skuId: s.sku_id, price: charged });
        }
      },
      error: (e) => {
        this.adding.set(false);
        this.addError.set(messageFor(e, 'We could not add this to your cart.'));
      },
    });
  }
}
