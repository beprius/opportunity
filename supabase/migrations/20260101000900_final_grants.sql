-- =====================================================================================
-- Final, explicit execute grants (single source of truth). Re-run safe.
-- Anything not listed here is NOT callable through the API.
-- =====================================================================================
revoke execute on all functions in schema public from public, anon, authenticated;

-- used inside RLS policies / views
grant execute on function public.is_supervisor(), public.is_active_user(), public.can_access_activity(uuid),
  public.current_aal(), public.valid_answer_array(smallint[], int, int, int) to authenticated;

-- pure helpers
grant execute on function public.has_second_ges_link(text[], text), public.instruments_for_link(text[], text, text),
  public.valid_answer_array(smallint[], int, int, int), public.is_scientific_translation_key(text) to anon, authenticated;

-- public questionnaire API (participants without account)
grant execute on function public.get_public_questionnaire(text), public.check_participant(text, text, date),
  public.submit_response(text, jsonb), public.resolve_legacy_link(text, boolean) to anon, authenticated;

-- researchers and supervisors (each function checks authorization itself)
grant execute on function
  public.update_response(uuid, jsonb), public.delete_activity_responses(uuid), public.regenerate_link(uuid, text),
  public.set_link_active(uuid, boolean), public.admin_update_profile(uuid, text, text, text, text, boolean),
  public.admin_set_activity_owner(uuid, uuid), public.admin_user_activity_count(uuid), public.dashboard_stats(),
  public.set_translation(text, text, text, boolean), public.update_app_settings(jsonb), public.purge_expired_data(boolean)
to authenticated;
-- bootstrap_supervisor(text): intentionally NOT granted (SQL editor only).
