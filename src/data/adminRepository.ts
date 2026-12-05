import { supabase } from '@/lib/supabase';
import type { AppSettings, AuditEntry, DashboardStats, Profile, Role } from '@/domain/types';
import { DataError, toDataError, unwrap } from './errors';
import { toAudit, toProfile, toSettings } from './mappers';

export type AdminUserAction = 'confirm_email' | 'resend_confirmation' | 'send_password_reset' | 'deactivate' | 'reactivate' | 'delete';

export const adminRepository = {
  async users(): Promise<Profile[]> {
    return unwrap(await supabase().from('profiles').select('*').order('created_at', { ascending: false })).map(toProfile);
  },
  async updateUser(id: string, p: { name: string; surname: string; organization: string; role: Role; isActive: boolean }): Promise<void> {
    unwrap(await supabase().rpc('admin_update_profile', {
      p_user: id, p_name: p.name, p_surname: p.surname, p_organization: p.organization, p_role: p.role, p_is_active: p.isActive,
    }));
  },
  /** Privileged operations (Edge Function `admin-users`, uses the service role server-side). */
  async userAction(userId: string, action: AdminUserAction, opts: { deleteActivities?: boolean } = {}): Promise<void> {
    const { data, error } = await supabase().functions.invoke('admin-users', {
      body: { action, user_id: userId, delete_activities: opts.deleteActivities ?? false },
    });
    if (error) {
      let code = 'unknown';
      try {
        const body = await (error as { context?: Response }).context?.json();
        code = body?.error ?? code;
      } catch { /* ignore */ }
      throw new DataError(code, error.message, error);
    }
    if (data && (data as { error?: string }).error) throw new DataError((data as { error: string }).error, 'admin-users failed');
  },
  async userActivityCount(id: string): Promise<number> {
    return (unwrap(await supabase().rpc('admin_user_activity_count', { p_user: id })) as number) ?? 0;
  },
  async dashboard(): Promise<DashboardStats> {
    return unwrap(await supabase().rpc('dashboard_stats')) as DashboardStats;
  },
  async audit(opts: { limit?: number; entity?: string; activityId?: string } = {}): Promise<AuditEntry[]> {
    let q = supabase().from('audit_logs').select('*').order('occurred_at', { ascending: false }).limit(opts.limit ?? 300);
    if (opts.entity) q = q.eq('entity', opts.entity);
    if (opts.activityId) q = q.eq('activity_id', opts.activityId);
    return unwrap(await q).map(toAudit);
  },
  async settings(): Promise<AppSettings> {
    return toSettings(unwrap(await supabase().from('app_settings').select('*').single()));
  },
  async updateSettings(patch: Record<string, unknown>): Promise<void> {
    unwrap(await supabase().rpc('update_app_settings', { p_settings: patch }));
  },
  async purge(dryRun: boolean): Promise<{ activities: number; responses: number; audit_logs: number }> {
    try {
      return unwrap(await supabase().rpc('purge_expired_data', { p_dry_run: dryRun })) as { activities: number; responses: number; audit_logs: number };
    } catch (e) {
      throw toDataError(e);
    }
  },
};
