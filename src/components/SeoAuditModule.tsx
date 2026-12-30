import { useState } from 'react';
import { Search } from 'lucide-react';
import type { AuditReport, AuditStatus } from '../shared/types';
import { filterSeoParameters, getScoreInterpretation } from '../shared/scoring';
import { DataSourceText, StatusLabel } from './StatusText';

interface SeoAuditModuleProps {
  report: AuditReport;
}

const STATUS_TABS: Array<'All' | AuditStatus> = ['All', 'Critical', 'Needs Improvement', 'Passed'];

export function SeoAuditModule({ report }: SeoAuditModuleProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | AuditStatus>('All');

  const filtered = filterSeoParameters(report.seoParameters, query, statusFilter);
  const band = getScoreInterpretation(report.scores.seo);

  const counts = {
    All: report.seoParameters.length,
    Critical: report.seoParameters.filter((p) => p.status === 'Critical').length,
    'Needs Improvement': report.seoParameters.filter((p) => p.status === 'Needs Improvement').length,
    Passed: report.seoParameters.filter((p) => p.status === 'Passed').length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">SEO Audit</h1>
          <p className="mt-1 text-sm text-[#C6B5D6]">
            Detailed evaluation of on-page metadata, hierarchy, links, indexability, and schema markup.
          </p>
        </div>
        <div className="glass-panel rounded-xl px-5 py-3 flex items-baseline gap-3 shrink-0">
          <span className="text-xs text-[#B5A4C5]">Overall SEO Score</span>
          <span className="font-mono text-2xl font-bold text-white tabular-nums">
            {report.scores.seo}
          </span>
          <span className="text-xs font-medium" style={{ color: band.color }}>
            {band.label}
          </span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#1A1321] border border-white/10">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === tab
                  ? 'bg-[#4B084A] text-white'
                  : 'text-[#C2B1D2] hover:text-white hover:bg-white/5'
              }`}
            >
              {tab} ({counts[tab]})
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="w-4 h-4 text-[#9E8CB0] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search SEO parameters..."
            aria-label="Search SEO parameters"
            className="w-full rounded-xl bg-[#1A1321] border border-white/10 pl-10 pr-4 py-2 text-sm text-white placeholder-[#8E7CA0] focus:border-[#C084FC] focus:outline-none"
          />
        </div>
      </div>

      {/* Parameter List */}
      {filtered.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center">
          <p className="text-sm text-[#CEBEDD]">No SEO parameters match your current filter.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setStatusFilter('All');
            }}
            className="mt-3 text-xs font-medium text-[#D8B4FE] hover:text-white underline cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="glass-panel rounded-2xl divide-y divide-white/10">
          {filtered.map((param) => (
            <article key={param.id} className="p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h2 className="text-base font-semibold text-white">{param.name}</h2>
                    <span className="text-xs text-[#A996BA]" aria-hidden="true">·</span>
                    <span className="text-xs text-[#C6B5D6]">Importance: {param.importance}</span>
                    <span className="text-xs text-[#A996BA]" aria-hidden="true">·</span>
                    <DataSourceText source={param.dataSource} />
                  </div>
                  {param.observedValue && (
                    <p className="mt-2 font-mono text-xs text-[#E9D5FF] bg-[#100B16] border border-white/10 rounded-lg px-3 py-1.5 inline-block max-w-full break-words">
                      {param.observedValue}
                    </p>
                  )}
                </div>
                <div className="shrink-0">
                  <StatusLabel status={param.status} />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs font-medium text-[#A996BA] mb-1">Finding</p>
                  <p className="text-[#D8C9E6] leading-relaxed">{param.explanation}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-[#D8B4FE] mb-1">Recommended Solution</p>
                  <p className="text-white/95 leading-relaxed">{param.recommendedSolution}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
