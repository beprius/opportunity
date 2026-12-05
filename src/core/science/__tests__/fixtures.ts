import type { ScienceResponse } from '../types';

/** Deterministic PRNG (mulberry32) for reproducible synthetic data. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let counter = 0;
export function resp(p: Partial<ScienceResponse> & { code: string; birthDate: string; submittedAt: string }): ScienceResponse {
  counter++;
  return {
    id: p.id ?? `r${String(counter).padStart(5, '0')}`,
    participantId: p.participantId ?? `${p.code}|${p.birthDate}`,
    lang: 'en', gender: 'female', birthCountry: 'Spain', fatherBirthCountry: 'Spain', motherBirthCountry: 'Morocco', motherTongue: 'Catalan',
    difficulty: 1, firstTime: true, ges: null, gesObservations: null, catch: null, natgen: null,
    ...p,
  };
}

/** Converts a ScienceResponse into the original Mongo document shape (for the oracle). */
export function toLegacy(r: ScienceResponse) {
  return {
    _id: r.id, identifier: r.code, birthDate: `${r.birthDate}T00:00:00.000Z`, createdAt: r.submittedAt, lang: r.lang, gender: r.gender,
    birthCountry: r.birthCountry, fatherBirthCountry: r.fatherBirthCountry, motherBirthCountry: r.motherBirthCountry, motherTongue: r.motherTongue,
    difficulty: r.difficulty, GES: r.ges ?? [], CATCH: r.catch ?? [], NATGEN: r.natgen ?? [], gesObservations: r.gesObservations ?? '',
  };
}

export function randomDataset(seed: number, participants = 25, singleProb = 0.45): ScienceResponse[] {
  const rand = rng(seed);
  const int = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
  const letters = 'abcdefghij';
  const out: ScienceResponse[] = [];
  let t = Date.UTC(2024, 2, 1, 9, 0, 0);
  for (let p = 0; p < participants; p++) {
    // Small alphabet + narrow date range → deliberately provokes key collisions of the legacy strategies.
    const collide = rand() < 0.5;
    const code = collide ? (['abab', 'baba'][int(0, 1)] as string) : Array.from({ length: 4 }, () => letters[int(0, 2)]).join('');
    // Collision-prone dates: 01-12 vs 11-02 (unpadded key), 03-01 / 03-08 / 03-15 (same weekday).
    const birthDate = collide
      ? (['2010-01-12', '2010-11-02', '2010-03-01', '2010-03-08', '2010-03-15'][int(0, 4)] as string)
      : `${int(2008, 2010)}-${String(int(1, 12)).padStart(2, '0')}-${String(int(1, 28)).padStart(2, '0')}`;
    const n = rand() < singleProb ? 1 : int(2, 6);
    for (let k = 0; k < n; k++) {
      t += int(1, 4) * 3600_000;
      const kind = int(0, 6);
      const ges = kind & 1 ? Array.from({ length: 5 }, () => int(1, 7)) : null;
      const cat = kind & 2 ? Array.from({ length: 19 }, () => int(0, 4)) : null;
      const nat = kind & 4 ? Array.from({ length: 15 }, () => int(0, 4)) : null;
      out.push(resp({ code, birthDate, submittedAt: new Date(t).toISOString(), ges, catch: cat, natgen: nat, difficulty: int(0, 4), gesObservations: ges ? `obs ${p}-${k}` : null }));
    }
  }
  // Shuffle to make sure ordering is by date and not by input order.
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
