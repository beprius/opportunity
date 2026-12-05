import { describe, expect, it } from 'vitest';
import { birthIso, buildPayload, initialState, isLegacyActivityId, isToken, itemVariantFor, missingItems, stepsFor, validateIdentification, validatePersonal } from './flow';

describe('questionnaire flow', () => {
  it('orders steps as the original and skips personal data for returning participants', () => {
    expect(stepsFor(['CATCH', 'NATGEN', 'GES'], false)).toEqual(['language', 'identification', 'personal', 'CATCH', 'NATGEN', 'GES', 'difficulty']);
    expect(stepsFor(['GES'], true)).toEqual(['language', 'identification', 'GES', 'difficulty']);
    expect(stepsFor(['NATGEN'], null)).toContain('personal');
  });

  it('validates birth dates (real, not future, ≥1900)', () => {
    const today = new Date('2026-06-01T10:00:00Z');
    expect(birthIso({ day: 29, month: 2, year: 2012 }, today)).toBe('2012-02-29');
    expect(birthIso({ day: 29, month: 2, year: 2013 }, today)).toBeNull();
    expect(birthIso({ day: 31, month: 4, year: 2010 }, today)).toBeNull();
    expect(birthIso({ day: 2, month: 6, year: 2026 }, today)).toBeNull();
    expect(birthIso({ day: 1, month: 6, year: 2026 }, today)).toBe('2026-06-01');
    expect(birthIso({ day: 1, month: 1, year: 1899 }, today)).toBeNull();
    expect(birthIso({ day: null, month: 1, year: 2000 }, today)).toBeNull();
  });

  it('requires a 4-character code (lowercased) like the original', () => {
    const s = initialState('en');
    s.birth = { day: 1, month: 1, year: 2010 };
    s.code = 'AB1';
    expect(validateIdentification(s)).toEqual(['min_length']);
    s.code = ' AB12 ';
    expect(validateIdentification(s)).toEqual([]);
  });

  it('validates personal information', () => {
    expect(validatePersonal({ gender: 'non_binary', birthCountry: 'x', fatherBirthCountry: 'x', motherBirthCountry: 'x', motherTongue: ' ' }))
      .toEqual(['gender', 'motherTongue']);
  });

  it('chooses the item variant with the original age rule', () => {
    expect(itemVariantFor('2009-06-02', 'traditional', new Date('2026-06-01T00:00:00Z'))).toEqual({ age: 'young', context: 'games' });
    expect(itemVariantFor('2008-01-01', 'sport', new Date('2026-06-01T00:00:00Z'))).toEqual({ age: 'adult', context: 'sport' });
  });

  it('builds the submission payload only with the link instruments', () => {
    const s = initialState('es');
    s.code = 'AbCd'; s.birth = { day: 3, month: 4, year: 2011 }; s.known = false; s.difficulty = 2;
    s.personal = { gender: 'female', birthCountry: ' ES ', fatherBirthCountry: 'ES', motherBirthCountry: 'MA', motherTongue: 'es' };
    s.answers.GES = [1, 2, 3, 4, 7];
    s.answers.gesObservations = '  ';
    const p = buildPayload(s, ['GES']);
    expect(p).toMatchObject({ code: 'abcd', birth_date: '2011-04-03', lang: 'es', difficulty: 2, gender: 'female', birth_country: 'ES', ges: [1, 2, 3, 4, 7] });
    expect(p.catch).toBeUndefined();
    expect(p.ges_observations).toBeUndefined();
    expect(p.client_submission_id).toMatch(/^[0-9a-f-]{36}$/);
    expect(() => buildPayload(s, ['CATCH'])).toThrow('incomplete');
  });

  it('omits personal data for known participants', () => {
    const s = initialState('en');
    s.code = 'abcd'; s.birth = { day: 3, month: 4, year: 2011 }; s.known = true; s.difficulty = 0;
    s.answers.NATGEN = Array(15).fill(4);
    const p = buildPayload(s, ['NATGEN']);
    expect(p.gender).toBeUndefined();
    expect(p.natgen).toHaveLength(15);
  });

  it('detects missing items and link formats', () => {
    expect(missingItems([1, null, 0, null])).toEqual([1, 3]);
    expect(isLegacyActivityId('5f8d0d55b54764421b7156c9')).toBe(true);
    expect(isToken('0123456789abcdef0123456789abcdef')).toBe(true);
    expect(isToken('5f8d0d55b54764421b7156c9')).toBe(false);
  });
});
