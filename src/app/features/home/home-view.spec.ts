import { describe, expect, it } from 'vitest';

import type { Product, Sku } from '../../core/shop/shop.types';
import { toCard } from './home-view';

const npr = (amount_minor: number) => ({ amount_minor, currency: 'NPR' });
const sku = (over: Partial<Sku>): Sku => ({
  sku_id: 's', sku_code: 'c', option: null, price: npr(249900), compare_at: null,
  availability: 'IN_STOCK', purchasable: true, ...over,
});
const product = (...skus: Sku[]): Product => ({ id: 'p', name: 'Earbuds', description: null, skus });

describe('toCard', () => {
  it('rounds the discount down and keeps the regular price', () => {
    const card = toCard(product(sku({ compare_at: npr(320000) })));
    expect(card.off).toBe(21); // 21.9 percent
    expect(card.was).toEqual(npr(320000));
  });

  it('shows no badge under five percent', () => {
    expect(toCard(product(sku({ compare_at: npr(260000) }))).off).toBeNull();
  });

  it('says few left only when nothing buyable is plentiful', () => {
    expect(toCard(product(sku({ availability: 'LOW_STOCK' }))).lowStock).toBe(true);
    expect(toCard(product(sku({ availability: 'LOW_STOCK' }), sku({}))).lowStock).toBe(false);
  });

  it('marks a product with nothing to buy as sold out', () => {
    expect(toCard(product(sku({ availability: 'OUT_OF_STOCK' }))).soldOut).toBe(true);
  });

  it('has no price, and is sold out, when every sku has none to sell', () => {
    const card = toCard(product(sku({ price: null })));
    expect(card.price).toBeNull();
    expect(card.soldOut).toBe(true);
  });

  it('has no price when there are no skus at all', () => {
    const card = toCard(product());
    expect(card.price).toBeNull();
    expect(card.was).toBeNull();
    expect(card.soldOut).toBe(true);
    expect(card.skuId).toBeNull();
  });

  it('shows no discount when the compare-at price is not above the price', () => {
    expect(toCard(product(sku({ compare_at: npr(249900) }))).off).toBeNull();
    expect(toCard(product(sku({ compare_at: npr(100000) }))).off).toBeNull();
  });

  it('is sold out when the only sku is not purchasable, even if it shows stock', () => {
    // A hidden or discontinued variant: purchasable false, but availability is not OUT_OF_STOCK.
    expect(toCard(product(sku({ purchasable: false, availability: 'IN_STOCK' }))).soldOut).toBe(true);
  });

  it('picks the cheapest buyable sku’s price, ignoring unpurchasable ones', () => {
    const card = toCard(product(
      sku({ sku_id: 'cheap-but-unbuyable', price: npr(1), purchasable: false }),
      sku({ sku_id: 'buyable', price: npr(249900) }),
    ));
    expect(card.price).toEqual(npr(249900));
    expect(card.skuId).toBe('buyable');
  });
});
