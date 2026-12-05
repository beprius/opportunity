// Supabase Edge Function: privileged user administration for supervisors.
// Needs the service role key (injected automatically by Supabase as SUPABASE_SERVICE_ROLE_KEY; never in the frontend).
//
// POST { action, user_id, ... }  with the supervisor's JWT in Authorization.
// actions: confirm_email | resend_confirmation | send_password_reset | deactivate | reactivate | delete
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders, json } from '../_shared/cors.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const SITE_URL = (Deno.env.get('PUBLIC_SITE_URL') ?? '').replace(/\/?$/, '/');

type Action = 'confirm_email' | 'resend_confirmation' | 'send_password_reset' | 'deactivate' | 'reactivate' | 'delete';
const ACTIONS: Action[] = ['confirm_email', 'resend_confirmation', 'send_password_reset', 'deactivate', 'reactivate', 'delete'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) });
  if (req.method !== 'POST') return json(req, { error: 'method_not_allowed' }, 405);

  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) return json(req, { error: 'unauthorized' }, 401);

  // 1. Authorization with the caller's own identity (RLS / is_supervisor() incl. MFA requirement).
  const caller = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false } });
  const { data: me, error: meErr } = await caller.auth.getUser();
  if (meErr || !me.user) return json(req, { error: 'unauthorized' }, 401);
  const { data: isSup, error: supErr } = await caller.rpc('is_supervisor');
  if (supErr || isSup !== true) return json(req, { error: 'forbidden' }, 403);

  let body: { action?: string; user_id?: string; delete_activities?: boolean };
  try {
    body = await req.json();
  } catch {
    return json(req, { error: 'invalid_json' }, 400);
  }
  const action = body.action as Action;
  if (!ACTIONS.includes(action) || !body.user_id || !UUID.test(body.user_id)) return json(req, { error: 'invalid_request' }, 400);
  if (body.user_id === me.user.id && (action === 'delete' || action === 'deactivate')) {
    return json(req, { error: 'cannot_apply_to_self' }, 409);
  }

  // 2. Privileged client, only after authorization succeeded.
  const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
  const { data: target, error: tErr } = await admin.auth.admin.getUserById(body.user_id);
  if (tErr || !target.user) return json(req, { error: 'not_found' }, 404);
  const email = target.user.email!;

  const audit = (details: Record<string, unknown>) =>
    admin.from('audit_logs').insert({ actor_id: me.user.id, actor_role: 'supervisor', action: `admin_${action}`, entity: 'auth.users', entity_id: body.user_id, details });

  try {
    switch (action) {
      case 'confirm_email': {
        const { error } = await admin.auth.admin.updateUserById(body.user_id, { email_confirm: true });
        if (error) throw error;
        break;
      }
      case 'resend_confirmation': {
        const { error } = await caller.auth.resend({ type: 'signup', email, options: { emailRedirectTo: SITE_URL } });
        if (error) throw error;
        break;
      }
      case 'send_password_reset': {
        const { error } = await caller.auth.resetPasswordForEmail(email, { redirectTo: `${SITE_URL}#/auth/reset-password` });
        if (error) throw error;
        break;
      }
      case 'deactivate':
      case 'reactivate': {
        const active = action === 'reactivate';
        const { error } = await admin.auth.admin.updateUserById(body.user_id, { ban_duration: active ? 'none' : '876000h' });
        if (error) throw error;
        const { error: pErr } = await admin.from('profiles').update({ is_active: active }).eq('id', body.user_id);
        if (pErr) throw pErr;
        break;
      }
      case 'delete': {
        const { count } = await admin.from('activities').select('id', { count: 'exact', head: true }).eq('owner_id', body.user_id);
        if ((count ?? 0) > 0 && !body.delete_activities) return json(req, { error: 'user_has_activities', count }, 409);
        const { data: sups } = await admin.from('profiles').select('id').eq('role', 'supervisor').eq('is_active', true);
        if ((sups ?? []).length <= 1 && (sups ?? []).some((s) => s.id === body.user_id)) return json(req, { error: 'last_supervisor' }, 409);
        if ((count ?? 0) > 0) {
          const { error } = await admin.from('activities').delete().eq('owner_id', body.user_id);
          if (error) throw error;
        }
        const { error } = await admin.auth.admin.deleteUser(body.user_id);
        if (error) throw error;
        break;
      }
    }
    await audit({ email });
    return json(req, { ok: true });
  } catch (e) {
    console.error(action, e);
    return json(req, { error: 'operation_failed', message: e instanceof Error ? e.message : String(e) }, 500);
  }
});
