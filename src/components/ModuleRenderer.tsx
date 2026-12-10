import React, { useState } from 'react';
import { ArrowLeft, Check, ChevronDown, Layers } from 'lucide-react';
import type { InstalledModule } from '../types/module';

interface ModuleRendererProps {
  module: InstalledModule;
  onOpenAdmin: (tab?: 'installed' | 'github' | 'settings', moduleId?: string) => void;
  subscriberCount: number;
  onSubscribed: (newCount: number) => void;
}

function ImageWithFallback({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-500 border border-slate-200 ${className || ''}`}
      >
        <Layers className="w-8 h-8 mb-2 text-slate-400" strokeWidth={1.5} />
        <span className="text-xs font-medium">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function ModuleRenderer({
  module,
  onOpenAdmin,
  subscriberCount,
  onSubscribed,
}: ModuleRendererProps) {
  const { manifest, config } = module;
  const renderer = manifest.rendererType;

  if (renderer === 'site-banner') {
    const layout = String(config.layout || 'split');
    const kicker = String(config.kicker || '');
    const headline = String(config.headline || '');
    const subheadline = String(config.subheadline || '');
    const ctaLabel = String(config.ctaLabel || 'شروع کنید');
    const ctaHref = String(config.ctaHref || '#admin');
    const showSecondaryCta = Boolean(config.showSecondaryCta);
    const secondaryCtaLabel = String(config.secondaryCtaLabel || 'مشاهده ماژول‌ها');
    const imageUrl = String(
      config.imageUrl || '/src/assets/images/banner_hero_studio_1796917442616.jpg'
    );
    const accentColor = String(config.accentColor || '#1D4ED8');

    const handlePrimaryAction = (e: React.MouseEvent) => {
      if (ctaHref === '#admin') {
        e.preventDefault();
        onOpenAdmin('github');
      }
    };

    if (layout === 'full-bleed') {
      return (
        <section
          id="top"
          className="relative overflow-hidden bg-slate-950 text-white border-b border-slate-200"
        >
          <div className="absolute inset-0">
            <ImageWithFallback
              src={imageUrl}
              alt={headline}
              className="w-full h-full object-cover opacity-50"
            />
            <div className="absolute inset-0 bg-gradient-to-l from-slate-950/95 via-slate-950/75 to-slate-950/40" />
          </div>

          <div className="relative max-w-6xl mx-auto px-6 py-24 lg:py-32">
            <div className="max-w-2xl space-y-6">
              {kicker && (
                <p className="text-sm font-medium text-slate-300 tracking-wide">
                  {kicker}
                </p>
              )}
              <h1 className="text-[clamp(2rem,4vw,3.35rem)] font-bold leading-[1.2] tracking-tight text-balance">
                {headline}
              </h1>
              <p className="text-base lg:text-lg text-slate-200 leading-relaxed max-w-xl">
                {subheadline}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href={ctaHref}
                  onClick={handlePrimaryAction}
                  style={{ backgroundColor: accentColor }}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-white hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
                >
                  <span>{ctaLabel}</span>
                  <ArrowLeft className="w-4 h-4" />
                </a>
                {showSecondaryCta && (
                  <button
                    type="button"
                    onClick={() => onOpenAdmin('installed', manifest.id)}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-medium text-white border border-white/25 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{secondaryCtaLabel}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      );
    }

    if (layout === 'minimal') {
      return (
        <section id="top" className="bg-white border-b border-slate-200">
          <div className="max-w-4xl mx-auto px-6 py-20 lg:py-28 text-center space-y-6">
            {kicker && (
              <p className="text-sm font-medium text-slate-500">{kicker}</p>
            )}
            <h1 className="text-[clamp(2rem,4vw,3.35rem)] font-bold text-slate-950 leading-[1.2] tracking-tight text-balance mx-auto">
              {headline}
            </h1>
            <p className="text-base lg:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
              {subheadline}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <a
                href={ctaHref}
                onClick={handlePrimaryAction}
                style={{ backgroundColor: accentColor }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-white hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
              >
                <span>{ctaLabel}</span>
                <ArrowLeft className="w-4 h-4" />
              </a>
              {showSecondaryCta && (
                <button
                  type="button"
                  onClick={() => onOpenAdmin('installed', manifest.id)}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{secondaryCtaLabel}</span>
                </button>
              )}
            </div>
          </div>
        </section>
      );
    }

    // Default: split layout
    return (
      <section id="top" className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              {kicker && (
                <p className="text-sm font-medium text-slate-500">{kicker}</p>
              )}
              <h1 className="text-[clamp(2rem,3.7vw,3.15rem)] font-bold text-slate-950 leading-[1.22] tracking-tight text-balance">
                {headline}
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                {subheadline}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href={ctaHref}
                  onClick={handlePrimaryAction}
                  style={{ backgroundColor: accentColor }}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-white hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
                >
                  <span>{ctaLabel}</span>
                  <ArrowLeft className="w-4 h-4" />
                </a>
                {showSecondaryCta && (
                  <button
                    type="button"
                    onClick={() => onOpenAdmin('installed', manifest.id)}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{secondaryCtaLabel}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-72 sm:h-80 lg:h-full min-h-[340px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <ImageWithFallback
                  src={imageUrl}
                  alt={headline}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (renderer === 'featured-articles') {
    const sectionTitle = String(config.sectionTitle || 'مجله مهندسی و طراحی محصول');
    const sectionSubtitle = String(config.sectionSubtitle || '');
    const showImages = Boolean(config.showImages ?? true);
    const cols = String(config.columns || '2') === '3' ? 'lg:grid-cols-3' : 'lg:grid-cols-2';

    const articles = [
      {
        title: 'استانداردسازی ماژول‌های مستقل برای توسعه سریع وب‌سایت',
        excerpt:
          'چگونه با تعریف قرارداد ساده module.json هر بخش جدید سایت را بدون دست زدن به کد هسته از گیت‌هاب دریافت کنیم.',
        category: 'معماری نرم‌افزار',
        readTime: '۵ دقیقه مطالعه',
        date: '۱۶ آذر ۱۴۰۵',
        image: '/src/assets/images/article_editorial_one_1796917444085.jpg',
      },
      {
        title: 'طراحی سیستم‌های محتوای منعطف برای تیم‌های محصول',
        excerpt:
          'نگاهی به چیدمان بلوک‌ها، مدیریت تنظیمات هر افزونه و پیش‌نمایش زنده تغییرات پیش از انتشار نهایی.',
        category: 'طراحی سیستم',
        readTime: '۴ دقیقه مطالعه',
        date: '۱۲ آذر ۱۴۰۵',
        image: '/src/assets/images/article_editorial_two_1796917444752.jpg',
      },
      {
        title: 'مدیریت نسخه‌بندی و بروزرسانی خودکار افزونه‌ها از گیت‌هاب',
        excerpt:
          'مقایسه نسخه‌های معنایی (Semver) میان ماژول‌های نصب‌شده و مخزن گیت‌هاب برای بروزرسانی امن و بدون خطا.',
        category: 'استقرار و گیت‌هاب',
        readTime: '۶ دقیقه مطالعه',
        date: '۰۸ آذر ۱۴۰۵',
        image: '/src/assets/images/banner_hero_studio_1796917442616.jpg',
      },
    ];

    const visibleArticles = String(config.columns || '2') === '2' ? articles.slice(0, 2) : articles;

    return (
      <section id="featured-articles" className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-16 lg:py-20 space-y-10">
          <div className="max-w-2xl space-y-3">
            <h2 className="text-2xl lg:text-3xl font-bold text-slate-950 tracking-tight text-balance">
              {sectionTitle}
            </h2>
            {sectionSubtitle && (
              <p className="text-sm lg:text-base text-slate-600 leading-relaxed">
                {sectionSubtitle}
              </p>
            )}
          </div>

          <div className={`grid grid-cols-1 md:grid-cols-2 ${cols} gap-8`}>
            {visibleArticles.map((article, idx) => (
              <article
                key={idx}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
              >
                {showImages && (
                  <div className="aspect-[4/3] bg-slate-100 border-b border-slate-200 overflow-hidden">
                    <ImageWithFallback
                      src={article.image}
                      alt={article.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>{article.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.date}</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.readTime}</span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 leading-snug">
                      {article.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {article.excerpt}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (renderer === 'stats-showcase') {
    const heading = String(config.heading || 'آمار عملکرد معماری ماژولار');
    const metrics = [
      { value: String(config.metric1Value || '۱.۸ ثانیه'), label: String(config.metric1Label || '') },
      { value: String(config.metric2Value || '۹۹.۹٪'), label: String(config.metric2Label || '') },
      { value: String(config.metric3Value || '۴۲ تیم'), label: String(config.metric3Label || '') },
      { value: String(config.metric4Value || 'صفر'), label: String(config.metric4Label || '') },
    ];

    return (
      <section id="stats-showcase" className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-14 lg:py-16 space-y-8">
          <h2 className="text-xl lg:text-2xl font-bold text-slate-900 tracking-tight">
            {heading}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-slate-200 bg-slate-50/60">
            {metrics.map((m, idx) => (
              <div key={idx} className="p-6 space-y-2">
                <div className="text-2xl lg:text-3xl font-bold text-slate-950 tabular-nums">
                  {m.value}
                </div>
                <p className="text-xs lg:text-sm text-slate-600 leading-relaxed">
                  {m.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (renderer === 'pricing-plans') {
    const title = String(config.title || 'تعرفه خدمات');
    const subtitle = String(config.subtitle || '');
    const currency = String(config.currency || 'تومان');
    const highlightPro = Boolean(config.highlightPro ?? true);

    const plans = [
      {
        audience: 'برای سایت‌های شخصی و آزمایشی',
        name: 'پایه',
        price: currency === 'دلار' ? 'رایگان' : 'رایگان',
        cadence: 'همیشگی',
        features: ['اتصال به ۱ مخزن عمومی گیت‌هاب', 'تا ۵ ماژول فعال همزمان', 'پشتیبانی از ماژول بنر و مقالات'],
        cta: 'شروع رایگان',
        featured: false,
      },
      {
        audience: 'برای استودیوها و تیم‌های محصول',
        name: 'حرفه‌ای',
        price: currency === 'دلار' ? '$۲۹' : '۹۸۰,۰۰۰',
        cadence: `ماهانه (${currency})`,
        features: ['ماژول‌های نامحدود از مخزن گیت‌هاب', 'بروزرسانی خودکار و کنترل نسخه', 'ویرایشگر زنده چیدمان بخش‌ها'],
        cta: 'انتخاب پلن حرفه‌ای',
        featured: highlightPro,
      },
      {
        audience: 'برای سازمان‌ها و پرتال‌های چندتیمی',
        name: 'سازمانی',
        price: currency === 'دلار' ? '$۹۹' : '۳,۴۰۰,۰۰۰',
        cadence: `ماهانه (${currency})`,
        features: ['اتصال به مخازن خصوصی با توکن', 'استاندارد اختصاصی طراحی ماژول', 'پشتیبانی فنی مستقیم'],
        cta: 'درخواست مشاوره',
        featured: false,
      },
    ];

    return (
      <section id="pricing-plans" className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-16 lg:py-20 space-y-10">
          <div className="max-w-2xl space-y-3">
            <h2 className="text-2xl lg:text-3xl font-bold text-slate-950 tracking-tight">
              {title}
            </h2>
            {subtitle && (
              <p className="text-sm lg:text-base text-slate-600 leading-relaxed">{subtitle}</p>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {plans.map((plan, idx) => (
              <div
                key={idx}
                className={`rounded-xl p-7 bg-white flex flex-col justify-between space-y-8 ${
                  plan.featured
                    ? 'border-2 border-blue-700'
                    : 'border border-slate-200'
                }`}
              >
                <div className="space-y-4">
                  <div className="space-y-1">
                    <p className="text-xs text-slate-500">{plan.audience}</p>
                    <h3 className="text-xl font-bold text-slate-950">{plan.name}</h3>
                  </div>
                  <div className="pt-2 border-t border-slate-100">
                    <span className="text-3xl font-bold text-slate-950 tabular-nums">
                      {plan.price}
                    </span>
                    <span className="text-xs text-slate-500 mr-2">{plan.cadence}</span>
                  </div>
                  <ul className="space-y-3 pt-2 text-sm text-slate-600">
                    {plan.features.map((feat, fIdx) => (
                      <li key={fIdx} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenAdmin('github')}
                  className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                    plan.featured
                      ? 'bg-blue-700 text-white hover:bg-blue-800'
                      : 'bg-slate-100 text-slate-900 hover:bg-slate-200'
                  }`}
                >
                  {plan.cta}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (renderer === 'faq-accordion') {
    return <FaqAccordionView config={config} />;
  }

  if (renderer === 'newsletter-cta') {
    return (
      <NewsletterModuleView
        config={config}
        subscriberCount={subscriberCount}
        onSubscribed={onSubscribed}
      />
    );
  }

  // Safe generic renderer for custom GitHub modules
  const title = String(config.title || manifest.name);
  const body = String(config.body || manifest.description);
  const ctaLabel = String(config.ctaLabel || '');
  const ctaHref = String(config.ctaHref || '#top');

  return (
    <section id={`module-${manifest.id}`} className="bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-6 py-16">
        <div className="border border-slate-200 rounded-xl p-8 lg:p-10 bg-slate-50/50 space-y-4">
          <div className="text-xs text-slate-500 flex items-center gap-2">
            <span>ماژول گیت‌هاب</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">v{manifest.version}</span>
            {manifest.githubSource && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono">
                  {manifest.githubSource.owner}/{manifest.githubSource.repo}
                </span>
              </>
            )}
          </div>
          <h2 className="text-2xl font-bold text-slate-950">{title}</h2>
          <p className="text-sm lg:text-base text-slate-600 leading-relaxed max-w-3xl">{body}</p>
          {ctaLabel && (
            <div className="pt-2">
              <a
                href={ctaHref}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                {ctaLabel}
              </a>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function FaqAccordionView({ config }: { config: Record<string, string | boolean | number> }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const title = String(config.title || 'پرسش‌های متداول');
  const items = [
    { q: String(config.q1 || ''), a: String(config.a1 || '') },
    { q: String(config.q2 || ''), a: String(config.a2 || '') },
    { q: String(config.q3 || ''), a: String(config.a3 || '') },
  ].filter((item) => item.q.trim().length > 0);

  return (
    <section id="faq-accordion" className="bg-white border-b border-slate-200">
      <div className="max-w-4xl mx-auto px-6 py-16 lg:py-20 space-y-8">
        <h2 className="text-2xl lg:text-3xl font-bold text-slate-950 tracking-tight">
          {title}
        </h2>
        <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 bg-white">
          {items.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={idx}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 p-5 text-right hover:bg-slate-50 transition-colors"
                >
                  <span className="text-sm lg:text-base font-semibold text-slate-900">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 text-sm text-slate-600 leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function NewsletterModuleView({
  config,
  subscriberCount,
  onSubscribed,
}: {
  config: Record<string, string | boolean | number>;
  subscriberCount: number;
  onSubscribed: (count: number) => void;
}) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const title = String(config.title || 'عضویت در خبرنامه');
  const description = String(config.description || '');
  const buttonLabel = String(config.buttonLabel || 'عضویت');
  const placeholder = String(config.placeholder || 'name@company.com');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus('submitting');
    setMessage('');
    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus('error');
        setMessage(data.error || 'خطا در ثبت ایمیل');
        return;
      }
      setStatus('success');
      setMessage('ایمیل شما با موفقیت در خبرنامه ثبت شد.');
      setEmail('');
      if (typeof data.subscriberCount === 'number') {
        onSubscribed(data.subscriberCount);
      }
    } catch {
      setStatus('error');
      setMessage('خطا در برقراری ارتباط با سرور');
    }
  };

  return (
    <section id="newsletter-cta" className="bg-slate-50 border-b border-slate-200">
      <div className="max-w-4xl mx-auto px-6 py-16 lg:py-20">
        <div className="bg-white border border-slate-200 rounded-xl p-8 lg:p-10 space-y-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-2xl font-bold text-slate-950 tracking-tight">{title}</h2>
            {description && (
              <p className="text-sm text-slate-600 leading-relaxed">{description}</p>
            )}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-lg">
            <input
              type="email"
              dir="ltr"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={placeholder}
              className="flex-1 px-4 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
            <button
              type="submit"
              disabled={status === 'submitting'}
              className="px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              {status === 'submitting' ? 'در حال ثبت...' : buttonLabel}
            </button>
          </form>

          {message && (
            <p
              className={`text-xs font-medium ${
                status === 'error' ? 'text-red-600' : 'text-emerald-700'
              }`}
            >
              {message}
            </p>
          )}

          {subscriberCount > 0 && (
            <p className="text-xs text-slate-500 tabular-nums">
              تعداد مشترکین ثبت‌شده در سرور: {subscriberCount} نفر
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
