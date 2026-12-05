import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ClipboardList, History, LayoutDashboard, Settings, Users } from 'lucide-react';
import { PageHeader, Tabs } from '@/components/ui';
import { ActivitiesTab } from './ActivitiesTab';
import { AuditTab } from './AuditTab';
import { DashboardTab } from './DashboardTab';
import { SettingsTab } from './SettingsTab';
import { UsersTab } from './UsersTab';

type Tab = 'dashboard' | 'users' | 'activities' | 'audit' | 'settings';
const TABS: Tab[] = ['dashboard', 'users', 'activities', 'audit', 'settings'];

export function AdminPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const tab = (TABS.includes(params.get('tab') as Tab) ? params.get('tab') : 'dashboard') as Tab;
  return (
    <div>
      <PageHeader title={t('app.nav.admin')} description={t('app.admin.intro')} />
      <Tabs label={t('app.nav.admin')} value={tab} onChange={(k) => setParams({ tab: k }, { replace: true })} tabs={[
        { key: 'dashboard', label: t('app.admin.dashboard'), icon: <LayoutDashboard className="size-4" aria-hidden /> },
        { key: 'users', label: t('app.admin.users'), icon: <Users className="size-4" aria-hidden /> },
        { key: 'activities', label: t('activities'), icon: <ClipboardList className="size-4" aria-hidden /> },
        { key: 'audit', label: t('app.admin.audit'), icon: <History className="size-4" aria-hidden /> },
        { key: 'settings', label: t('app.admin.settings'), icon: <Settings className="size-4" aria-hidden /> },
      ]}>
        {tab === 'dashboard' && <DashboardTab />}
        {tab === 'users' && <UsersTab />}
        {tab === 'activities' && <ActivitiesTab />}
        {tab === 'audit' && <AuditTab />}
        {tab === 'settings' && <SettingsTab />}
      </Tabs>
    </div>
  );
}
