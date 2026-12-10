export type ModuleCategory =
  | 'هدر و بنر'
  | 'محتوا و مقالات'
  | 'فروش و تعرفه'
  | 'ارتباط با مخاطب'
  | 'سفارشی';

export type ModuleRendererType =
  | 'site-banner'
  | 'featured-articles'
  | 'stats-showcase'
  | 'pricing-plans'
  | 'faq-accordion'
  | 'newsletter-cta'
  | 'custom-block';

export interface ModuleSettingOption {
  label: string;
  value: string;
}

export interface ModuleSettingField {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'url' | 'select' | 'toggle' | 'color' | 'image';
  options?: ModuleSettingOption[];
  placeholder?: string;
}

export interface GitHubSourceInfo {
  owner: string;
  repo: string;
  branch: string;
  path: string;
  htmlUrl?: string;
  sha?: string;
}

export interface ModuleManifest {
  id: string;
  name: string;
  version: string;
  author: string;
  description: string;
  category: ModuleCategory;
  rendererType: ModuleRendererType;
  sourceType: 'project-repo' | 'github';
  githubSource?: GitHubSourceInfo;
  changelog?: string;
  releasedAt: string;
  settingsSchema: ModuleSettingField[];
  defaultConfig: Record<string, string | boolean | number>;
}

export interface InstalledModule {
  manifest: ModuleManifest;
  active: boolean;
  order: number;
  installedAt: string;
  config: Record<string, string | boolean | number>;
}

export interface NavLinkItem {
  label: string;
  href: string;
}

export interface GitHubRepoConfig {
  mode: 'project-repo' | 'remote-github';
  owner: string;
  repo: string;
  branch: string;
  modulesPath: string;
}

export interface SiteSettings {
  siteTitle: string;
  navLinks: NavLinkItem[];
  primaryCtaLabel: string;
  primaryCtaHref: string;
  footerText: string;
  githubRepo: GitHubRepoConfig;
}

export interface DiscoveredModuleItem {
  manifest: ModuleManifest;
  installed: boolean;
  active: boolean;
  installedVersion?: string;
  updateAvailable: boolean;
}

export interface DiscoverResponse {
  sourceLabel: string;
  mode: 'project-repo' | 'remote-github';
  repoUrl?: string;
  scannedAt: string;
  modules: DiscoveredModuleItem[];
  nonModuleEntries?: string[];
  warning?: string;
}
