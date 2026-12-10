import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type {
  DiscoverResponse,
  DiscoveredModuleItem,
  InstalledModule,
  ModuleManifest,
  SiteSettings,
} from './src/types/module.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODULES_REPO_DIR = path.resolve(__dirname, 'modules-repo');
const DATA_DIR = path.resolve(__dirname, 'data');
const STATE_FILE = path.resolve(DATA_DIR, 'cms-state.json');

const SAFE_SLUG_RE = /^[a-zA-Z0-9_-]{1,64}$/;
const SAFE_GH_OWNER_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
const SAFE_GH_REPO_RE = /^[a-zA-Z0-9._-]{1,100}$/;
const SAFE_GH_BRANCH_RE = /^[a-zA-Z0-9._/-]{1,80}$/;

interface PersistedState {
  siteSettings: SiteSettings;
  installedModules: InstalledModule[];
  subscribers: string[];
}

function isSafeHttpOrAnchorUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('#') || trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function readLocalManifest(slug: string): ModuleManifest | null {
  if (!SAFE_SLUG_RE.test(slug)) return null;
  const targetPath = path.resolve(MODULES_REPO_DIR, slug, 'module.json');
  if (!targetPath.startsWith(MODULES_REPO_DIR + path.sep)) return null;
  if (!fs.existsSync(targetPath)) return null;
  try {
    const raw = fs.readFileSync(targetPath, 'utf-8');
    return JSON.parse(raw) as ModuleManifest;
  } catch {
    return null;
  }
}

function listAllLocalRepoManifests(): ModuleManifest[] {
  if (!fs.existsSync(MODULES_REPO_DIR)) return [];
  const entries = fs.readdirSync(MODULES_REPO_DIR, { withFileTypes: true });
  const manifests: ModuleManifest[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const manifest = readLocalManifest(entry.name);
    if (manifest) manifests.push(manifest);
  }
  return manifests.sort((a, b) => {
    if (a.id === 'site-banner') return -1;
    if (b.id === 'site-banner') return 1;
    return a.name.localeCompare(b.name, 'fa');
  });
}

function createInitialState(): PersistedState {
  const bannerManifest = readLocalManifest('site-banner');
  const initialModules: InstalledModule[] = bannerManifest
    ? [
        {
          manifest: bannerManifest,
          active: true,
          order: 0,
          installedAt: new Date().toISOString(),
          config: { ...bannerManifest.defaultConfig },
        },
      ]
    : [];

  return {
    siteSettings: {
      siteTitle: 'سازه‌پرس',
      navLinks: [
        { label: 'صفحه اصلی', href: '#top' },
        { label: 'ماژول‌ها', href: '#modules-view' },
        { label: 'مقالات', href: '#featured-articles' },
        { label: 'تماس', href: '#newsletter-cta' },
      ],
      primaryCtaLabel: 'مدیریت ماژول‌ها',
      primaryCtaHref: '#admin',
      footerText: 'ساخته‌شده با معماری ماژولار سازه‌پرس · متصل به مخزن گیت‌هاب پروژه',
      githubRepo: {
        mode: 'project-repo',
        owner: 'sazehpress',
        repo: 'sazehpress-modules',
        branch: 'main',
        modulesPath: 'modules',
      },
    },
    installedModules: initialModules,
    subscribers: [],
  };
}

