import { describe, expect, it } from 'vitest';
import { ageGroupFor, hasSecondGesLink, instrumentsForLink, itemKey, legacyAge, linkKindsFor } from './variants';

describe('item variants', () => {
  it('age ≤ 17 → young variant (original rule, 365.25-day years)', () => {
    const now = new Date('2026-06-01T12:00:00Z');
    expect(legacyAge('2008-06-02', now)).toBe(17);
    expect(legacyAge('2008-05-30', now)).toBe(18);
    expect(ageGroupFor(17)).toBe('young');
    expect(ageGroupFor(18)).toBe('adult');
  });
  it('builds original translation keys', () => {
    expect(itemKey('CATCH', 0, { age: 'young', context: 'games' })).toBe('YOUNG_CATCH_1_games');
    expect(itemKey('NATGEN', 14, { age: 'adult', context: 'sport' })).toBe('NATGEN_15');
    expect(() => itemKey('CATCH', 19, { age: 'adult', context: 'sport' })).toThrow();
  });
});

describe('links (shouldEnableSecondLink)', () => {
  const all = ['social_inclusion', 'gender_inequality', 'GES'] as const;
  it.each([
    [all, 'didactic', true],
    [all, 'championship', true],
    [all, 'festival', false],
    [['GES'], 'didactic', false],
    [['social_inclusion'], 'didactic', false],
    [['gender_inequality', 'GES'], 'championship', true],
  ] as const)('%j / %s → %s', (objs, context, expected) => {
    expect(hasSecondGesLink({ studyObjects: objs, context })).toBe(expected);
  });
  it('splits instruments between links', () => {
    const a = { studyObjects: all, context: 'didactic' as const };
    expect(linkKindsFor(a)).toEqual(['main', 'ges']);
    expect(instrumentsForLink(a, 'main')).toEqual(['CATCH', 'NATGEN']);
    expect(instrumentsForLink(a, 'ges')).toEqual(['GES']);
    const b = { studyObjects: all, context: 'festival' as const };
    expect(instrumentsForLink(b, 'main')).toEqual(['CATCH', 'NATGEN', 'GES']);
  });
});
