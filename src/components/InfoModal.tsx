import { useState, type FormEvent } from 'react';
import { X, CheckCircle2, ExternalLink } from 'lucide-react';

export type FooterModalTopic = 'about' | 'services' | 'contact' | 'privacy' | 'terms' | null;

interface InfoModalProps {
  topic: FooterModalTopic;
  onClose: () => void;
}

export function InfoModal({ topic, onClose }: InfoModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!topic) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (!message.trim()) {
      setFormError('Please include a brief note about your marketing goals.');
      return;
    }
    setFormError('');
    setSubmitted(true);
  };

  const titles: Record<Exclude<FooterModalTopic, null>, string> = {
    about: 'About Digitally Well Done',
    services: 'Services',
    contact: 'Contact Digitally Well Done',
    privacy: 'Privacy Policy',
    terms: 'Terms and Conditions',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dwd-info-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-2xl bg-[#1A1321] border border-[#F6E8FF]/15 shadow-2xl overflow-hidden max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <h2 id="dwd-info-modal-title" className="text-lg font-semibold text-white">
            {titles[topic]}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-[#C7B8D6] hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto text-sm text-[#D8C9E6] leading-relaxed space-y-4">
          {topic === 'about' && (
            <>
              <p>
                Digitally Well Done (DWD) is a digital marketing brand dedicated to transparent,
                evidence-led growth across search engine optimisation, content strategy, technical
                web foundations, and AI search visibility (GEO &amp; AEO).
              </p>
              <p>
                We built the DWD AI Marketing Auditor to help founders, marketing leads, and
                development teams quickly identify concrete priorities without wading through
                fabricated vanity metrics.
              </p>
              <a
                href="https://digitallywelldone.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#E9D5FF] hover:text-white font-medium underline underline-offset-4"
              >
                Visit digitallywelldone.com
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </>
          )}

          {topic === 'services' && (
            <div className="divide-y divide-white/10">
              {[
                {
                  title: '01. Technical SEO & Audits',
                  body: 'Crawlability diagnostics, Core Web Vitals engineering plans, indexation hygiene, canonicalization, and structured JSON-LD implementation.',
                },
                {
                  title: '02. Content Strategy & Editorial Growth',
                  body: 'Topic clusters, intent-mapped landing pages, conversion copywriting, and editorial calendars tailored to buyer search journeys.',
                },
                {
                  title: '03. AI Search Optimisation (GEO & AEO)',
                  body: 'Direct-answer structuring, entity consistency, FAQ architecture, and citation-ready authority assets for modern answer engines.',
                },
                {
                  title: '04. Ongoing Performance Partnerships',
                  body: 'Monthly reporting, Search Console telemetry reviews, and continuous experimentation aligned with qualified revenue goals.',
                },
              ].map((item) => (
                <div key={item.title} className="py-3.5 first:pt-0 last:pb-0">
                  <h3 className="text-base font-semibold text-white">{item.title}</h3>
                  <p className="mt-1 text-[#C4B4D4]">{item.body}</p>
                </div>
              ))}
            </div>
          )}

          {topic === 'contact' && (
            <div>
              {submitted ? (
                <div className="py-6 text-center space-y-3">
                  <CheckCircle2 className="w-10 h-10 text-emerald-300 mx-auto" />
                  <h3 className="text-base font-semibold text-white">Inquiry Prepared</h3>
                  <p className="text-sm text-[#C4B4D4]">
                    Thanks, {name}. Note that this demo interface validates submissions locally; to
                    reach our team directly, visit{' '}
                    <a
                      href="https://digitallywelldone.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#E9D5FF] underline"
                    >
                      digitallywelldone.com
                    </a>
                    .
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setName('');
                      setEmail('');
                      setWebsite('');
                      setMessage('');
                      onClose();
                    }}
                    className="mt-2 px-4 py-2 rounded-lg text-sm font-medium bg-white/10 hover:bg-white/15 text-white transition-colors"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  <p className="text-xs text-[#B7A6C8]">
                    Share your website and audit goals. You can also reach us directly at{' '}
                    <a
                      href="https://digitallywelldone.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#E9D5FF] underline"
                    >
                      digitallywelldone.com
                    </a>
                    .
                  </p>
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-medium text-[#E9D5FF] mb-1.5">
                      Full Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-lg bg-[#100B16] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-[#7E6E90] focus:border-[#C084FC] focus:outline-none"
                      placeholder="Your name"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="contact-email" className="block text-xs font-medium text-[#E9D5FF] mb-1.5">
                        Work Email
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full rounded-lg bg-[#100B16] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-[#7E6E90] focus:border-[#C084FC] focus:outline-none"
                        placeholder="you@company.com"
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-site" className="block text-xs font-medium text-[#E9D5FF] mb-1.5">
                        Website (optional)
                      </label>
                      <input
                        id="contact-site"
                        type="url"
                        value={website}
                        onChange={(e) => setWebsite(e.target.value)}
                        className="w-full rounded-lg bg-[#100B16] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-[#7E6E90] focus:border-[#C084FC] focus:outline-none"
                        placeholder="https://yourwebsite.com"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="contact-msg" className="block text-xs font-medium text-[#E9D5FF] mb-1.5">
                      How can we help?
                    </label>
                    <textarea
                      id="contact-msg"
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full rounded-lg bg-[#100B16] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-[#7E6E90] focus:border-[#C084FC] focus:outline-none resize-none"
                      placeholder="Tell us about your SEO, content, or AI search priorities."
                    />
                  </div>
                  {formError && <p className="text-xs text-rose-300">{formError}</p>}
                  <div className="flex justify-end gap-3 pt-1">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 rounded-lg text-sm font-medium text-[#C7B8D6] hover:text-white hover:bg-white/5 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="dwd-gradient-btn px-5 py-2 rounded-lg text-sm font-semibold text-white whitespace-nowrap"
                    >
                      Send Message
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {topic === 'privacy' && (
            <>
              <p>
                When you run a live audit, the submitted URL is validated and fetched strictly to
                extract publicly available HTML signals (titles, meta tags, headings, links, images,
                and schema markup).
              </p>
              <p>
                Audit history and technical SEO checklist completions are stored locally in your
                browser&apos;s temporary storage (<code className="font-mono text-xs text-[#E9D5FF]">localStorage</code>) so you
                can revisit previous reports without creating an account. Clearing your browser data
                removes this history.
              </p>
              <p>
                AI analysis requests are processed server-side with stateless storage settings and
                without exposing service credentials in the browser.
              </p>
            </>
          )}

          {topic === 'terms' && (
            <>
              <p>
                DWD AI Marketing Auditor is provided for informational and strategic digital
                marketing analysis. Only audit public websites you own or are authorized to inspect.
              </p>
              <p>
                AI-generated recommendations, keyword suggestions, and GEO/AEO readiness assessments
                are strategic estimates and do not constitute guarantees of search engine rankings,
                traffic growth, or AI Overview citations.
              </p>
              <p>
                Live metrics (such as HTML attributes and PageSpeed Insights data when available) are
                labeled separately from AI-estimated and unavailable metrics throughout the app and
                exported reports.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
