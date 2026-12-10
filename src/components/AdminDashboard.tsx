import React, { useState } from 'react';
import {
  Boxes,
  Eye,
  FolderGit2,
  Menu,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { InstalledModule, SiteSettings } from '../types/module';
import { GitHubRegistryPanel } from './GitHubRegistryPanel';
import { InstalledModulesPanel } from './InstalledModulesPanel';
import { SiteSettingsPanel } from './SiteSettingsPanel';

interface AdminDashboardProps {
  siteSettings: SiteSettings;
  installedModules: InstalledModule[];
  activeTab: 'installed' | 'github' | 'settings';
  selectedModuleId?: string;
  onChangeTab: (tab: 'installed' | 'github' | 'settings', moduleId?: string) => void;
  onModulesUpdated: (modules: InstalledModule[]) => void;
  onSettingsUpdated: (settings: SiteSettings) => void;
  onExitToLiveSite: () => void;
}

export function AdminDashboard({
  siteSettings,
  installedModules,
  activeTab,
  selectedModuleId,
  onChangeTab,
  onModulesUpdated,
  onSettingsUpdated,
  onExitToLiveSite,
}: AdminDashboardProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeCount = installedModules.filter((m) => m.active).length;

  const navItems = [
    {
      id: 'github' as const,
      label: 'مخزن گیت‌هاب و افزودن ماژول',
      icon: FolderGit2,
    },
    {
      id: 'installed' as const,
      label: `ماژول‌های نصب‌شده (${installedModules.length})`,
      icon: Boxes,
    },
    {
      id: 'settings' as const,
      label: 'تنظیمات عمومی سایت',
      icon: SlidersHorizontal,
    },
  ];

  const breadcrumbLabel =
    activeTab === 'github'
      ? 'مخزن گیت‌هاب و کشف ماژول‌ها'
      : activeTab === 'installed'
      ? 'ماژول‌های نصب‌شده و چیدمان'
      : 'تنظیمات عمومی سایت';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar (260px) */}
      <aside className="hidden lg:flex lg:w-[260px] lg:shrink-0 flex-col bg-white border-l border-slate-200">
        <div className="px-5 py-5 border-b border-slate-200 flex items-center justify-between">
          <span className="text-base font-bold text-slate-950 tracking-tight">
            پیشخوان {siteSettings.siteTitle}
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isCurrent = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors text-right ${
                  isCurrent
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="text-xs text-slate-500 space-y-1">
            <p className="font-medium text-slate-700">وضعیت ماژول‌ها</p>
            <p className="tabular-nums">
              {activeCount} ماژول فعال از {installedModules.length} ماژول نصب‌شده
            </p>
          </div>
          <button
            type="button"
            onClick={onExitToLiveSite}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>مشاهده سایت زنده</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col border-l border-slate-200 z-10">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <span className="text-base font-bold text-slate-950">
                پیشخوان {siteSettings.siteTitle}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isCurrent = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onChangeTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors text-right ${
                      isCurrent
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Dashboard Top Header */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="منو"
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm truncate">
              <span className="text-slate-500">پیشخوان</span>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <h1 className="font-bold text-slate-950 truncate">{breadcrumbLabel}</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onExitToLiveSite}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>مشاهده سایت زنده</span>
          </button>
        </header>

        {/* Viewport */}
        <main className="flex-1 p-6 max-w-6xl w-full mx-auto">
          {activeTab === 'github' && (
            <GitHubRegistryPanel
              githubRepoConfig={siteSettings.githubRepo}
              onModulesUpdated={onModulesUpdated}
              onConfigureModule={(moduleId) => onChangeTab('installed', moduleId)}
            />
          )}

          {activeTab === 'installed' && (
            <InstalledModulesPanel
              installedModules={installedModules}
              initialSelectedId={selectedModuleId}
              onModulesUpdated={onModulesUpdated}
              onGoToGitHub={() => onChangeTab('github')}
            />
          )}

          {activeTab === 'settings' && (
            <SiteSettingsPanel
              siteSettings={siteSettings}
              onSettingsSaved={onSettingsUpdated}
            />
          )}
        </main>
      </div>
    </div>
  );
}
