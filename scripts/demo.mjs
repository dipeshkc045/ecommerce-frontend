// `npm run demo`: the storefront with sample data shaped like the Figma boards, so every section shows without
// the backend. Sign-in, cart and orders are not part of it.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';

const PORT = 8190;
const npr = (amount_minor) => ({ amount_minor, currency: 'NPR' });
const id = (n) => `0190a1b2-0000-7000-8000-0000000000${String(n).padStart(2, '0')}`;
// A 1x1 transparent PNG: enough to exercise the gallery/thumbnails/viewer without a real asset pipeline.
const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const image = (alt) => ({ alt, width: 600, height: 600, src: PIXEL, sources: [] });
const product = (n, sale, availability = 'IN_STOCK') => ({
  id: id(n), name: 'Wireless earbuds with case, 30 h battery', description: 'Sample product.', images: [], attributes: [],
  category_path: [{ category_id: id(81), name: 'Audio', slug: 'audio' }],
  skus: [{ sku_id: id(n + 50), sku_code: `DEMO-${n}`, option: null, price: npr(249900), compare_at: sale ? npr(320000) : null, availability, purchasable: true }],
});
const products = [
  product(1, true), product(2, true), product(3, true), product(4, true, 'LOW_STOCK'),
  product(5), product(6), product(7), product(8),
];
// Replace #1 with a fully worked example, matching the UX-7 boards: options, images, attributes, brand.
products[0] = {
  id: id(1), name: 'Wireless earbuds with case, 30 h battery, IPX5',
  description: 'Water-resistant (IPX5) wireless earbuds with up to 30 hours of battery including the case. '
    + 'Two microphones per earbud for clear calls. Sample product for local testing; not a real listing.',
  brand: { brand_id: id(95), name: 'Soundcore', slug: 'soundcore' },
  category_path: [{ category_id: id(80), name: 'Electronics', slug: 'electronics' }, { category_id: id(81), name: 'Audio', slug: 'audio' }],
  attributes: [
    { code: 'water_resistance', label: 'Water resistance', unit: null, value: 'IPX5', display: ['IPX5'] },
    { code: 'battery_life', label: 'Battery life', unit: 'h', value: 30, display: ['30'] },
  ],
  images: [image('Earbuds, front'), image('Earbuds, case open'), image('Earbuds in the ear'), image('Case, closed'), image('In the box')],
  skus: [
    { sku_id: id(51), sku_code: 'DEMO-1-BLACK', option: 'Black', price: npr(249900), compare_at: npr(320000), availability: 'IN_STOCK', purchasable: true },
    { sku_id: id(61), sku_code: 'DEMO-1-WHITE', option: 'White', price: npr(249900), compare_at: npr(320000), availability: 'IN_STOCK', purchasable: true },
    { sku_id: id(62), sku_code: 'DEMO-1-BLUE', option: 'Blue', price: npr(249900), compare_at: npr(320000), availability: 'OUT_OF_STOCK', purchasable: false },
  ],
};
const categories = [
  ['electronics', 'Electronics', 'इलेक्ट्रोनिक्स'], ['audio', 'Audio', 'अडियो'], ['fashion', 'Fashion', 'फेसन'], ['home', 'Home', 'घर'],
  ['kitchen', 'Kitchen', 'भान्सा'], ['grocery', 'Grocery', 'किराना'], ['beauty', 'Beauty', 'सौन्दर्य'],
];

createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const ne = url.searchParams.get('locale') === 'ne';
  const path = url.pathname.replace('/web/v1', '');
  const body =
    path === '/products' ? { items: products, next_cursor: null, has_more: false }
    : path.startsWith('/products/') ? products.find((p) => path.endsWith(p.id))
    : path === '/categories/tree' ? { items: categories.map(([slug, en, local], i) => ({ category_id: id(80 + i), slug, name: ne ? local : en, children: [] })) }
    : path === '/content/banners' ? { items: [{ banner_id: id(90), text: ne ? 'फोनमा दशैं अफर' : 'Dashain deals on phones', link: '/products', image_asset_id: null, display_order: 0 }] }
    : path === '/search' ? { items: products.map((p) => ({ product_id: p.id, name: p.name, price: { min: p.skus[0].price, max: p.skus[0].price } })) }
    : null;
  res.writeHead(body ? 200 : 404, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body ?? { status: 404 }));
}).listen(PORT, () => {
  spawn('npx ng serve --proxy-config proxy.demo.json --port 4210', {
    stdio: 'inherit', shell: true, env: { ...process.env, COMMERCE_API_URL: `http://localhost:${PORT}` },
  }).on('exit', (code) => process.exit(code ?? 0));
});
