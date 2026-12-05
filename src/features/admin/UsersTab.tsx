import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { KeyRound, MailCheck, MoreHorizontal, Pencil, Power, Send, Trash2 } from 'lucide-react';
import { Badge, Button, Checkbox, DataTable, ErrorMessage, Input, Modal, PageLoader, Select, useConfirm, useErrorText, useToast, type Column } from '@/components/ui';
import { adminRepository, type AdminUserAction } from '@/data/adminRepository';
import { DataError } from '@/data/errors';
import type { Profile, Role } from '@/domain/types';
import { useAuth } from '@/auth/AuthProvider';
import { fmtDateTime } from '../format';

function EditUserModal({ user, onClose }: { user: Profile; onClose: () => void }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const toast = useToast();
  const [v, setV] = useState({ name: user.name, surname: user.surname, organization: user.organization, role: user.role });
  const m = useMutation({
    mutationFn: () => adminRepository.updateUser(user.id, { ...v, isActive: user.isActive }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['admin-users'] }); toast(t('app.common.saved')); onClose(); },
  });
  return (
    <Modal open onClose={onClose} title={t('app.admin.editUser')} footer={
      <><Button variant="secondary" onClick={onClose}>{t('cancel')}</Button><Button loading={m.isPending} onClick={() => m.mutate()}>{t('save')}</Button></>
    }>
      <div className="space-y-4">
        <p className="text-sm text-slate-600">{user.email}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label={t('name')} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
          <Input label={t('surname')} value={v.surname} onChange={(e) => setV({ ...v, surname: e.target.value })} />
        </div>
        <Input label={t('organization')} value={v.organization} onChange={(e) => setV({ ...v, organization: e.target.value })} />
        <Select label={t('app.profile.role')} value={v.role} onChange={(e) => setV({ ...v, role: e.target.value as Role })} hint={t('app.admin.roleHint')}>
          <option value="user">{t('app.roles.user')}</option>
          <option value="supervisor">{t('app.roles.supervisor')}</option>
        </Select>
        <ErrorMessage error={m.error} />
      </div>
    </Modal>
  );
}

