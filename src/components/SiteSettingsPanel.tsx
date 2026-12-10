import React, { useState } from 'react';
import { Save } from 'lucide-react';
import type { NavLinkItem, SiteSettings } from '../types/module';

interface SiteSettingsPanelProps {
  siteSettings: SiteSettings;
  onSettingsSaved: (updated: SiteSettings) => void;
}

export function SiteSettingsPanel({
  siteSettings,
  onSettingsSaved,
}: SiteSettingsPanelProps) {
  const [siteTitle, setSiteTitle] = useState(siteSettings.siteTitle);
  const [primaryCtaLabel, setPrimaryCtaLabel] = useState(siteSettings.primaryCtaLabel);
  const [footerText, setFooterText] = useState(siteSettings.footerText);
  const [navLinks, setNavLinks] = useState<NavLinkItem[]>(siteSettings.navLinks);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const handleLinkChange = (index: number, field: keyof NavLinkItem, value: string) => {
    setNavLinks((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      const res = await fetch('/api/site-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteTitle,
          primaryCtaLabel,
          footerText,
          navLinks,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        onSettingsSaved(data.siteSettings);
        setSavedMsg('تنظیمات عمومی سایت ذخیره شد.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="bg-white border border-slate-200 rounded-xl p-6 max-w-3xl space-y-6"
    >
      <div className="space-y-1 pb-4 border-b border-slate-100">
        <h2 className="text-base font-bold text-slate-950">تنظیمات عمومی وب‌سایت</h2>
        <p className="text-xs text-slate-500">
          عنوان برند، لینک‌های منوی بالا و متن پاورقی سایت را ویرایش کنید.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-700">
            نام یا عنوان وب‌سایت
          </label>
          <input
            type="text"
            required
            value={siteTitle}
            onChange={(e) => setSiteTitle(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-700">
            متن دکمه اصلی هدر
          </label>
          <input
            type="text"
            required
            value={primaryCtaLabel}
            onChange={(e) => setPrimaryCtaLabel(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
          />
        </div>
      </div>

      <div className="space-y-3">
        <label className="block text-xs font-medium text-slate-700">
          لینک‌های منوی بالای سایت
        </label>
        <div className="space-y-2.5">
          {navLinks.map((link, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={link.label}
                onChange={(e) => handleLinkChange(idx, 'label', e.target.value)}
                placeholder="عنوان لینک"
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
              <input
                type="text"
                dir="ltr"
                value={link.href}
                onChange={(e) => handleLinkChange(idx, 'href', e.target.value)}
                placeholder="#section"
                className="px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-medium text-slate-700">
          متن پاورقی (Footer)
        </label>
        <input
          type="text"
          value={footerText}
          onChange={(e) => setFooterText(e.target.value)}
          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
        />
      </div>

      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
        {savedMsg ? (
          <span className="text-xs font-medium text-emerald-700">{savedMsg}</span>
        ) : (
          <span className="text-xs text-slate-400">تغییرات بلافاصله ذخیره می‌شوند</span>
        )}
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'در حال ذخیره...' : 'ذخیره تنظیمات سایت'}</span>
        </button>
      </div>
    </form>
  );
}
