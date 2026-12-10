import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  CircleDashed,
  Plus,
  Save,
  Settings2,
  Trash2,
} from 'lucide-react';
import type { InstalledModule, ModuleSettingField } from '../types/module';

interface InstalledModulesPanelProps {
  installedModules: InstalledModule[];
  initialSelectedId?: string;
  onModulesUpdated: (modules: InstalledModule[]) => void;
  onGoToGitHub: () => void;
}

export function InstalledModulesPanel({
  installedModules,
  initialSelectedId,
  onModulesUpdated,
  onGoToGitHub,
}: InstalledModulesPanelProps) {
  const [selectedId, setSelectedId] = useState<string>(
    initialSelectedId || installedModules[0]?.manifest.id || ''
  );
  const [draftConfig, setDraftConfig] = useState<Record<string, string | boolean | number>>({});
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sortedModules = [...installedModules].sort((a, b) => a.order - b.order);
  const selectedModule =
    sortedModules.find((m) => m.manifest.id === selectedId) || sortedModules[0] || null;

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
    }
  }, [initialSelectedId]);

  useEffect(() => {
    if (selectedModule) {
      setDraftConfig({ ...selectedModule.config });
      setSaveMessage('');
    }
  }, [selectedModule?.manifest.id, installedModules]);

  const handleToggle = async (mod: InstalledModule) => {
    const res = await fetch(`/api/modules/${encodeURIComponent(mod.manifest.id)}/toggle`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !mod.active }),
    });
    if (res.ok) {
      const data = await res.json();
      onModulesUpdated(data.installedModules);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sortedModules.length) return;
    const reordered = [...sortedModules];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    const res = await fetch('/api/modules/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderedIds: reordered.map((m) => m.manifest.id) }),
    });
    if (res.ok) {
      const data = await res.json();
      onModulesUpdated(data.installedModules);
    }
  };

  const handleUninstall = async (id: string) => {
    const res = await fetch(`/api/modules/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      const data = await res.json();
      onModulesUpdated(data.installedModules);
      setConfirmDeleteId(null);
      if (selectedId === id) {
        setSelectedId(data.installedModules[0]?.manifest.id || '');
      }
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedModule) return;
    setSaving(true);
    setSaveMessage('');
    try {
      const res = await fetch(
        `/api/modules/${encodeURIComponent(selectedModule.manifest.id)}/config`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ config: draftConfig }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        onModulesUpdated(data.installedModules);
        setSaveMessage('تنظیمات با موفقیت روی سایت ذخیره شد.');
      }
    } finally {
      setSaving(false);
    }
  };

  const updateField = (key: string, value: string | boolean) => {
    setDraftConfig((prev) => ({ ...prev, [key]: value }));
    setSaveMessage('');
  };

  if (sortedModules.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-4">
        <h2 className="text-base font-bold text-slate-950">
          هنوز ماژولی نصب نشده است
        </h2>
        <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
          به بخش مخزن گیت‌هاب بروید و اولین ماژول‌ها مانند بنر سایت، مقالات یا فرم خبرنامه را دانلود و فعال کنید.
        </p>
        <button
          type="button"
          onClick={onGoToGitHub}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>دریافت ماژول از گیت‌هاب</span>
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left/Main List of Installed Modules */}
      <div className="lg:col-span-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            چیدمان و وضعیت ماژول‌ها ({sortedModules.length})
          </h2>
          <button
            type="button"
            onClick={onGoToGitHub}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>افزودن ماژول جدید</span>
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {sortedModules.map((mod, idx) => {
            const isSelected = selectedModule?.manifest.id === mod.manifest.id;
            return (
              <div
                key={mod.manifest.id}
                className={`p-4 space-y-3 transition-colors ${
                  isSelected ? 'bg-slate-50/90' : 'bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedId(mod.manifest.id)}
                    className="text-right space-y-1 flex-1"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-slate-400 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span className="text-sm font-bold text-slate-950">
                        {mod.manifest.name}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono">v{mod.manifest.version}</span>
                      <span aria-hidden="true">·</span>
                      <span>{mod.manifest.category}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          mod.active ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        {mod.active ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <CircleDashed className="w-3 h-3" />
                        )}
                        <span>{mod.active ? 'فعال در سایت' : 'غیرفعال'}</span>
                      </span>
                    </div>
                  </button>

                  {/* Reorder + Toggle Controls */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMove(idx, -1)}
                      aria-label="انتقال به بالا"
                      className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sortedModules.length - 1}
                      onClick={() => handleMove(idx, 1)}
                      aria-label="انتقال به پایین"
                      className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggle(mod)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        mod.active
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      {mod.active ? 'غیرفعال کردن' : 'فعال‌سازی در سایت'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedId(mod.manifest.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                        isSelected
                          ? 'border-blue-700 text-blue-700 bg-blue-50/50'
                          : 'border-slate-300 text-slate-700 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <Settings2 className="w-3.5 h-3.5" />
                      <span>ویرایش محتوا</span>
                    </button>
                  </div>

                  {confirmDeleteId === mod.manifest.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleUninstall(mod.manifest.id)}
                        className="px-2.5 py-1 rounded-md bg-red-600 text-white text-xs font-medium hover:bg-red-700"
                      >
                        تایید حذف
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 rounded-md text-xs text-slate-600 hover:bg-slate-100"
                      >
                        انصراف
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(mod.manifest.id)}
                      aria-label="حذف ماژول"
                      className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Inspector: Dynamic Settings Editor */}
      <div className="lg:col-span-6">
        {selectedModule && (
          <form
            onSubmit={handleSaveConfig}
            className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
          >
            <div className="pb-4 border-b border-slate-100 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-950">
                  تنظیمات ماژول: {selectedModule.manifest.name}
                </h3>
                <span className="text-xs font-mono text-slate-400">
                  {selectedModule.manifest.id}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {selectedModule.manifest.description}
              </p>
            </div>

            <div className="space-y-4">
              {selectedModule.manifest.settingsSchema.map((field: ModuleSettingField) => {
                const value = draftConfig[field.key];

                if (field.type === 'toggle') {
                  return (
                    <label
                      key={field.key}
                      className="flex items-center justify-between gap-3 py-2 cursor-pointer"
                    >
                      <span className="text-xs font-medium text-slate-800">{field.label}</span>
                      <input
                        type="checkbox"
                        checked={Boolean(value)}
                        onChange={(e) => updateField(field.key, e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                      />
                    </label>
                  );
                }

                if (field.type === 'select' && field.options) {
                  return (
                    <div key={field.key} className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-700">
                        {field.label}
                      </label>
                      <select
                        value={String(value ?? '')}
                        onChange={(e) => updateField(field.key, e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                      >
                        {field.options.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                }

                if (field.type === 'image') {
                  return (
                    <div key={field.key} className="space-y-2">
                      <label className="block text-xs font-medium text-slate-700">
                        {field.label}
                      </label>
                      {field.options && field.options.length > 0 && (
                        <div className="grid grid-cols-3 gap-2">
                          {field.options.map((opt) => {
                            const selected = String(value ?? '') === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => updateField(field.key, opt.value)}
                                className={`rounded-lg overflow-hidden border text-right transition-all ${
                                  selected
                                    ? 'border-blue-700 ring-2 ring-blue-700/20'
                                    : 'border-slate-200 hover:border-slate-300'
                                }`}
                              >
                                <img
                                  src={opt.value}
                                  alt={opt.label}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-14 object-cover"
                                />
                                <span className="block p-1.5 text-[11px] text-slate-700 truncate">
                                  {opt.label}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                      <input
                        type="text"
                        dir="ltr"
                        value={String(value ?? '')}
                        onChange={(e) => updateField(field.key, e.target.value)}
                        placeholder="https://... یا مسیر تصویر"
                        className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                      />
                    </div>
                  );
                }

                if (field.type === 'color') {
                  return (
                    <div key={field.key} className="flex items-center justify-between gap-4">
                      <label className="text-xs font-medium text-slate-700">
                        {field.label}
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={String(value || '#1D4ED8')}
                          onChange={(e) => updateField(field.key, e.target.value)}
                          className="h-8 w-10 rounded border border-slate-300 cursor-pointer"
                        />
                        <span dir="ltr" className="text-xs font-mono text-slate-500">
                          {String(value || '#1D4ED8')}
                        </span>
                      </div>
                    </div>
                  );
                }

                if (field.type === 'textarea') {
                  return (
                    <div key={field.key} className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-700">
                        {field.label}
                      </label>
                      <textarea
                        rows={3}
                        value={String(value ?? '')}
                        onChange={(e) => updateField(field.key, e.target.value)}
                        placeholder={field.placeholder}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700 leading-relaxed"
                      />
                    </div>
                  );
                }

                return (
                  <div key={field.key} className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700">
                      {field.label}
                    </label>
                    <input
                      type="text"
                      dir={field.type === 'url' ? 'ltr' : 'rtl'}
                      value={String(value ?? '')}
                      onChange={(e) => updateField(field.key, e.target.value)}
                      placeholder={field.placeholder}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
              {saveMessage ? (
                <span className="text-xs font-medium text-emerald-700">{saveMessage}</span>
              ) : (
                <span className="text-xs text-slate-400">
                  تغییرات بلافاصله در سایت زنده اعمال می‌شوند
                </span>
              )}

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'در حال ذخیره...' : 'ذخیره تنظیمات'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
