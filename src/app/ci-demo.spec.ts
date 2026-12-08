import { describe, expect, it } from 'vitest';

describe('CI gate demonstration', () => {
  it('fails on purpose and is reverted right after', () => {
    expect(1).toBe(2);
  });
});
