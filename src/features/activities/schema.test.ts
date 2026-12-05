import { describe, expect, it } from 'vitest';
import { activitySchema, step2Schema, toActivityInput, type ActivityFormValues } from './schema';

const base: ActivityFormValues = {
  name: ' Test ', school: 'S', country: 'C', region: 'R', location: 'L', startDate: '2026-01-10', endDate: '2026-02-10',
  socialInclusion: true, genderInequality: false, ges: true, studyType: 'traditional', context: 'festival', sessions: 4,
  disabled: 'no', characteristics: '', plannedParticipants: 20, other: '',
};

describe('activity form', () => {
  it('forces 1 session unless the context is didactic (original rule)', () => {
    expect(toActivityInput(base).sessions).toBe(1);
    expect(toActivityInput({ ...base, context: 'didactic' }).sessions).toBe(4);
    expect(toActivityInput(base)).toMatchObject({ name: 'Test', studyObjects: ['social_inclusion', 'GES'], hasDisabledParticipants: false });
  });
  it('requires at least one study object and sessions for didactic units', () => {
    expect(step2Schema.safeParse({ ...base, socialInclusion: false, ges: false }).success).toBe(false);
    expect(step2Schema.safeParse({ ...base, context: 'didactic', sessions: null }).success).toBe(false);
  });
  it('rejects an end date before the start date', () => {
    expect(activitySchema.safeParse({ ...base, endDate: '2026-01-01' }).success).toBe(false);
  });
});
