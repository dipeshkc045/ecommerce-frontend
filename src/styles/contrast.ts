/**
 * A tiny, dependency-free resolver for the semantic colour roles in styles.css's design tokens
 * (ecommerce-platform #163), plus the WCAG relative-luminance / contrast-ratio formulas.
 * Deliberately does not pull in a CSS parser: the tokens' `:root { --name: value; }` block is
 * simple enough to read line by line, and this stays usable both from the Vitest contrast test
 * and (if ever needed) from a design-QA script.
 */

export type TokenMap = Record<string, string>;

const DECLARATION = /^\s*(--[a-zA-Z0-9-]+)\s*:\s*(.+?)\s*;?\s*$/;
const VAR_REF = /var\((--[a-zA-Z0-9-]+)\)/g;

/**
 * Extracts every `--name: value;` custom property in the given CSS — the raw colour primitives
 * in `@theme { ... }` as well as the semantic roles in `:root { ... }` that reference them — and
 * resolves every `var(--x)` chain down to a literal value. Declarations are flat (one per line)
 * in styles.css, so a line-by-line scan is enough; a real CSS parser would be overkill here.
 */
export function parseRootTokens(css: string): TokenMap {
  if (!/:root\s*{/.test(css)) throw new Error('expected a :root block in the given CSS');

  const raw: TokenMap = {};
  for (const line of css.split('\n')) {
    const match = DECLARATION.exec(line);
    if (match) raw[match[1]] = match[2];
  }

  const resolved: TokenMap = {};
  const resolve = (name: string, seen: Set<string>): string => {
    if (resolved[name]) return resolved[name];
    if (seen.has(name)) throw new Error(`circular var() reference at ${name}`);
    const value = raw[name];
    if (value === undefined) throw new Error(`token ${name} is not defined in :root`);
    seen.add(name);
    const out = value.replace(VAR_REF, (_, ref: string) => resolve(ref, seen));
    resolved[name] = out;
    return out;
  };

  for (const name of Object.keys(raw)) resolve(name, new Set());
  return resolved;
}

/** #rgb, #rrggbb or #rrggbbaa (alpha is ignored: every semantic colour role here is opaque). */
function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace('#', '');
  const expand = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  const r = parseInt(expand.slice(0, 2), 16);
  const g = parseInt(expand.slice(2, 4), 16);
  const b = parseInt(expand.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) throw new Error(`not a hex colour: ${hex}`);
  return [r, g, b];
}

/** WCAG relative luminance (https://www.w3.org/TR/WCAG21/#dfn-relative-luminance). */
function relativeLuminance([r, g, b]: [number, number, number]): number {
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const [rl, gl, bl] = [channel(r), channel(g), channel(b)];
  return 0.2126 * rl + 0.7152 * gl + 0.0722 * bl;
}

/** WCAG contrast ratio between two resolved colour values (hex strings), 1 (none) to 21 (max). */
export function contrastRatio(colorA: string, colorB: string): number {
  const la = relativeLuminance(hexToRgb(colorA));
  const lb = relativeLuminance(hexToRgb(colorB));
  const [lighter, darker] = la >= lb ? [la, lb] : [lb, la];
  return (lighter + 0.05) / (darker + 0.05);
}
