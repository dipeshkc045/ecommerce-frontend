import type { Money, Product, Sku } from '../../core/shop/shop.types';

export interface Card {
  id: string;
  name: string;
  image: NonNullable<Product['images']>[number] | null;
  price: Money | null;
  /** The regular price, only while a sale applies. */
  was: Money | null;
  /** Whole percent off, rounded down so it never overstates; null under 5 percent (rule from UX-7). */
  off: number | null;
  lowStock: boolean;
  soldOut: boolean;
  /** What the heart saves: the variant whose price is shown. */
  skuId: string | null;
}

const cheapest = (skus: Sku[]): Sku | null =>
  skus
    .filter((s) => s.purchasable && s.price)
    .reduce<Sku | null>((best, s) => (!best || s.price!.amount_minor < best.price!.amount_minor ? s : best), null);

export function toCard(p: Product): Card {
  const sku = cheapest(p.skus);
  const price = sku?.price ?? null;
  const was = price && sku?.compare_at && sku.compare_at.amount_minor > price.amount_minor ? sku.compare_at : null;
  const percent = was && price ? Math.floor(((was.amount_minor - price.amount_minor) * 100) / was.amount_minor) : 0;
  // A sku with no price cannot really be bought yet, whatever its stock says.
  const buyable = p.skus.filter((s) => s.purchasable && s.price && s.availability !== 'OUT_OF_STOCK');
  return {
    id: p.id,
    name: p.name,
    image: p.images?.[0] ?? null,
    price,
    was,
    off: percent >= 5 ? percent : null,
    lowStock: buyable.length > 0 && buyable.every((s) => s.availability === 'LOW_STOCK'),
    soldOut: buyable.length === 0,
    skuId: sku?.sku_id ?? p.skus[0]?.sku_id ?? null,
  };
}
