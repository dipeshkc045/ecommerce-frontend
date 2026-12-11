import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { contrastRatio, parseRootTokens, type TokenMap } from './contrast';

/**
 * Reads the design tokens straight out of styles.css (ecommerce-platform #163, UX-3 #145) and
 * fails the build when a semantic colour pair drops below the threshold the design asked for:
 * text roles on surfaces and tints at 4.5:1, borders/focus rings at 3:1. To check this test
 * actually catches a regression, change one token to a failing value, confirm this spec fails,
 * then revert — it is not re-asserted here since Vitest has no "expect a future run to fail"
 * primitive.
 *
 * The tokens live in styles.css itself, not a separate tokens.css: Angular's build does not run
 * an `@theme` block through Tailwind's compiler when it arrives via a CSS `@import` of a sibling
 * file (see the comment above `@theme` in styles.css), so there is only the one copy to read.
 */
const css = readFileSync(join(import.meta.dirname, '..', 'styles.css'), 'utf-8');
const tokens: TokenMap = parseRootTokens(css);

function ratio(fg: string, bg: string): number {
  return contrastRatio(tokens[fg], tokens[bg]);
}

describe('design token contrast (styles.css)', () => {
  const textSurfaces = ['--surface-page', '--surface-raised', '--surface-subtle', '--surface-muted'];
  const tintedBackgrounds = ['--brand-primary-subtle', '--accent-deal-subtle'];

  for (const fg of ['--fg-primary', '--fg-secondary', '--fg-link']) {
    for (const bg of [...textSurfaces, ...tintedBackgrounds]) {
      it(`${fg} on ${bg} reaches 4.5:1`, () => {
        expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5);
      });
    }
  }

  // fg-tertiary is only ever used on the page and raised surfaces (today it clears the page
  // background by 0.01 — see the ticket's "Today" note), so it is only checked there.
  for (const bg of ['--surface-page', '--surface-raised']) {
    it(`--fg-tertiary on ${bg} reaches 4.5:1`, () => {
      expect(ratio('--fg-tertiary', bg)).toBeGreaterThanOrEqual(4.5);
    });
  }

  for (const brandBg of ['--brand-primary', '--brand-primary-hover', '--brand-primary-pressed']) {
    it(`--fg-on-brand on ${brandBg} reaches 4.5:1`, () => {
      expect(ratio('--fg-on-brand', brandBg)).toBeGreaterThanOrEqual(4.5);
    });
  }

  const statusPairs: Array<[string, string]> = [
    ['--status-success', '--status-success-bg'],
    ['--status-error', '--status-error-bg'],
    ['--status-warning', '--status-warning-bg'],
    ['--status-info', '--status-info-bg'],
  ];
  for (const [fg, bg] of statusPairs) {
    it(`${fg} on ${bg} reaches 4.5:1`, () => {
      expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5);
    });
  }

  it('--accent-on-deal on --accent-deal reaches 4.5:1', () => {
    expect(ratio('--accent-on-deal', '--accent-deal')).toBeGreaterThanOrEqual(4.5);
  });

  for (const line of ['--line-strong', '--line-focus']) {
    it(`${line} on --surface-page reaches 3:1`, () => {
      expect(ratio(line, '--surface-page')).toBeGreaterThanOrEqual(3);
    });
  }
});