function ActionsMenu({ user, onEdit }: { user: Profile; onEdit: () => void }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const errorText = useErrorText();
  const { profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [deleteActivities, setDeleteActivities] = useState(false);
  const run = async (action: AdminUserAction, opts?: { deleteActivities?: boolean }) => {
    setOpen(false);
    try {
      await adminRepository.userAction(user.id, action, opts);
      await qc.invalidateQueries({ queryKey: ['admin-users'] });
      await qc.invalidateQueries({ queryKey: ['activities'] });
      toast(t(`app.admin.actionDone.${action}`));
    } catch (e) {
      toast(e instanceof DataError && e.code === 'user_has_activities' ? t('app.admin.userHasActivities') : errorText(e), 'error');
    }
  };
  const self = profile?.id === user.id;
  return (
    <div className="relative flex justify-end gap-1">
      <Button size="sm" variant="ghost" onClick={onEdit} aria-label={t('app.common.edit')} title={t('app.common.edit')}><Pencil className="size-4" aria-hidden /></Button>
      <Button size="sm" variant="ghost" aria-haspopup="menu" aria-expanded={open} aria-label={t('app.common.actions')} onClick={() => setOpen((o) => !o)}><MoreHorizontal className="size-4" aria-hidden /></Button>
      {open && (
        <div role="menu" className="absolute end-0 top-9 z-20 w-64 rounded-lg border border-slate-200 bg-white p-1 text-sm shadow-lg" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
          {!user.validated && <button role="menuitem" type="button" className="flex w-full items-center gap-2 rounded px-3 py-2 text-start hover:bg-slate-100" onClick={() => run('confirm_email')}><MailCheck className="size-4" aria-hidden />{t('app.admin.confirmEmail')}</button>}
          {!user.validated && <button role="menuitem" type="button" className="flex w-full items-center gap-2 rounded px-3 py-2 text-start hover:bg-slate-100" onClick={() => run('resend_confirmation')}><Send className="size-4" aria-hidden />{t('app.admin.resendConfirmation')}</button>}
          <button role="menuitem" type="button" className="flex w-full items-center gap-2 rounded px-3 py-2 text-start hover:bg-slate-100" onClick={() => run('send_password_reset')}><KeyRound className="size-4" aria-hidden />{t('app.admin.sendReset')}</button>
          {!self && <button role="menuitem" type="button" className="flex w-full items-center gap-2 rounded px-3 py-2 text-start hover:bg-slate-100" onClick={async () => {
            setOpen(false);
            if (user.isActive && !(await confirm({ title: t('app.admin.deactivateTitle'), message: t('app.admin.deactivateBody', { email: user.email }), confirmLabel: t('app.admin.deactivate') }))) return;
            await run(user.isActive ? 'deactivate' : 'reactivate');
          }}><Power className="size-4" aria-hidden />{user.isActive ? t('app.admin.deactivate') : t('app.admin.reactivate')}</button>}
          {!self && <button role="menuitem" type="button" className="flex w-full items-center gap-2 rounded px-3 py-2 text-start text-red-700 hover:bg-red-50" onClick={async () => {
            setOpen(false);
            const count = await adminRepository.userActivityCount(user.id).catch(() => 0);
            setDeleteActivities(false);
            const ok = await confirm({
              title: t('app.admin.deleteTitle'),
              message: (
                <div className="space-y-3">
                  <p>{t('app.admin.deleteBody', { email: user.email })}</p>
                  {count > 0 && <p className="font-medium text-red-800">{t('app.admin.deleteHasActivities', { count })}</p>}
                  {count > 0 && <Checkbox label={t('app.admin.deleteActivitiesToo')} onChange={(e) => setDeleteActivities(e.target.checked)} />}
                </div>
              ),
              confirmLabel: t('app.common.delete'),
              typeToConfirm: user.email,
            });
            if (ok) await run('delete', { deleteActivities: count > 0 ? deleteActivitiesRef.current : false });
          }}><Trash2 className="size-4" aria-hidden />{t('app.common.delete')}</button>}
        </div>
      )}
      <SyncRef value={deleteActivities} />
    </div>
  );
}

// Keeps the latest checkbox value readable from the async confirm callback.
const deleteActivitiesRef = { current: false };
function SyncRef({ value }: { value: boolean }) { deleteActivitiesRef.current = value; return null; }

export function UsersTab() {
  const { t } = useTranslation();
  const q = useQuery({ queryKey: ['admin-users'], queryFn: () => adminRepository.users() });
  const [editing, setEditing] = useState<Profile | null>(null);
  if (q.isLoading) return <PageLoader />;
  const columns: Column<Profile>[] = [
    { key: 'name', header: t('name'), sortValue: (u) => `${u.surname} ${u.name}`, cell: (u) => <div><p className="font-medium">{u.name} {u.surname}</p><p className="text-xs text-slate-500">{u.email}</p></div> },
    { key: 'org', header: t('organization'), sortValue: (u) => u.organization, cell: (u) => u.organization },
    { key: 'role', header: t('app.profile.role'), sortValue: (u) => u.role, cell: (u) => <Badge tone={u.role === 'supervisor' ? 'warning' : 'neutral'}>{t(`app.roles.${u.role}`)}</Badge> },
    { key: 'state', header: t('app.activity.statusLabel'), sortValue: (u) => `${u.isActive}${u.validated}`, cell: (u) => (
      <div className="flex flex-wrap gap-1">
        {u.validated ? <Badge tone="success">{t('app.admin.validated')}</Badge> : <Badge tone="warning">{t('app.admin.pending')}</Badge>}
        {!u.isActive && <Badge tone="danger">{t('app.admin.disabled')}</Badge>}
      </div>
    ) },
    { key: 'created', header: t('app.admin.createdAt'), sortValue: (u) => u.createdAt, cell: (u) => fmtDateTime(u.createdAt), className: 'whitespace-nowrap' },
    { key: 'actions', header: <span className="sr-only">{t('app.common.actions')}</span>, cell: (u) => <ActionsMenu user={u} onEdit={() => setEditing(u)} /> },
  ];
  return (
    <>
      <ErrorMessage error={q.error} />
      <DataTable caption={t('app.admin.users')} rows={q.data ?? []} columns={columns} rowKey={(u) => u.id}
        searchText={(u) => `${u.name} ${u.surname} ${u.email} ${u.organization} ${u.role}`} initialSort={{ key: 'created', dir: 'desc' }} />
      {editing && <EditUserModal user={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
