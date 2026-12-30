import { ExternalLink, History, RefreshCw, Shield, Trash2 } from 'lucide-react';
import type { AuditReport } from '../shared/types';
import { formatAuditDate, getScoreInterpretation } from '../shared/scoring';
import { DataSourceText } from './StatusText';

interface HistoryAndIntegrationsProps {
  history: AuditReport[];
  activeAuditId: string;
  onSelectAudit: (report: AuditReport) => void;
  onRerunUrl: (url: string) => void;
  onDeleteAudit: (id: string) => void;
  onClearAll: () => void;
}

export function HistoryAndIntegrations({
  history,
  activeAuditId,
  onSelectAudit,
  onRerunUrl,
  onDeleteAudit,
  onClearAll,
}: HistoryAndIntegrationsProps) {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Audit History &amp; Integrations</h1>
        <p className="mt-1 text-sm text-[#C6B5D6]">
          Revisit saved audits stored locally in this browser and review connected external data sources.
        </p>
      </div>

      {/* Clear Storage Distinction */}
      <div className="rounded-xl bg-[#1A1321] border border-[#F6E8FF]/15 p-4 flex items-start gap-3 text-xs text-[#D8C9E6]">
        <Shield className="w-4 h-4 text-[#D8B4FE] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="text-white font-semibold">Browser-Local Storage:</strong> Saved audit
          reports and technical checklist states are stored temporarily in this browser&apos;s{' '}
          <code className="font-mono text-[#E9D5FF]">localStorage</code> — they do not sync across
          devices or persist as a cloud account. Clearing browser data will remove this history.
        </p>
      </div>

      {/* Saved Audits */}
      <section className="glass-panel rounded-2xl p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#D8B4FE]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-white">Saved Audits ({history.length})</h2>
          </div>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="text-xs text-rose-300 hover:text-rose-200 underline cursor-pointer"
            >
              Clear All History
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#C2B1D2]">
            No saved audits in this browser yet. Run a live website audit or open the Sample Audit to populate history.
          </div>
        ) : (
          <ul className="divide-y divide-white/10">
            {history.map((item) => {
              const band = getScoreInterpretation(item.scores.overall);
              const isActive = item.id === activeAuditId;
              return (
                <li
                  key={item.id}
                  className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="font-semibold text-white text-sm truncate">{item.domain}</span>
                      <span className="text-xs text-[#8E7CA0]" aria-hidden="true">·</span>
                      <DataSourceText source={item.mode === 'demo' ? 'demo' : 'verified'} />
                      {isActive && (
                        <>
                          <span className="text-xs text-[#8E7CA0]" aria-hidden="true">·</span>
                          <span className="text-xs text-[#D8B4FE] font-medium">Currently Viewing</span>
                        </>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#B5A4C5] font-mono truncate">
                      {item.normalizedUrl} · {formatAuditDate(item.auditedAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div className="text-right mr-2">
                      <span className="font-mono text-sm font-bold text-white tabular-nums">
                        {item.scores.overall}/100
                      </span>
                      <p className="text-[11px]" style={{ color: band.color }}>
                        {band.label}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectAudit(item)}
                      className="px-3 py-1.5 rounded-lg bg-[#4B084A] hover:bg-[#611160] text-xs font-medium text-white transition-colors cursor-pointer"
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => onRerunUrl(item.normalizedUrl)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/15 hover:bg-white/5 text-xs text-[#E9D5FF] transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Re-run
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAudit(item.id)}
                      aria-label={`Delete audit for ${item.domain}`}
                      className="p-1.5 rounded-lg text-[#B5A4C5] hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* External Integrations Honesty Panel */}
      <section className="glass-panel rounded-2xl p-6">
        <h2 className="text-base font-semibold text-white mb-1">Data Sources &amp; Integrations</h2>
        <p className="text-xs text-[#A996BA] mb-5">
          Transparent status of optional external telemetry sources.
        </p>

        <div className="divide-y divide-white/10 text-sm">
          <div className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div>
              <h3 className="font-semibold text-white">Direct HTML &amp; Technical Crawler</h3>
              <p className="mt-1 text-xs text-[#C6B5D6]">
                Extracts title, meta description, headings, links, image alt tags, canonicals, JSON-LD,
                robots.txt, and XML sitemaps safely with private-network blocking.
              </p>
            </div>
            <span className="text-xs font-medium text-emerald-300 whitespace-nowrap">Active</span>
          </div>

          <div className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div>
              <h3 className="font-semibold text-white">Gemini AI Strategic Analysis</h3>
              <p className="mt-1 text-xs text-[#C6B5D6]">
                Server-side analysis for content quality, keyword ideas, topic clusters, GEO/AEO
                recommendations, and prioritized action plans.
              </p>
            </div>
            <span className="text-xs font-medium text-[#E9D5FF] whitespace-nowrap">
              Server-side API
            </span>
          </div>

          <div className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div>
              <h3 className="font-semibold text-white">Google PageSpeed Insights</h3>
              <p className="mt-1 text-xs text-[#C6B5D6]">
                Queried live during audits to retrieve mobile Lighthouse scores and Core Web Vitals.
                When rate-limited or unreachable, metrics display honestly as Unavailable.
              </p>
            </div>
            <span className="text-xs font-medium text-amber-200 whitespace-nowrap">
              Best-Effort Public API
            </span>
          </div>

          <div className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div>
              <h3 className="font-semibold text-white">Google Search Console</h3>
              <p className="mt-1 text-xs text-[#C6B5D6]">
                Not connected in this session. Search impressions, clicks, live keyword rankings, and
                verified coverage data are never fabricated when disconnected.
              </p>
            </div>
            <a
              href="https://search.google.com/search-console"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#C4A5E0] hover:text-white whitespace-nowrap"
            >
              Not Connected
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
