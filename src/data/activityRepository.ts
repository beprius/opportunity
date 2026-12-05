import { supabase } from '@/lib/supabase';
import type { Activity, ActivityInput, QuestionnaireLink } from '@/domain/types';
import { DataError, unwrap } from './errors';
import { fromActivityInput, toActivity, toLink } from './mappers';

export const activityRepository = {
  /** Activities visible to the caller: own ones (user) or all (supervisor with `all`). */
  async list(opts: { ownerId?: string } = {}): Promise<Activity[]> {
    let q = supabase().from('activity_overview').select('*').order('start_date', { ascending: false });
    if (opts.ownerId) q = q.eq('owner_id', opts.ownerId);
    return unwrap(await q).map(toActivity);
  },
  async get(id: string): Promise<Activity> {
    const row = unwrap(await supabase().from('activity_overview').select('*').eq('id', id).maybeSingle());
    if (!row) throw new DataError('not_found', 'Activity not found');
    return toActivity(row);
  },
  async create(input: ActivityInput): Promise<Activity> {
    const row = unwrap(await supabase().from('activities').insert(fromActivityInput(input)).select('id').single());
    return this.get(row.id);
  },
  async update(id: string, input: Partial<ActivityInput>): Promise<void> {
    unwrap(await supabase().from('activities').update(fromActivityInput(input)).eq('id', id));
  },
  async remove(id: string): Promise<void> {
    unwrap(await supabase().from('activities').delete().eq('id', id));
  },
  async setOwner(id: string, ownerId: string): Promise<void> {
    unwrap(await supabase().rpc('admin_set_activity_owner', { p_activity: id, p_owner: ownerId }));
  },
  async links(activityId: string): Promise<QuestionnaireLink[]> {
    return unwrap(await supabase().from('questionnaire_links').select('*').eq('activity_id', activityId).order('created_at')).map(toLink);
  },
  async regenerateLink(activityId: string, kind: 'main' | 'ges'): Promise<QuestionnaireLink> {
    return toLink(unwrap(await supabase().rpc('regenerate_link', { p_activity: activityId, p_kind: kind })));
  },
  async setLinkActive(linkId: string, active: boolean): Promise<void> {
    unwrap(await supabase().rpc('set_link_active', { p_link: linkId, p_active: active }));
  },
};
