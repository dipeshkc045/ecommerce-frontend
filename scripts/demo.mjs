// `npm run demo`: the storefront with sample data shaped like the Figma boards, so every section shows without
// the backend. Sign-in, cart and orders are not part of it.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';

const PORT = 8190;
const npr = (amount_minor) => ({ amount_minor, currency: 'NPR' });
const id = (n) => `0190a1b2-0000-7000-8000-0000000000${String(n).padStart(2, '0')}`;
const product = (n, sale, availability = 'IN_STOCK') => ({
  id: id(n), name: 'Wireless earbuds with case, 30 h battery', description: 'Sample product.', images: [], attributes: [],
  skus: [{ sku_id: id(n + 50), sku_code: `DEMO-${n}`, option: null, price: npr(249900), compare_at: sale ? npr(320000) : null, availability, purchasable: true }],
});
const products = [
  product(1, true), product(2, true), product(3, true), product(4, true, 'LOW_STOCK'),
  product(5), product(6), product(7), product(8),
];
const categories = [
  ['phones', 'Phones', 'फोन'], ['audio', 'Audio', 'अडियो'], ['fashion', 'Fashion', 'फेसन'], ['home', 'Home', 'घर'],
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
