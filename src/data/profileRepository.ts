import { supabase } from '@/lib/supabase';
import type { Profile } from '@/domain/types';
import { unwrap } from './errors';
import { toProfile } from './mappers';

export const profileRepository = {
  async me(userId: string): Promise<Profile | null> {
    const row = unwrap(await supabase().from('profiles').select('*').eq('id', userId).maybeSingle());
    return row ? toProfile(row) : null;
  },
  async updateOwn(userId: string, p: Pick<Profile, 'name' | 'surname' | 'organization'>): Promise<void> {
    unwrap(await supabase().from('profiles').update({ name: p.name, surname: p.surname, organization: p.organization }).eq('id', userId));
  },
};
