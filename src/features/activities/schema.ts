import { z } from 'zod';
import type { Activity, ActivityInput } from '@/domain/types';

const text = (max: number) => z.string().trim().min(1, 'required_field').max(max, 'app.validation.tooLong');
const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'required_field');

export const step1Schema = z.object({
  name: text(200),
  school: text(200),
  country: text(120),
  region: text(120),
  location: text(120),
  startDate: dateStr,
  endDate: dateStr,
}).refine((v) => v.endDate >= v.startDate, { path: ['endDate'], message: 'app.activity.endBeforeStart' });

export const step2Schema = z.object({
  socialInclusion: z.boolean(),
  genderInequality: z.boolean(),
  ges: z.boolean(),
  studyType: z.enum(['traditional', 'sport'], { error: 'study_type_required' }),
  context: z.enum(['session_or_game', 'didactic', 'festival', 'championship'], { error: 'study_context_required' }),
  sessions: z.number({ error: 'required_field' }).int().min(1, 'app.validation.min1').max(100, 'app.validation.max100').nullable(),
  disabled: z.enum(['yes', 'no'], { error: 'disabilities_required' }),
  characteristics: z.string().max(4000, 'app.validation.tooLong'),
  plannedParticipants: z.number({ error: 'required_field' }).int().min(0).max(100000),
  other: z.string().max(4000, 'app.validation.tooLong'),
})
  .refine((v) => v.socialInclusion || v.genderInequality || v.ges, { path: ['ges'], message: 'study_at_least_one' })
  .refine((v) => v.context !== 'didactic' || (v.sessions != null && v.sessions >= 1), { path: ['sessions'], message: 'required_field' });

export const activitySchema = z.intersection(step1Schema, step2Schema);

export type Step1 = z.infer<typeof step1Schema>;
export type Step2 = z.infer<typeof step2Schema>;
export type ActivityFormValues = Step1 & Step2;

/** Mapping of the wizard to the stored activity (original NewActivityComponent#submit). */
export function toActivityInput(v: ActivityFormValues): ActivityInput {
  const studyObjects: ActivityInput['studyObjects'] = [];
  if (v.socialInclusion) studyObjects.push('social_inclusion');
  if (v.genderInequality) studyObjects.push('gender_inequality');
  if (v.ges) studyObjects.push('GES');
  return {
    name: v.name.trim(), school: v.school.trim(), country: v.country.trim(), region: v.region.trim(), location: v.location.trim(),
    startDate: v.startDate, endDate: v.endDate, studyObjects, studyType: v.studyType, context: v.context,
    // Original: sessions only asked for didactic units; otherwise 1.
    sessions: v.context === 'didactic' ? (v.sessions ?? 1) : 1,
    hasDisabledParticipants: v.disabled === 'yes', characteristics: v.characteristics.trim(), other: v.other.trim(),
    plannedParticipants: v.plannedParticipants,
  };
}

export function fromActivity(a: Activity): ActivityFormValues {
  return {
    name: a.name, school: a.school, country: a.country, region: a.region, location: a.location, startDate: a.startDate, endDate: a.endDate,
    socialInclusion: a.studyObjects.includes('social_inclusion'), genderInequality: a.studyObjects.includes('gender_inequality'),
    ges: a.studyObjects.includes('GES'), studyType: a.studyType, context: a.context, sessions: a.sessions,
    disabled: a.hasDisabledParticipants ? 'yes' : 'no', characteristics: a.characteristics, plannedParticipants: a.plannedParticipants, other: a.other,
  };
}
