import { describe, expect, it } from 'vitest';
import { neutraliseFormulas } from './exportService';

describe('export formula protection', () => {
  it('prefixes dangerous text but keeps numbers and normal text', () => {
    const t = neutraliseFormulas({ headers: ['a'], rows: [['=1+1', '-5', '-x', '+34 600', '@SUM', 'Spain', 3, '-2.5']] });
    expect(t.rows[0]).toEqual(["'=1+1", '-5', "'-x", "'+34 600", "'@SUM", 'Spain', 3, '-2.5']);
  });
});
