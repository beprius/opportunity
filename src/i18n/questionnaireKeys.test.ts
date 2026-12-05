import { describe, expect, it } from 'vitest';
import en from './locales/original/en.json';
import es from './locales/original/es.json';
import ca from './locales/original/ca.json';
import ar from './locales/original/ar.json';
import it_ from './locales/original/it.json';
import pl from './locales/original/pl.json';
import ru from './locales/original/ru.json';
import pt from './locales/original/pt.json';
import hr from './locales/original/hr.json';
import fr from './locales/original/fr.json';
import { contentKeysForAllVariants, missingKeys } from './questionnaireKeys';

const ALL = ['CATCH', 'NATGEN', 'GES'] as const;

describe('questionnaire languages', () => {
  it('English contains every participant content key of every variant', () => {
    for (const ctx of ['sport', 'games'] as const) expect(missingKeys(en, contentKeysForAllVariants(ALL, ctx))).toEqual([]);
  });

  it('the 9 languages of the original questionnaire are complete for instrument content', () => {
    for (const [code, d] of Object.entries({ es, fr, it: it_, pl, ru, pt, hr, ar })) {
      for (const ctx of ['sport', 'games'] as const) {
        expect({ code, missing: missingKeys(d, contentKeysForAllVariants(ALL, ctx)) }).toEqual({ code, missing: [] });
      }
    }
  });

  it('Catalan has no questionnaire items (not offered to participants, as in the original)', () => {
    expect(missingKeys(ca, contentKeysForAllVariants(['CATCH'], 'sport')).length).toBeGreaterThan(0);
  });
});
