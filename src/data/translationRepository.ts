import { supabase } from '@/lib/supabase';
import { unwrap } from './errors';

export interface TranslationOverride {
  lang: string;
  key: string;
  value: string;
  updatedAt: string;
}

export interface TranslationChange {
  id: number;
  lang: string;
  key: string;
  oldValue: string | null;
  newValue: string | null;
  isScientific: boolean;
  changedAt: string;
}

export const translationRepository = {
  async overrides(): Promise<TranslationOverride[]> {
    const rows = unwrap(await supabase().from('translation_overrides').select('lang,key,value,updated_at'));
    return rows.map((r) => ({ lang: r.lang, key: r.key, value: r.value, updatedAt: r.updated_at }));
  },
  async set(lang: string, key: string, value: string | null, confirmScientific: boolean): Promise<void> {
    unwrap(await supabase().rpc('set_translation', { p_lang: lang, p_key: key, p_value: value, p_confirm_scientific: confirmScientific }));
  },
  async history(limit = 200): Promise<TranslationChange[]> {
    const rows = unwrap(await supabase().from('translation_history').select('*').order('changed_at', { ascending: false }).limit(limit));
    return rows.map((r) => ({ id: r.id, lang: r.lang, key: r.key, oldValue: r.old_value, newValue: r.new_value, isScientific: r.is_scientific, changedAt: r.changed_at }));
  },
};
