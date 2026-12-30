import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Cpu,
  FileText,
  History,
  KeyRound,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { validateAndNormalizeUrl } from '../shared/urlValidation';
import { InfoModal, type FooterModalTopic } from './InfoModal';

interface LandingPageProps {
  initialUrl?: string;
  historyCount: number;
  onStartAudit: (normalizedUrl: string) => void;
  onOpenSampleAudit: () => void;
  onOpenHistory: () => void;
}

const HERO_IMAGE_URL = '/src/assets/images/dwd_hero_backdrop_1798609083884.jpg';

export function LandingPage({
  initialUrl = '',
  historyCount,
  onStartAudit,
  onOpenSampleAudit,
  onOpenHistory,
}: LandingPageProps) {
  const [urlInput, setUrlInput] = useState(initialUrl);
  const [error, setError] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [footerTopic, setFooterTopic] = useState<FooterModalTopic>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const check = validateAndNormalizeUrl(urlInput);
    if (!check.valid || !check.normalizedUrl) {
      setError(check.error || 'Please enter a valid website URL.');
      return;
    }
    setError('');
    onStartAudit(check.normalizedUrl);
  };

  const scrollToFeatures = () => {
    document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
  };

  const focusUrlInput = () => {
    const input = document.getElementById('audit-url-input') as HTMLInputElement | null;
    input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => input?.focus(), 250);
  };

  return (
    <div className="min-h-screen bg-[#100B16] text-white flex flex-col">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#100B16]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Digitally Well Done
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#CBBAD9]"
          >
            <a
              href="#features"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <button
              type="button"
              onClick={onOpenSampleAudit}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sample Report
            </button>
            <button
              type="button"
              onClick={() => setFooterTopic('contact')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Contact
            </button>
          </nav>

          <button
            type="button"
            onClick={focusUrlInput}
            className="dwd-gradient-btn px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Start Audit
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-white/10">
          {!heroImgFailed ? (
            <img
              src={HERO_IMAGE_URL}
              alt="Sculptural smoked glass architectural composition in deep plum and dark obsidian lighting"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-right opacity-85"
            />
          ) : (
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 78% 35%, rgba(75, 8, 74, 0.55) 0%, rgba(16, 11, 22, 0.95) 60%, #100B16 100%)',
              }}
              aria-hidden="true"
            />
          )}
          <div className="absolute inset-0 hero-scrim" aria-hidden="true" />

          <div className="relative max-w-7xl mx-auto px-6 py-20 md:py-28 lg:py-32">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#E9D5FF] mb-5">
                DWD AI Marketing Auditor · SEO, Content, Technical &amp; AI Search
              </p>

              <h1
                className="text-[clamp(2.35rem,4.4vw,3.9rem)] font-bold leading-[1.08] tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                Discover What&apos;s Holding Your Website Back.
              </h1>

              <p className="mt-6 text-base md:text-lg text-[#D8C9E6] leading-relaxed max-w-xl">
                Get a complete AI-powered digital marketing audit and discover actionable
                opportunities to improve your SEO, content, website performance and AI search
                visibility.
              </p>

              <form onSubmit={handleSubmit} className="mt-9" noValidate>
                <label htmlFor="audit-url-input" className="sr-only">
                  Website URL to audit
                </label>
                <div className="flex flex-col sm:flex-row gap-3 p-2 rounded-2xl bg-[#1A1321]/90 border border-[#F6E8FF]/18 backdrop-blur-md">
                  <div className="flex items-center flex-1 gap-3 px-3.5 py-2">
                    <Search className="w-5 h-5 text-[#C4A5E0] shrink-0" aria-hidden="true" />
                    <input
                      id="audit-url-input"
                      type="url"
                      inputMode="url"
                      value={urlInput}
                      onChange={(e) => {
                        setUrlInput(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="https://yourwebsite.com"
                      className="w-full bg-transparent text-white placeholder-[#8E7CA0] text-sm md:text-base focus:outline-none"
                      autoComplete="url"
                    />
                  </div>
                  <button
                    type="submit"
                    className="dwd-gradient-btn px-6 py-3.5 rounded-xl text-sm font-semibold text-white inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Start Free Website Audit
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {error && (
                  <p role="alert" className="mt-3 text-sm text-rose-300 font-medium">
                    {error}
                  </p>
                )}
              </form>

              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                <button
                  type="button"
                  onClick={scrollToFeatures}
                  className="px-5 py-2.5 rounded-lg text-sm font-medium text-[#F6E8FF] border border-[#F6E8FF]/20 hover:bg-[#F6E8FF]/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Explore Features
                </button>
                <button
                  type="button"
                  onClick={onOpenSampleAudit}
                  className="text-sm font-medium text-[#D8C7E8] hover:text-white underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Preview Sample Audit (Demo Mode)
                </button>
                {historyCount > 0 && (
                  <button
                    type="button"
                    onClick={onOpenHistory}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#C4A5E0] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <History className="w-4 h-4" aria-hidden="true" />
                    Saved Audits ({historyCount})
                  </button>
                )}
              </div>

              <p className="mt-7 text-xs text-[#B5A4C5]">
                Verified HTML crawl · Honest data-source labels · Branded PDF &amp; CSV exports
              </p>
            </div>
          </div>
        </section>

        {/* Four Feature Cards — Asymmetric Bento Grid */}
        <section id="features" className="max-w-7xl mx-auto px-6 py-20 md:py-24">
          <div className="max-w-2xl mb-12">
            <h2
              className="text-2xl md:text-4xl font-bold tracking-tight text-white"
              style={{ textWrap: 'balance' }}
            >
              Built for Complete Search, Content &amp; AI Visibility Audits
            </h2>
            <p className="mt-3 text-[#C6B5D6] leading-relaxed">
              Every module separates directly verified website measurements from AI-generated
              strategic recommendations—zero fabricated vanity metrics.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <article className="md:col-span-7 glass-panel rounded-2xl p-7 flex flex-col justify-between hover:border-[#F6E8FF]/20 transition-colors">
              <div>
                <div className="w-11 h-11 rounded-xl bg-[#4B084A]/65 border border-[#F6E8FF]/15 flex items-center justify-center mb-5">
                  <Search className="w-5 h-5 text-[#F6E8FF]" aria-hidden="true" />
                </div>
                <p className="text-xs font-medium text-[#C4A5E0] mb-1.5">01. On-Page &amp; Semantics</p>
                <h3 className="text-xl font-semibold text-white">AI SEO Analysis</h3>
                <p className="mt-2.5 text-sm md:text-[15px] text-[#CEBEDD] leading-relaxed max-w-xl">
                  Audit 13 core SEO parameters including title tags, meta descriptions, heading
                  hierarchy, canonical implementation, image alt text, internal linking, indexability,
                  and structured data—complete with importance ratings and specific fixes.
                </p>
              </div>
              <p className="mt-6 text-xs text-[#A996BA]">
                Overall SEO Score · Status Filtering · Specific Solutions
              </p>
            </article>

            <article className="md:col-span-5 glass-panel rounded-2xl p-7 flex flex-col justify-between hover:border-[#F6E8FF]/20 transition-colors">
              <div>
                <div className="w-11 h-11 rounded-xl bg-[#4B084A]/65 border border-[#F6E8FF]/15 flex items-center justify-center mb-5">
                  <KeyRound className="w-5 h-5 text-[#F6E8FF]" aria-hidden="true" />
                </div>
                <p className="text-xs font-medium text-[#C4A5E0] mb-1.5">02. Intent &amp; Clusters</p>
                <h3 className="text-xl font-semibold text-white">Keyword Research</h3>
                <p className="mt-2.5 text-sm md:text-[15px] text-[#CEBEDD] leading-relaxed">
                  Discover AI-generated keywords organized across Primary, Secondary, Long-Tail,
                  Local, Question-Based, and Transactional categories with topic clustering and CSV
                  export.
                </p>
              </div>
              <p className="mt-6 text-xs text-[#A996BA]">
                Clearly labeled as AI-generated ideas (no fake search volume)
              </p>
            </article>

            <article className="md:col-span-5 glass-panel rounded-2xl p-7 flex flex-col justify-between hover:border-[#F6E8FF]/20 transition-colors">
              <div>
                <div className="w-11 h-11 rounded-xl bg-[#4B084A]/65 border border-[#F6E8FF]/15 flex items-center justify-center mb-5">
                  <SlidersHorizontal className="w-5 h-5 text-[#F6E8FF]" aria-hidden="true" />
                </div>
                <p className="text-xs font-medium text-[#C4A5E0] mb-1.5">03. Interactive Execution</p>
                <h3 className="text-xl font-semibold text-white">Technical SEO Audit</h3>
                <p className="mt-2.5 text-sm md:text-[15px] text-[#CEBEDD] leading-relaxed">
                  Inspect HTTPS, XML sitemap, robots.txt, mobile viewport, redirects, sample broken
                  links, schema, and PageSpeed Insights availability inside an interactive 14-point
                  checklist.
                </p>
              </div>
              <p className="mt-6 text-xs text-[#A996BA]">
                Persistent Task Progress · CSV Developer Export
              </p>
            </article>

            <article className="md:col-span-7 glass-panel rounded-2xl p-7 flex flex-col justify-between hover:border-[#F6E8FF]/20 transition-colors">
              <div>
                <div className="w-11 h-11 rounded-xl bg-[#4B084A]/65 border border-[#F6E8FF]/15 flex items-center justify-center mb-5">
                  <Cpu className="w-5 h-5 text-[#F6E8FF]" aria-hidden="true" />
                </div>
                <p className="text-xs font-medium text-[#C4A5E0] mb-1.5">04. GEO &amp; AEO Readiness</p>
                <h3 className="text-xl font-semibold text-white">AI Search Optimisation</h3>
                <p className="mt-2.5 text-sm md:text-[15px] text-[#CEBEDD] leading-relaxed max-w-xl">
                  Evaluate how clearly your website communicates direct answers, entity details,
                  author expertise, FAQs, and citation-ready structure for modern answer engines
                  including Google AI Overviews and ChatGPT search—plus ready-to-copy JSON-LD schema.
                </p>
              </div>
              <p className="mt-6 text-xs text-[#A996BA]">
                AI Search Readiness Score · FAQ &amp; Entity Recommendations
              </p>
            </article>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-t border-white/10 bg-[#150E1C]">
          <div className="max-w-7xl mx-auto px-6 py-20 md:py-24">
            <div className="max-w-2xl mb-14">
              <h2
                className="text-2xl md:text-4xl font-bold tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                How It Works
              </h2>
              <p className="mt-3 text-[#C6B5D6]">
                From raw URL to a prioritized, downloadable digital marketing action plan in four
                clear stages.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                {
                  step: '01',
                  title: 'Enter your website URL.',
                  body: 'Paste any public HTTP or HTTPS website address. Unsafe or private network destinations are automatically blocked.',
                },
                {
                  step: '02',
                  title: 'AI analyses your website.',
                  body: 'We fetch your HTML, verify robots.txt and XML sitemaps, check PageSpeed availability, and run Gemini AI strategic analysis.',
                },
                {
                  step: '03',
                  title: 'Review your marketing performance.',
                  body: 'Explore circular score gauges, interactive charts, SEO filters, keyword clusters, GEO/AEO findings, and technical checklists.',
                },
                {
                  step: '04',
                  title: 'Download your personalised audit report.',
                  body: 'Export a branded multi-page PDF executive report or CSV spreadsheets for developers and content writers.',
                },
              ].map((item) => (
                <div key={item.step} className="border-t border-[#F6E8FF]/20 pt-5">
                  <span className="font-mono text-sm font-semibold text-[#D8B4FE] tabular-nums">
                    Step {item.step}
                  </span>
                  <h3 className="mt-3 text-lg font-semibold text-white leading-snug">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-[#C4B4D4] leading-relaxed">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Data Transparency & Final CTA */}
        <section className="max-w-7xl mx-auto px-6 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 glass-panel rounded-2xl p-8 flex flex-col justify-center">
              <div className="inline-flex items-center gap-2 text-sm font-medium text-[#E9D5FF] mb-3">
                <ShieldCheck className="w-5 h-5 text-[#D8B4FE]" aria-hidden="true" />
                Transparent Methodology
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
                Honest Reporting Over Vanity Scores
              </h2>
              <p className="mt-3 text-sm md:text-base text-[#CEBEDD] leading-relaxed">
                Every finding inside DWD AI Marketing Auditor is clearly tagged as{' '}
                <strong className="text-white font-semibold">Verified</strong> (directly observed in
                your HTML, robots.txt, sitemap, or PageSpeed Insights),{' '}
                <strong className="text-white font-semibold">AI Estimated</strong> (strategic
                guidance generated from page content), or{' '}
                <strong className="text-white font-semibold">Unavailable</strong> (such as live
                Search Console impressions when not connected).
              </p>
            </div>

            <div className="lg:col-span-5 rounded-2xl p-8 bg-gradient-to-br from-[#4B084A] via-[#3A0C42] to-[#1A1321] border border-[#F6E8FF]/20 flex flex-col justify-between">
              <div>
                <FileText className="w-7 h-7 text-[#F6E8FF] mb-4" aria-hidden="true" />
                <h3 className="text-xl font-bold text-white">Ready to see what the report looks like?</h3>
                <p className="mt-2.5 text-sm text-[#EAD9F7] leading-relaxed">
                  Audit your own URL above, or open the clearly labeled Demo Mode sample report for
                  digitallywelldone.com to test every module and export.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={focusUrlInput}
                  className="px-5 py-2.5 rounded-lg bg-white text-[#100B16] hover:bg-[#F6E8FF] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  Audit My Website
                </button>
                <button
                  type="button"
                  onClick={onOpenSampleAudit}
                  className="px-5 py-2.5 rounded-lg border border-white/25 text-white hover:bg-white/10 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
                >
                  Open Sample Audit
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Premium Footer */}
      <footer className="border-t border-white/10 bg-[#0C0811]">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div>
              <p className="font-display text-lg font-bold text-white">Digitally Well Done</p>
              <p className="mt-1 text-sm text-[#B2A1C2]">
                AI-powered digital marketing audits ·{' '}
                <a
                  href="https://digitallywelldone.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#E9D5FF] hover:text-white underline underline-offset-4"
                >
                  digitallywelldone.com
                </a>
              </p>
            </div>

            <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-[#CBBAD9]">
              <button
                type="button"
                onClick={() => setFooterTopic('about')}
                className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                About Us
              </button>
              <button
                type="button"
                onClick={() => setFooterTopic('services')}
                className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                Services
              </button>
              <button
                type="button"
                onClick={() => setFooterTopic('contact')}
                className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                Contact
              </button>
              <button
                type="button"
                onClick={() => setFooterTopic('privacy')}
                className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => setFooterTopic('terms')}
                className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                Terms and Conditions
              </button>
            </nav>
          </div>

          <div className="mt-8 pt-6 border-t border-white/10 text-xs text-[#8E7CA0] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p>© {new Date().getFullYear()} Digitally Well Done (DWD). All rights reserved.</p>
            <p>Audit history saves locally in this browser without requiring an account.</p>
          </div>
        </div>
      </footer>

      <InfoModal topic={footerTopic} onClose={() => setFooterTopic(null)} />
    </div>
  );
}
