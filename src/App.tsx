import { useEffect, useState } from 'react';
import type { InstalledModule, SiteSettings } from './types/module';
import { LiveSiteView } from './components/LiveSiteView';
import { AdminDashboard } from './components/AdminDashboard';

export default function App() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  const [installedModules, setInstalledModules] = useState<InstalledModule[]>([]);
  const [subscriberCount, setSubscriberCount] = useState(0);

  const [viewMode, setViewMode] = useState<'live' | 'admin'>('live');
  const [adminTab, setAdminTab] = useState<'installed' | 'github' | 'settings'>('github');
  const [selectedModuleId, setSelectedModuleId] = useState<string | undefined>(undefined);

  const loadState = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/state');
      if (!res.ok) throw new Error('Failed to load site state');
      const data = await res.json();
      setSiteSettings(data.siteSettings);
      setInstalledModules(data.installedModules);
      setSubscriberCount(data.subscriberCount || 0);
    } catch {
      setError('امکان دریافت اطلاعات سایت از سرور وجود ندارد.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadState();
  }, []);

  const handleOpenAdmin = (
    tab: 'installed' | 'github' | 'settings' = 'github',
    moduleId?: string
  ) => {
    setAdminTab(tab);
    setSelectedModuleId(moduleId);
    setViewMode('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-slate-300 border-t-slate-900 rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-slate-600">در حال بارگذاری سایت ماژولار...</p>
        </div>
      </div>
    );
  }

  if (error || !siteSettings) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-md text-center space-y-4">
          <p className="text-sm font-bold text-slate-950">{error || 'خطای غیرمنتظره'}</p>
          <button
            type="button"
            onClick={loadState}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
          >
            تلاش مجدد
          </button>
        </div>
      </div>
    );
  }

  if (viewMode === 'admin') {
    return (
      <AdminDashboard
        siteSettings={siteSettings}
        installedModules={installedModules}
        activeTab={adminTab}
        selectedModuleId={selectedModuleId}
        onChangeTab={(tab, modId) => {
          setAdminTab(tab);
          setSelectedModuleId(modId);
        }}
        onModulesUpdated={(updated) => setInstalledModules(updated)}
        onSettingsUpdated={(updated) => setSiteSettings(updated)}
        onExitToLiveSite={() => setViewMode('live')}
      />
    );
  }

  return (
    <LiveSiteView
      siteSettings={siteSettings}
      installedModules={installedModules}
      subscriberCount={subscriberCount}
      onSubscribed={(count) => setSubscriberCount(count)}
      onOpenAdmin={handleOpenAdmin}
    />
  );
}