function loadState(): PersistedState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STATE_FILE)) {
    const initial = createInitialState();
    fs.writeFileSync(STATE_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STATE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as PersistedState;
    if (!parsed.siteSettings || !Array.isArray(parsed.installedModules)) {
      throw new Error('Invalid state shape');
    }
    return parsed;
  } catch {
    const initial = createInitialState();
    fs.writeFileSync(STATE_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
}

function saveState(state: PersistedState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
}

function compareSemver(a: string, b: string): number {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i += 1) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

function normalizeRemoteManifest(
  rawObj: Record<string, unknown>,
  fallbackId: string,
  owner: string,
  repo: string,
  branch: string,
  filePath: string,
  htmlUrl?: string,
  sha?: string
): ModuleManifest {
  const idRaw = typeof rawObj.id === 'string' ? rawObj.id : fallbackId;
  const id = SAFE_SLUG_RE.test(idRaw) ? idRaw : fallbackId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);

  const validRenderers = new Set([
    'site-banner',
    'featured-articles',
    'stats-showcase',
    'pricing-plans',
    'faq-accordion',
    'newsletter-cta',
    'custom-block',
  ]);
  const rendererType =
    typeof rawObj.rendererType === 'string' && validRenderers.has(rawObj.rendererType)
      ? (rawObj.rendererType as ModuleManifest['rendererType'])
      : 'custom-block';

  const validCategories = new Set([
    'هدر و بنر',
    'محتوا و مقالات',
    'فروش و تعرفه',
    'ارتباط با مخاطب',
    'سفارشی',
  ]);
  const category =
    typeof rawObj.category === 'string' && validCategories.has(rawObj.category)
      ? (rawObj.category as ModuleManifest['category'])
      : 'سفارشی';

  const defaultConfig: Record<string, string | boolean | number> =
    rawObj.defaultConfig && typeof rawObj.defaultConfig === 'object'
      ? (rawObj.defaultConfig as Record<string, string | boolean | number>)
      : {
          title: typeof rawObj.name === 'string' ? rawObj.name : id,
          body:
            typeof rawObj.description === 'string'
              ? rawObj.description
              : 'این ماژول مستقیماً از مخزن گیت‌هاب پروژه دانلود و فعال شده است.',
          ctaLabel: 'مشاهده جزئیات',
          ctaHref: '#top',
        };

  const settingsSchema = Array.isArray(rawObj.settingsSchema)
    ? (rawObj.settingsSchema as ModuleManifest['settingsSchema'])
    : [
        { key: 'title', label: 'عنوان ماژول', type: 'text' as const },
        { key: 'body', label: 'توضیحات بخش', type: 'textarea' as const },
        { key: 'ctaLabel', label: 'متن دکمه', type: 'text' as const },
        { key: 'ctaHref', label: 'لینک دکمه', type: 'url' as const },
      ];

  return {
    id,
    name: typeof rawObj.name === 'string' ? rawObj.name : id,
    version: typeof rawObj.version === 'string' ? rawObj.version : '1.0.0',
    author: typeof rawObj.author === 'string' ? rawObj.author : owner,
    description:
      typeof rawObj.description === 'string'
        ? rawObj.description
        : `ماژول دریافت‌شده از مخزن ${owner}/${repo}`,
    category,
    rendererType,
    sourceType: 'github',
    githubSource: {
      owner,
      repo,
      branch,
      path: filePath,
      htmlUrl,
      sha,
    },
    changelog: typeof rawObj.changelog === 'string' ? rawObj.changelog : undefined,
    releasedAt:
      typeof rawObj.releasedAt === 'string'
        ? rawObj.releasedAt
        : new Date().toISOString().slice(0, 10),
    settingsSchema,
    defaultConfig,
  };
}

async function fetchGitHubJson(url: string): Promise<{ ok: boolean; status: number; data: unknown }> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'SazehPress-Modular-CMS/1.0',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const response = await fetch(url, { headers });
  if (!response.ok) {
    return { ok: false, status: response.status, data: null };
  }
  const data = await response.json();
  return { ok: true, status: response.status, data };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/state', (_req, res) => {
    const state = loadState();
    res.json({
      siteSettings: state.siteSettings,
      installedModules: [...state.installedModules].sort((a, b) => a.order - b.order),
      subscriberCount: state.subscribers.length,
    });
  });

  app.put('/api/site-settings', (req, res) => {
    const state = loadState();
    const body = req.body as Partial<SiteSettings>;

    if (typeof body.siteTitle === 'string' && body.siteTitle.trim()) {
      state.siteSettings.siteTitle = body.siteTitle.trim().slice(0, 60);
    }
    if (typeof body.primaryCtaLabel === 'string' && body.primaryCtaLabel.trim()) {
      state.siteSettings.primaryCtaLabel = body.primaryCtaLabel.trim().slice(0, 40);
    }
    if (typeof body.primaryCtaHref === 'string' && isSafeHttpOrAnchorUrl(body.primaryCtaHref)) {
      state.siteSettings.primaryCtaHref = body.primaryCtaHref.trim().slice(0, 200);
    }
    if (typeof body.footerText === 'string') {
      state.siteSettings.footerText = body.footerText.trim().slice(0, 200);
    }
    if (Array.isArray(body.navLinks)) {
      state.siteSettings.navLinks = body.navLinks
        .slice(0, 5)
        .filter(
          (item) =>
            item &&
            typeof item.label === 'string' &&
            item.label.trim().length > 0 &&
            isSafeHttpOrAnchorUrl(item.href)
        )
        .map((item) => ({
          label: item.label.trim().slice(0, 30),
          href: (item.href || '#top').trim().slice(0, 200),
        }));
    }
    if (body.githubRepo && typeof body.githubRepo === 'object') {
      const gr = body.githubRepo;
      state.siteSettings.githubRepo = {
        mode: gr.mode === 'remote-github' ? 'remote-github' : 'project-repo',
        owner: typeof gr.owner === 'string' ? gr.owner.trim().slice(0, 40) : state.siteSettings.githubRepo.owner,
        repo: typeof gr.repo === 'string' ? gr.repo.trim().slice(0, 100) : state.siteSettings.githubRepo.repo,
        branch: typeof gr.branch === 'string' ? gr.branch.trim().slice(0, 80) : state.siteSettings.githubRepo.branch,
        modulesPath:
          typeof gr.modulesPath === 'string'
            ? gr.modulesPath.trim().replace(/^\/+|\/+$/g, '').slice(0, 120)
            : state.siteSettings.githubRepo.modulesPath,
      };
    }

    saveState(state);
    res.json({ siteSettings: state.siteSettings });
  });

  app.post('/api/github/discover', async (req, res) => {
    const state = loadState();
    const { mode, owner, repo, branch, modulesPath } = req.body as {
      mode?: 'project-repo' | 'remote-github';
      owner?: string;
      repo?: string;
      branch?: string;
      modulesPath?: string;
    };

    const activeMode = mode === 'remote-github' ? 'remote-github' : 'project-repo';
    const installedMap = new Map(state.installedModules.map((m) => [m.manifest.id, m]));

    if (activeMode === 'project-repo') {
      const manifests = listAllLocalRepoManifests();
      const discovered: DiscoveredModuleItem[] = manifests.map((manifest) => {
        const existing = installedMap.get(manifest.id);
        return {
          manifest,
          installed: Boolean(existing),
          active: existing ? existing.active : false,
          installedVersion: existing?.manifest.version,
          updateAvailable: existing
            ? compareSemver(manifest.version, existing.manifest.version) > 0
            : false,
        };
      });

      const payload: DiscoverResponse = {
        sourceLabel: 'مخزن رسمی ماژول‌های پروژه (modules-repo)',
        mode: 'project-repo',
        scannedAt: new Date().toISOString(),
        modules: discovered,
      };
      return res.json(payload);
    }

    const cleanOwner = (owner ?? '').trim();
    const cleanRepo = (repo ?? '').trim();
    const cleanBranch = (branch ?? 'main').trim() || 'main';
    const cleanPath = (modulesPath ?? '').trim().replace(/^\/+|\/+$/g, '');

    if (!SAFE_GH_OWNER_RE.test(cleanOwner) || !SAFE_GH_REPO_RE.test(cleanRepo)) {
      return res.status(400).json({
        error: 'نام کاربری (owner) یا نام مخزن (repo) گیت‌هاب معتبر نیست.',
      });
    }
    if (!SAFE_GH_BRANCH_RE.test(cleanBranch) || cleanPath.includes('..')) {
      return res.status(400).json({
        error: 'نام شاخه (branch) یا مسیر پوشه ماژول‌ها معتبر نیست.',
      });
    }

    const encodedPath = cleanPath
      .split('/')
      .filter(Boolean)
      .map((seg) => encodeURIComponent(seg))
      .join('/');

    const contentsUrl = `https://api.github.com/repos/${encodeURIComponent(cleanOwner)}/${encodeURIComponent(cleanRepo)}/contents/${encodedPath}?ref=${encodeURIComponent(cleanBranch)}`;

    try {
      const dirResult = await fetchGitHubJson(contentsUrl);
      if (!dirResult.ok) {
        if (dirResult.status === 404) {
          return res.status(404).json({
            error: `مخزن یا مسیر «${cleanOwner}/${cleanRepo}${cleanPath ? '/' + cleanPath : ''}» در گیت‌هاب پیدا نشد.`,
          });
        }
        if (dirResult.status === 403) {
          return res.status(429).json({
            error: 'محدودیت موقت درخواست‌های API گیت‌هاب (Rate Limit) رخ داده است. کمی بعد دوباره تلاش کنید.',
          });
        }
        return res.status(502).json({
          error: `خطا در ارتباط با API گیت‌هاب (کد ${dirResult.status}).`,
        });
      }

      const entries = Array.isArray(dirResult.data) ? dirResult.data : [dirResult.data];
      const manifests: ModuleManifest[] = [];
      const nonModuleEntries: string[] = [];

      const dirCandidates = entries.filter(
        (item: Record<string, unknown>) => item && item.type === 'dir' && typeof item.name === 'string'
      );

      // Check direct module.json files or subfolder/module.json
      const directModuleJson = entries.find(
        (item: Record<string, unknown>) => item && item.type === 'file' && item.name === 'module.json'
      );

      if (directModuleJson && typeof directModuleJson.download_url === 'string') {
        const rawRes = await fetch(directModuleJson.download_url, {
          headers: { 'User-Agent': 'SazehPress-Modular-CMS/1.0' },
        });
        if (rawRes.ok) {
          const parsed = (await rawRes.json()) as Record<string, unknown>;
          manifests.push(
            normalizeRemoteManifest(
              parsed,
              cleanRepo,
              cleanOwner,
              cleanRepo,
              cleanBranch,
              String(directModuleJson.path || 'module.json'),
              typeof directModuleJson.html_url === 'string' ? directModuleJson.html_url : undefined,
              typeof directModuleJson.sha === 'string' ? directModuleJson.sha : undefined
            )
          );
        }
      }

      const subChecks = dirCandidates.slice(0, 15).map(async (dirItem: Record<string, unknown>) => {
        const dirName = String(dirItem.name);
        const subPath = cleanPath ? `${cleanPath}/${dirName}/module.json` : `${dirName}/module.json`;
        const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(cleanOwner)}/${encodeURIComponent(cleanRepo)}/${encodeURIComponent(cleanBranch)}/${subPath
          .split('/')
          .map(encodeURIComponent)
          .join('/')}`;
        try {
          const rawRes = await fetch(rawUrl, {
            headers: { 'User-Agent': 'SazehPress-Modular-CMS/1.0' },
          });
          if (rawRes.ok) {
            const parsed = (await rawRes.json()) as Record<string, unknown>;
            manifests.push(
              normalizeRemoteManifest(
                parsed,
                dirName,
                cleanOwner,
                cleanRepo,
                cleanBranch,
                subPath,
                typeof dirItem.html_url === 'string' ? dirItem.html_url : undefined,
                typeof dirItem.sha === 'string' ? dirItem.sha : undefined
              )
            );
          } else {
            nonModuleEntries.push(dirName);
          }
        } catch {
          nonModuleEntries.push(dirName);
        }
      });

      await Promise.all(subChecks);

      // Persist last scanned GitHub repo config
      state.siteSettings.githubRepo = {
        mode: 'remote-github',
        owner: cleanOwner,
        repo: cleanRepo,
        branch: cleanBranch,
        modulesPath: cleanPath,
      };
      saveState(state);

      const discovered: DiscoveredModuleItem[] = manifests.map((manifest) => {
        const existing = installedMap.get(manifest.id);
        return {
          manifest,
          installed: Boolean(existing),
          active: existing ? existing.active : false,
          installedVersion: existing?.manifest.version,
          updateAvailable: existing
            ? compareSemver(manifest.version, existing.manifest.version) > 0
            : false,
        };
      });

      const payload: DiscoverResponse = {
        sourceLabel: `${cleanOwner}/${cleanRepo}`,
        mode: 'remote-github',
        repoUrl: `https://github.com/${cleanOwner}/${cleanRepo}`,
        scannedAt: new Date().toISOString(),
        modules: discovered,
        nonModuleEntries,
        warning:
          discovered.length === 0
            ? 'در این مسیر مخزن گیت‌هاب هیچ فایل استاندارد module.json پیدا نشد. می‌توانید با الگوی زیر ماژول‌های خود را در این مخزن قرار دهید.'
            : undefined,
      };

      return res.json(payload);
    } catch {
      return res.status(502).json({
        error: 'امکان برقراری ارتباط با گیت‌هاب وجود ندارد.',
      });
    }
  });

  app.post('/api/modules/download', async (req, res) => {
    const state = loadState();
    const { modules, activate = true } = req.body as {
      modules?: ModuleManifest[];
      activate?: boolean;
    };

    if (!Array.isArray(modules) || modules.length === 0) {
      return res.status(400).json({ error: 'حداقل یک ماژول برای دانلود انتخاب کنید.' });
    }

    const updatedModules = [...state.installedModules];

    for (const candidate of modules.slice(0, 12)) {
      if (!candidate || typeof candidate.id !== 'string' || !SAFE_SLUG_RE.test(candidate.id)) {
        continue;
      }

      let verifiedManifest: ModuleManifest | null = null;

      if (candidate.sourceType === 'project-repo') {
        verifiedManifest = readLocalManifest(candidate.id);
      } else if (candidate.sourceType === 'github' && candidate.githubSource) {
        const { owner, repo, branch, path: ghPath } = candidate.githubSource;
        if (
          SAFE_GH_OWNER_RE.test(owner) &&
          SAFE_GH_REPO_RE.test(repo) &&
          SAFE_GH_BRANCH_RE.test(branch) &&
          typeof ghPath === 'string' &&
          !ghPath.includes('..')
        ) {
          const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(branch)}/${ghPath
            .split('/')
            .filter(Boolean)
            .map(encodeURIComponent)
            .join('/')}`;
          try {
            const rawRes = await fetch(rawUrl, {
              headers: { 'User-Agent': 'SazehPress-Modular-CMS/1.0' },
            });
            if (rawRes.ok) {
              const parsed = (await rawRes.json()) as Record<string, unknown>;
              verifiedManifest = normalizeRemoteManifest(
                parsed,
                candidate.id,
                owner,
                repo,
                branch,
                ghPath,
                candidate.githubSource.htmlUrl,
                candidate.githubSource.sha
              );
            }
          } catch {
            verifiedManifest = null;
          }
        }
      }

      if (!verifiedManifest) continue;

      const existingIdx = updatedModules.findIndex(
        (item) => item.manifest.id === verifiedManifest!.id
      );

      if (existingIdx >= 0) {
        const existing = updatedModules[existingIdx];
        updatedModules[existingIdx] = {
          ...existing,
          manifest: verifiedManifest,
          active: activate ? true : existing.active,
          config: {
            ...verifiedManifest.defaultConfig,
            ...existing.config,
          },
        };
      } else {
        const maxOrder = updatedModules.reduce((max, m) => Math.max(max, m.order), -1);
        updatedModules.push({
          manifest: verifiedManifest,
          active: Boolean(activate),
          order: verifiedManifest.id === 'site-banner' ? 0 : maxOrder + 1,
          installedAt: new Date().toISOString(),
          config: { ...verifiedManifest.defaultConfig },
        });
      }
    }

    updatedModules.sort((a, b) => a.order - b.order);
    updatedModules.forEach((m, idx) => {
      m.order = idx;
    });

    state.installedModules = updatedModules;
    saveState(state);

    res.json({
      installedModules: state.installedModules,
    });
  });

  app.patch('/api/modules/:id/toggle', (req, res) => {
    const { id } = req.params;
    if (!SAFE_SLUG_RE.test(id)) {
      return res.status(400).json({ error: 'شناسه ماژول نامعتبر است.' });
    }
    const state = loadState();
    const target = state.installedModules.find((m) => m.manifest.id === id);
    if (!target) {
      return res.status(404).json({ error: 'ماژول مورد نظر پیدا نشد.' });
    }
    const nextActive = typeof req.body?.active === 'boolean' ? req.body.active : !target.active;
    target.active = nextActive;
    saveState(state);
    res.json({ installedModules: state.installedModules });
  });

  app.patch('/api/modules/:id/config', (req, res) => {
    const { id } = req.params;
    if (!SAFE_SLUG_RE.test(id)) {
      return res.status(400).json({ error: 'شناسه ماژول نامعتبر است.' });
    }
    const state = loadState();
    const target = state.installedModules.find((m) => m.manifest.id === id);
    if (!target) {
      return res.status(404).json({ error: 'ماژول مورد نظر پیدا نشد.' });
    }
    const incoming = req.body?.config as Record<string, unknown>;
    if (!incoming || typeof incoming !== 'object') {
      return res.status(400).json({ error: 'تنظیمات ارسالی معتبر نیست.' });
    }

    const sanitizedConfig: Record<string, string | boolean | number> = { ...target.config };
    for (const field of target.manifest.settingsSchema) {
      const val = incoming[field.key];
      if (val === undefined) continue;
      if (field.type === 'toggle') {
        sanitizedConfig[field.key] = Boolean(val);
      } else if (field.type === 'url' || field.type === 'image') {
        if (typeof val === 'string' && isSafeHttpOrAnchorUrl(val)) {
          sanitizedConfig[field.key] = val.trim().slice(0, 500);
        }
      } else if (typeof val === 'string' || typeof val === 'number') {
        sanitizedConfig[field.key] = String(val).slice(0, 1500);
      }
    }

    target.config = sanitizedConfig;
    saveState(state);
    res.json({ installedModules: state.installedModules });
  });

  app.post('/api/modules/reorder', (req, res) => {
    const { orderedIds } = req.body as { orderedIds?: string[] };
    if (!Array.isArray(orderedIds)) {
      return res.status(400).json({ error: 'ترتیب ماژول‌ها نامعتبر است.' });
    }
    const state = loadState();
    const orderMap = new Map(orderedIds.map((id, index) => [id, index]));
    state.installedModules.sort((a, b) => {
      const oa = orderMap.has(a.manifest.id) ? orderMap.get(a.manifest.id)! : 999;
      const ob = orderMap.has(b.manifest.id) ? orderMap.get(b.manifest.id)! : 999;
      return oa - ob;
    });
    state.installedModules.forEach((m, idx) => {
      m.order = idx;
    });
    saveState(state);
    res.json({ installedModules: state.installedModules });
  });

  app.delete('/api/modules/:id', (req, res) => {
    const { id } = req.params;
    if (!SAFE_SLUG_RE.test(id)) {
      return res.status(400).json({ error: 'شناسه ماژول نامعتبر است.' });
    }
    const state = loadState();
    state.installedModules = state.installedModules
      .filter((m) => m.manifest.id !== id)
      .map((m, idx) => ({ ...m, order: idx }));
    saveState(state);
    res.json({ installedModules: state.installedModules });
  });

  app.post('/api/newsletter/subscribe', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'لطفاً یک نشانی ایمیل معتبر وارد کنید.' });
    }
    const state = loadState();
    if (!state.subscribers.includes(email)) {
      state.subscribers.push(email);
      saveState(state);
    }
    res.json({ ok: true, subscriberCount: state.subscribers.length });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SazehPress modular server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
