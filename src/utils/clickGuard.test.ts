import { describe, expect, it } from 'vitest';
import { isRepeatedClick } from './clickGuard';

describe('rapid click guard', () => {
  it('ignores subsequent clicks in a double click while allowing normal and keyboard activations', () => {
    expect(isRepeatedClick(0)).toBe(false);
    expect(isRepeatedClick(1)).toBe(false);
    expect(isRepeatedClick(2)).toBe(true);
  });
});
