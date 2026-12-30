import { useState } from 'react';
import { Check, Copy, Download, Info, Search } from 'lucide-react';
import type { AuditReport, KeywordCategory } from '../shared/types';
import { filterKeywords } from '../shared/scoring';
import { downloadKeywordsCsv } from '../utils/exportReport';
import { DataSourceText } from './StatusText';

interface KeywordResearchModuleProps {
  report: AuditReport;
}

const KEYWORD_CATEGORIES: Array<'All' | KeywordCategory> = [
  'All',
  'Primary Keywords',
  'Secondary Keywords',
  'Long-Tail Keywords',
  'Local SEO Keywords',
  'Question-Based Keywords',
  'Transactional Keywords',
];

export function KeywordResearchModule({ report }: KeywordResearchModuleProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | KeywordCategory>('All');
  const [viewMode, setViewMode] = useState<'table' | 'clusters'>('table');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = filterKeywords(report.keywords, query, category);

  const copyKeyword = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for restricted clipboard contexts
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Keyword Research</h1>
          <p className="mt-1 text-sm text-[#C6B5D6]">
            {report.keywords.length} strategic keyword ideas grouped across six intent categories and{' '}
            {report.keywordClusters.length} topic clusters.
          </p>
        </div>

        <button
          type="button"
          onClick={() => downloadKeywordsCsv(report)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#F6E8FF]/20 bg-[#1A1321] hover:bg-[#22192B] text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#D8B4FE]" aria-hidden="true" />
          Export Keywords CSV
        </button>
      </div>

      {/* Honest AI vs Live Search Data Notice */}
      <div className="rounded-xl bg-[#1A1321] border border-[#F6E8FF]/15 p-4 flex items-start gap-3 text-xs text-[#D8C9E6]">
        <Info className="w-4 h-4 text-[#D8B4FE] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="text-white font-semibold">Data Transparency:</strong> These are{' '}
          {report.mode === 'demo' ? 'Demo Mode sample' : 'AI-generated strategic'} keyword ideas
          derived from website content and positioning. Relevance and competition labels are
          qualitative AI estimates — live monthly search volume, CPC, and verified keyword
          difficulty require a connected third-party keyword database or Google Search Console.
        </p>
      </div>

      {/* View Toggle & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#1A1321] border border-white/10 self-start">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              viewMode === 'table' ? 'bg-[#4B084A] text-white' : 'text-[#C2B1D2] hover:text-white'
            }`}
          >
            Keyword Table
          </button>
          <button
            type="button"
            onClick={() => setViewMode('clusters')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              viewMode === 'clusters' ? 'bg-[#4B084A] text-white' : 'text-[#C2B1D2] hover:text-white'
            }`}
          >
            Topic Clusters ({report.keywordClusters.length})
          </button>
        </div>

        {viewMode === 'table' && (
          <div className="relative w-full md:w-72">
            <Search
              className="w-4 h-4 text-[#9E8CB0] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search keywords or clusters..."
              aria-label="Search keywords"
              className="w-full rounded-xl bg-[#1A1321] border border-white/10 pl-10 pr-4 py-2 text-sm text-white placeholder-[#8E7CA0] focus:border-[#C084FC] focus:outline-none"
            />
          </div>
        )}
      </div>

      {viewMode === 'table' ? (
        <>
          {/* Category Filter Tabs */}
          <div className="flex flex-wrap gap-1.5">
            {KEYWORD_CATEGORIES.map((cat) => {
              const count =
                cat === 'All'
                  ? report.keywords.length
                  : report.keywords.filter((k) => k.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer border ${
                    category === cat
                      ? 'bg-[#4B084A] border-[#F6E8FF]/25 text-white'
                      : 'bg-[#1A1321] border-white/10 text-[#C2B1D2] hover:text-white hover:border-white/20'
                  }`}
                >
                  {cat.replace(' Keywords', '')} ({count})
                </button>
              );
            })}
          </div>

          <div className="glass-panel rounded-2xl overflow-hidden">
            {filtered.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#CEBEDD]">
                No keywords match your current search or category filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-xs text-[#A996BA]">
                      <th className="py-3 px-4 font-medium">Keyword</th>
                      <th className="py-3 px-4 font-medium whitespace-nowrap">Search Intent</th>
                      <th className="py-3 px-4 font-medium whitespace-nowrap">Category</th>
                      <th className="py-3 px-4 font-medium text-right whitespace-nowrap">Rel. Score</th>
                      <th className="py-3 px-4 font-medium whitespace-nowrap">Comp. (Est.)</th>
                      <th className="py-3 px-4 font-medium whitespace-nowrap">Target Page</th>
                      <th className="py-3 px-4 font-medium">Content Opportunity</th>
                      <th className="py-3 px-4 font-medium text-right">Copy</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {filtered.map((kw) => (
                      <tr key={kw.id} className="hover:bg-white/[0.025] transition-colors">
                        <td className="py-3 px-4 font-medium text-white min-w-[200px]">
                          <div>{kw.keyword}</div>
                          <div className="text-[11px] text-[#9E8CB0] mt-0.5">
                            Cluster: {kw.cluster}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[#D8C7E8] whitespace-nowrap">
                          {kw.searchIntent}
                        </td>
                        <td className="py-3 px-4 text-[#C6B5D6] whitespace-nowrap">
                          {kw.category.replace(' Keywords', '')}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-[#E9D5FF] tabular-nums">
                          {kw.relevanceScore}
                        </td>
                        <td className="py-3 px-4 text-[#D8C7E8] whitespace-nowrap">
                          {kw.competitionLevel}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#C4B5FD] whitespace-nowrap">
                          {kw.suggestedTargetPage}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#C2B1D2] min-w-[180px]">
                          {kw.contentOpportunity}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => copyKeyword(kw.id, kw.keyword)}
                            aria-label={`Copy keyword "${kw.keyword}"`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-[#E9D5FF] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {copiedId === kw.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-300" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                Copy
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {report.keywordClusters.map((cluster) => (
            <article key={cluster.name} className="glass-panel rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-white">{cluster.name}</h2>
                  <DataSourceText source={report.mode === 'demo' ? 'demo' : 'estimated'} />
                </div>
                <p className="mt-1.5 text-sm text-[#C6B5D6]">{cluster.topicFocus}</p>
                <ul className="mt-4 divide-y divide-white/10">
                  {cluster.keywords.map((kw) => (
                    <li
                      key={kw}
                      className="py-2 flex items-center justify-between gap-3 text-sm text-[#EADBF7]"
                    >
                      <span>{kw}</span>
                      <button
                        type="button"
                        onClick={() => copyKeyword(`${cluster.name}-${kw}`, kw)}
                        aria-label={`Copy keyword "${kw}"`}
                        className="text-xs text-[#C4A5E0] hover:text-white cursor-pointer shrink-0"
                      >
                        {copiedId === `${cluster.name}-${kw}` ? 'Copied' : 'Copy'}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <p className="mt-4 pt-3 border-t border-white/10 text-xs text-[#A996BA]">
                Recommended format: {cluster.recommendedContentFormat}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
