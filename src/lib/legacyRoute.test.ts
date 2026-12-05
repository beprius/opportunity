import { describe, expect, it } from 'vitest';
import { legacyRoute } from './legacyRoute';

describe('legacy path URLs', () => {
  const base = '/opportunity-2.0/';
  it('reads the ?p= parameter written by 404.html', () => {
    expect(legacyRoute('https://x.github.io/opportunity-2.0/?p=%2Fq%2F5f8d0d55b54764421b7156c9', base)).toBe('/q/5f8d0d55b54764421b7156c9');
  });
  it('converts direct paths', () => {
    expect(legacyRoute('https://x.github.io/opportunity-2.0/q/5f8d0d55b54764421b7156c9/s', base)).toBe('/q/5f8d0d55b54764421b7156c9/s');
  });
  it('leaves normal URLs alone', () => {
    expect(legacyRoute('https://x.github.io/opportunity-2.0/', base)).toBeNull();
    expect(legacyRoute('https://x.github.io/opportunity-2.0/index.html', base)).toBeNull();
    expect(legacyRoute('https://x.github.io/opportunity-2.0/#/welcome', base)).toBeNull();
  });
});
