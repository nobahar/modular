import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpCircle,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FolderGit2,
  RefreshCw,
  Search,
  Settings2,
} from 'lucide-react';
import type {
  DiscoverResponse,
  DiscoveredModuleItem,
  GitHubRepoConfig,
  InstalledModule,
  ModuleManifest,
} from '../types/module';

interface GitHubRegistryPanelProps {
  githubRepoConfig: GitHubRepoConfig;
  onModulesUpdated: (modules: InstalledModule[]) => void;
  onConfigureModule: (moduleId: string) => void;
}

const SAMPLE_MODULE_JSON = `{
  "id": "promo-notice",
  "name": "نوار اطلاع‌رسانی ویژه",
  "version": "1.0.0",
  "author": "تیم شما",
  "description": "نمایش پیام یا کمپین جدید در صفحه اصلی",
  "category": "سفارشی",
  "rendererType": "custom-block",
  "releasedAt": "2026-12-10",
  "defaultConfig": {
    "title": "انتشار نسخه جدید محصول",
    "body": "جزئیات تغییرات این نسخه را بررسی کنید.",
    "ctaLabel": "مشاهده جزئیات",
    "ctaHref": "#top"
  }
}`;

const CATEGORIES = [
  'همه',
  'هدر و بنر',
  'محتوا و مقالات',
  'فروش و تعرفه',
  'ارتباط با مخاطب',
  'سفارشی',
] as const;

