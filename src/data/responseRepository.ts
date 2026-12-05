import { supabase } from '@/lib/supabase';
import type { ResponseRecord, ResponseUpdate } from '@/domain/types';
import { unwrap } from './errors';
import { toResponse } from './mappers';

const PAGE = 1000;

export const responseRepository = {
  /** All responses of the given activities (paged to avoid the API row limit). */
  async forActivities(activityIds: string[]): Promise<ResponseRecord[]> {
    if (activityIds.length === 0) return [];
    const out: ResponseRecord[] = [];
    for (let from = 0; ; from += PAGE) {
      const rows = unwrap(await supabase().from('response_details').select('*').in('activity_id', activityIds)
        .order('submitted_at').order('id').range(from, from + PAGE - 1));
      out.push(...rows.map(toResponse));
      if (rows.length < PAGE) break;
    }
    return out;
  },
  async update(id: string, patch: ResponseUpdate): Promise<void> {
    unwrap(await supabase().rpc('update_response', { p_id: id, p_payload: patch }));
  },
  async remove(id: string): Promise<void> {
    unwrap(await supabase().from('responses').delete().eq('id', id));
  },
  async removeMany(ids: string[]): Promise<void> {
    unwrap(await supabase().from('responses').delete().in('id', ids));
  },
  async removeAllOfActivity(activityId: string): Promise<number> {
    return unwrap(await supabase().rpc('delete_activity_responses', { p_activity: activityId })) as number;
  },
};
