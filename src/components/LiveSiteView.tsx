import React from 'react';
import { Boxes, Plus } from 'lucide-react';
import type { InstalledModule, SiteSettings } from '../types/module';
import { ModuleRenderer } from './ModuleRenderer';

interface LiveSiteViewProps {
  siteSettings: SiteSettings;
  installedModules: InstalledModule[];
  subscriberCount: number;
  onSubscribed: (count: number) => void;
  onOpenAdmin: (tab?: 'installed' | 'github' | 'settings', moduleId?: string) => void;
}

export function LiveSiteView({
  siteSettings,
  installedModules,
  subscriberCount,
  onSubscribed,
  onOpenAdmin,
}: LiveSiteViewProps) {
  const activeModules = installedModules
    .filter((m) => m.active)
    .sort((a, b) => a.order - b.order);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0"
          >
            {siteSettings.siteTitle}
          </a>

          {/* Zone 2: 4 clean single-line text nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            {siteSettings.navLinks.slice(0, 5).map((link, idx) => (
              <a
                key={idx}
                href={link.href}
                onClick={(e) => {
                  if (link.href === '#modules-view') {
                    e.preventDefault();
                    onOpenAdmin('github');
                  }
                }}
                className="hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onOpenAdmin('github')}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {siteSettings.primaryCtaLabel}
            </button>
          </div>
        </div>
      </header>

      {/* Active Modular Canvas */}
      <main className="flex-1">
        {activeModules.length > 0 ? (
          activeModules.map((mod) => (
            <ModuleRenderer
              key={mod.manifest.id}
              module={mod}
              onOpenAdmin={onOpenAdmin}
              subscriberCount={subscriberCount}
              onSubscribed={onSubscribed}
            />
          ))
        ) : (
          <section className="max-w-3xl mx-auto px-6 py-28 text-center space-y-5">
            <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto text-slate-500">
              <Boxes className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              هنوز ماژول فعالی در صفحه اصلی وجود ندارد
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
              برای نمایش بنر سایت یا سایر بخش‌ها، وارد بخش مدیریت ماژول‌ها شوید و ماژول‌های دلخواه را فعال یا از گیت‌هاب دانلود کنید.
            </p>
            <div>
              <button
                type="button"
                onClick={() => onOpenAdmin('github')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>افزودن ماژول از گیت‌هاب</span>
              </button>
            </div>
          </section>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-sm font-bold text-slate-950">{siteSettings.siteTitle}</span>
            <p className="text-xs text-slate-500">{siteSettings.footerText}</p>
          </div>
          <div className="flex items-center gap-6 text-xs font-medium text-slate-600">
            <button
              type="button"
              onClick={() => onOpenAdmin('installed')}
              className="hover:text-slate-950 transition-colors whitespace-nowrap"
            >
              ماژول‌های فعال ({activeModules.length})
            </button>
            <button
              type="button"
              onClick={() => onOpenAdmin('github')}
              className="hover:text-slate-950 transition-colors whitespace-nowrap"
            >
              بررسی مخزن گیت‌هاب
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