export function GitHubRegistryPanel({
  githubRepoConfig,
  onModulesUpdated,
  onConfigureModule,
}: GitHubRegistryPanelProps) {
  const [mode, setMode] = useState<'project-repo' | 'remote-github'>(githubRepoConfig.mode);
  const [owner, setOwner] = useState(githubRepoConfig.owner);
  const [repo, setRepo] = useState(githubRepoConfig.repo);
  const [branch, setBranch] = useState(githubRepoConfig.branch);
  const [modulesPath, setModulesPath] = useState(githubRepoConfig.modulesPath);

  const [loading, setLoading] = useState(false);
  const [downloadingIds, setDownloadingIds] = useState<Set<string>>(new Set());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [discovery, setDiscovery] = useState<DiscoverResponse | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('همه');
  const [showSchemaGuide, setShowSchemaGuide] = useState(false);
  const [copiedSpec, setCopiedSpec] = useState(false);

  const runDiscovery = async (targetMode: 'project-repo' | 'remote-github') => {
    setLoading(true);
    setError('');
    setFeedback('');
    setSelectedIds(new Set());
    try {
      const res = await fetch('/api/github/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: targetMode,
          owner,
          repo,
          branch,
          modulesPath,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'خطا در بررسی مخزن ماژول‌ها');
        setDiscovery(null);
      } else {
        setDiscovery(data as DiscoverResponse);
      }
    } catch {
      setError('امکان اتصال به سرور برای بررسی مخزن وجود ندارد.');
      setDiscovery(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runDiscovery(mode);
  }, []);

  const handleModeSwitch = (nextMode: 'project-repo' | 'remote-github') => {
    setMode(nextMode);
    if (nextMode === 'project-repo') {
      runDiscovery('project-repo');
    } else {
      setError('');
      setFeedback('');
    }
  };

  const filteredModules = useMemo(() => {
    if (!discovery) return [];
    const q = searchQuery.trim().toLowerCase();
    return discovery.modules.filter((item) => {
      const matchesCat =
        activeCategory === 'همه' || item.manifest.category === activeCategory;
      const matchesQuery =
        !q ||
        item.manifest.name.toLowerCase().includes(q) ||
        item.manifest.id.toLowerCase().includes(q) ||
        item.manifest.description.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [discovery, searchQuery, activeCategory]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const downloadAndActivate = async (manifests: ModuleManifest[]) => {
    if (manifests.length === 0) return;
    const ids = new Set(manifests.map((m) => m.id));
    setDownloadingIds(ids);
    setError('');
    setFeedback('');
    try {
      const res = await fetch('/api/modules/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modules: manifests, activate: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'خطا در دانلود و فعال‌سازی ماژول');
        return;
      }
      onModulesUpdated(data.installedModules as InstalledModule[]);
      setSelectedIds(new Set());
      setFeedback(
        manifests.length === 1
          ? `ماژول «${manifests[0].name}» با موفقیت دانلود و در سایت فعال شد.`
          : `${manifests.length} ماژول انتخاب‌شده با موفقیت دانلود و در سایت فعال شدند.`
      );
      await runDiscovery(mode);
    } catch {
      setError('خطا در دانلود ماژول از مخزن');
    } finally {
      setDownloadingIds(new Set());
    }
  };

  const handleBulkDownload = () => {
    if (!discovery) return;
    const selectedManifests = discovery.modules
      .filter((item) => selectedIds.has(item.manifest.id))
      .map((item) => item.manifest);
    downloadAndActivate(selectedManifests);
  };

  const copySchemaSpec = () => {
    navigator.clipboard?.writeText(SAMPLE_MODULE_JSON);
    setCopiedSpec(true);
    setTimeout(() => setCopiedSpec(false), 1800);
  };

  const downloadableItems = filteredModules.filter(
    (item) => !item.installed || item.updateAvailable
  );

  return (
    <div className="space-y-6">
      {/* Repository Connection Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-950">
              اتصال به مخزن ماژول‌ها (GitHub Discovery)
            </h2>
            <p className="text-xs text-slate-600">
              مخزن پروژه یا هر مخزن عمومی گیت‌هاب را اسکن کنید تا ماژول‌های جدید و بروزرسانی‌ها شناسایی شوند.
            </p>
          </div>

          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start shrink-0">
            <button
              type="button"
              onClick={() => handleModeSwitch('project-repo')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'project-repo'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              مخزن رسمی پروژه
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('remote-github')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'remote-github'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              مخزن گیت‌هاب سفارشی
            </button>
          </div>
        </div>

        {mode === 'remote-github' ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runDiscovery('remote-github');
            }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 pt-2 border-t border-slate-100"
          >
            <div className="lg:col-span-3 space-y-1">
              <label className="block text-xs font-medium text-slate-700">
                نام کاربری یا سازمان (Owner)
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                placeholder="username"
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div className="lg:col-span-3 space-y-1">
              <label className="block text-xs font-medium text-slate-700">
                نام مخزن (Repository)
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={repo}
                onChange={(e) => setRepo(e.target.value)}
                placeholder="my-cms-modules"
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div className="lg:col-span-2 space-y-1">
              <label className="block text-xs font-medium text-slate-700">
                شاخه (Branch)
              </label>
              <input
                type="text"
                dir="ltr"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="main"
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div className="lg:col-span-2 space-y-1">
              <label className="block text-xs font-medium text-slate-700">
                پوشه ماژول‌ها (Path)
              </label>
              <input
                type="text"
                dir="ltr"
                value={modulesPath}
                onChange={(e) => setModulesPath(e.target.value)}
                placeholder="modules"
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div className="lg:col-span-2 flex items-end">
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>{loading ? 'در حال اسکن...' : 'بررسی گیت‌هاب'}</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <FolderGit2 className="w-4 h-4 text-slate-500 shrink-0" />
              <span>مسیر مخزن محلی پروژه:</span>
              <code dir="ltr" className="font-mono text-slate-900">
                /modules-repo/*/module.json
              </code>
            </div>
            <button
              type="button"
              onClick={() => runDiscovery('project-repo')}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>بررسی مجدد ماژول‌های جدید</span>
            </button>
          </div>
        )}

        {/* Collapsible GitHub Spec Guide */}
        <div className="pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setShowSchemaGuide((v) => !v)}
            className="inline-flex items-center gap-2 text-xs font-medium text-blue-700 hover:text-blue-800 transition-colors"
          >
            <Code2 className="w-4 h-4" />
            <span>
              {showSchemaGuide
                ? 'بستن راهنمای ساختار مخزن گیت‌هاب'
                : 'راهنمای افزودن ماژول جدید به مخزن گیت‌هاب (module.json)'}
            </span>
          </button>

          {showSchemaGuide && (
            <div className="mt-3 p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs text-slate-700 leading-relaxed">
                  کافی است در مخزن گیت‌هاب خود پوشه‌ای مانند{' '}
                  <code dir="ltr" className="font-mono text-slate-950">
                    modules/my-module/module.json
                  </code>{' '}
                  بسازید و ساختار زیر را قرار دهید تا سیستم بلافاصله آن را شناسایی کند:
                </p>
                <button
                  type="button"
                  onClick={copySchemaSpec}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 shrink-0 whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedSpec ? 'کپی شد' : 'کپی نمونه'}</span>
                </button>
              </div>
              <pre
                dir="ltr"
                className="text-xs font-mono bg-slate-900 text-slate-100 p-4 rounded-lg overflow-x-auto leading-relaxed"
              >
                {SAMPLE_MODULE_JSON}
              </pre>
            </div>
          )}
        </div>
      </div>

      {/* Feedback / Error Messages */}
      {error && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">{error}</p>
            <p className="text-red-700">
              اطمینان حاصل کنید مخزن عمومی (Public) است و مسیر واردشده در گیت‌هاب وجود دارد.
            </p>
          </div>
        </div>
      )}

      {feedback && (
        <div className="flex items-center gap-2.5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {discovery?.warning && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-2">
          <p className="font-semibold">{discovery.warning}</p>
          {discovery.nonModuleEntries && discovery.nonModuleEntries.length > 0 && (
            <p className="text-amber-800">
              پوشه‌های یافت‌شده در این مسیر (فاقد فایل module.json):{' '}
              <span dir="ltr" className="font-mono">
                {discovery.nonModuleEntries.join(', ')}
              </span>
            </p>
          )}
        </div>
      )}

      {/* Search, Category Filter & Bulk Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجوی نام یا شناسه ماژول..."
              className="w-full pr-9 pl-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  activeCategory === cat
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {downloadableItems.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (selectedIds.size === downloadableItems.length) {
                  setSelectedIds(new Set());
                } else {
                  setSelectedIds(new Set(downloadableItems.map((i) => i.manifest.id)));
                }
              }}
              className="px-3 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg bg-white hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              {selectedIds.size === downloadableItems.length
                ? 'لغو انتخاب همه'
                : `انتخاب ${downloadableItems.length} ماژول جدید`}
            </button>
          )}

          {selectedIds.size > 0 && (
            <button
              type="button"
              onClick={handleBulkDownload}
              disabled={downloadingIds.size > 0}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>دانلود و فعال‌سازی ({selectedIds.size})</span>
            </button>
          )}
        </div>
      </div>

      {/* Discovery Results */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((skeleton) => (
            <div
              key={skeleton}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 animate-pulse"
            >
              <div className="h-4 bg-slate-200 rounded w-1/3" />
              <div className="h-5 bg-slate-200 rounded w-2/3" />
              <div className="h-10 bg-slate-100 rounded w-full" />
              <div className="h-8 bg-slate-200 rounded w-1/4" />
            </div>
          ))}
        </div>
      ) : filteredModules.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredModules.map((item: DiscoveredModuleItem) => {
            const { manifest, installed, active, installedVersion, updateAvailable } = item;
            const isDownloading = downloadingIds.has(manifest.id);
            const isSelected = selectedIds.has(manifest.id);
            const canSelect = !installed || updateAvailable;

            return (
              <div
                key={manifest.id}
                className={`bg-white border rounded-xl p-6 flex flex-col justify-between space-y-5 transition-colors ${
                  isSelected ? 'border-blue-700 bg-blue-50/20' : 'border-slate-200'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      {canSelect && (
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(manifest.id)}
                          aria-label={`انتخاب ${manifest.name}`}
                          className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                        />
                      )}
                      <div className="space-y-1">
                        <h3 className="text-base font-bold text-slate-950">{manifest.name}</h3>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono tabular-nums">v{manifest.version}</span>
                          <span aria-hidden="true">·</span>
                          <span>{manifest.author}</span>
                          <span aria-hidden="true">·</span>
                          <span>{manifest.category}</span>
                        </div>
                      </div>
                    </div>

                    {/* Explicit Status Label + Icon (Zero Pill) */}
                    <div className="shrink-0 flex items-center gap-1.5 text-xs font-medium">
                      {updateAvailable ? (
                        <span className="inline-flex items-center gap-1 text-amber-700">
                          <ArrowUpCircle className="w-3.5 h-3.5" />
                          <span>آپدیت (از v{installedVersion})</span>
                        </span>
                      ) : installed ? (
                        <span
                          className={`inline-flex items-center gap-1 ${
                            active ? 'text-emerald-700' : 'text-slate-600'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{active ? 'فعال در سایت' : 'نصب‌شده'}</span>
                        </span>
                      ) : (
                        <span className="text-blue-700">آماده دانلود</span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs lg:text-sm text-slate-600 leading-relaxed">
                    {manifest.description}
                  </p>

                  {manifest.changelog && (
                    <p className="text-xs text-slate-500">
                      تغییرات اخیر: {manifest.changelog}
                    </p>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
                    <span>{manifest.id}</span>
                    {manifest.githubSource?.htmlUrl && (
                      <a
                        href={manifest.githubSource.htmlUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {installed && (
                      <button
                        type="button"
                        onClick={() => onConfigureModule(manifest.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors whitespace-nowrap"
                      >
                        <Settings2 className="w-3.5 h-3.5" />
                        <span>تنظیمات</span>
                      </button>
                    )}

                    {(!installed || updateAvailable) && (
                      <button
                        type="button"
                        disabled={isDownloading}
                        onClick={() => downloadAndActivate([manifest])}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>
                          {isDownloading
                            ? 'در حال نصب...'
                            : updateAvailable
                            ? 'بروزرسانی ماژول'
                            : 'دانلود و فعال‌سازی'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-900">
            هیچ ماژولی با این فیلتر یافت نشد
          </p>
          <p className="text-xs text-slate-500">
            فیلتر دسته‌بندی را تغییر دهید یا مخزن دیگری را اسکن کنید.
          </p>
        </div>
      )}
    </div>
  );
}
