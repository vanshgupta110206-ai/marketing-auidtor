import {
  ArrowRight,
  Cpu,
  FileText,
  KeyRound,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AuditReport, DashboardTab } from '../shared/types';
import { formatAuditDate, getScoreInterpretation } from '../shared/scoring';
import { ScoreRing } from './ScoreRing';
import { DataSourceText, StatusLabel } from './StatusText';

interface DashboardOverviewProps {
  report: AuditReport;
  onNavigate: (tab: DashboardTab) => void;
}

export function DashboardOverview({ report, onNavigate }: DashboardOverviewProps) {
  const scoreChartData = [
    { name: 'SEO', score: report.scores.seo, color: getScoreInterpretation(report.scores.seo).color },
    { name: 'Content', score: report.scores.content, color: getScoreInterpretation(report.scores.content).color },
    { name: 'Technical', score: report.scores.technical, color: getScoreInterpretation(report.scores.technical).color },
    { name: 'AI Search', score: report.scores.aiSearch, color: getScoreInterpretation(report.scores.aiSearch).color },
  ];

  const seoPassed = report.seoParameters.filter((p) => p.status === 'Passed').length;
  const seoNeeds = report.seoParameters.filter((p) => p.status === 'Needs Improvement').length;
  const seoCritical = report.seoParameters.filter((p) => p.status === 'Critical').length;

  const techPassed = report.technicalChecklist.filter((t) => t.status === 'Passed').length;

  const quickActions: Array<{
    tab: DashboardTab;
    title: string;
    detail: string;
    icon: typeof Search;
  }> = [
    {
      tab: 'seo',
      title: 'View Full SEO Audit',
      detail: `${seoPassed} passed · ${seoNeeds} to improve · ${seoCritical} critical`,
      icon: Search,
    },
    {
      tab: 'keywords',
      title: 'View Keyword Suggestions',
      detail: `${report.keywords.length} AI ideas across 6 categories`,
      icon: KeyRound,
    },
    {
      tab: 'content',
      title: 'View Content Recommendations',
      detail: `${report.contentAnalysis.tenBlogTopics.length} blog topics & strategy`,
      icon: FileText,
    },
    {
      tab: 'technical',
      title: 'View Technical Checklist',
      detail: `${techPassed}/${report.technicalChecklist.length} baseline checks passed`,
      icon: SlidersHorizontal,
    },
    {
      tab: 'ai-search',
      title: 'View AI Search Optimisation',
      detail: `GEO & AEO score: ${report.aiSearch.readinessScore}/100`,
      icon: Cpu,
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
          Your Website Marketing Performance
        </h1>
        <p className="mt-2 text-sm md:text-[15px] text-[#CEBEDD] max-w-3xl leading-relaxed">
          {report.executiveSummary}
        </p>
      </div>

      {/* 5 Circular Score Indicators */}
      <section aria-label="Marketing audit scores">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <ScoreRing
            score={report.scores.overall}
            label="Overall Digital Marketing Score"
            primary
            subtitle="Weighted composite"
          />
          <ScoreRing
            score={report.scores.seo}
            label="SEO Score"
            subtitle={`${report.seoParameters.length} parameters`}
          />
          <ScoreRing
            score={report.scores.content}
            label="Content Score"
            subtitle="AI evaluation"
          />
          <ScoreRing
            score={report.scores.technical}
            label="Technical SEO Score"
            subtitle={`${report.technicalChecklist.length} checks`}
          />
          <ScoreRing
            score={report.scores.aiSearch}
            label="AI Search Readiness Score"
            subtitle="GEO & AEO"
          />
        </div>
        <p className="mt-3 text-xs text-[#A996BA]">
          Score Bands: 90–100 Excellent · 75–89 Good · 50–74 Needs Improvement · 0–49 Critical
        </p>
      </section>

      {/* A. Website Overview */}
      <section className="glass-panel rounded-2xl p-6" aria-label="Website overview">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/10">
          <h2 className="text-base font-semibold text-white">Website Overview</h2>
          <DataSourceText source={report.mode === 'demo' ? 'demo' : 'verified'} />
        </div>
        <dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
          <div className="min-w-0">
            <dt className="text-xs text-[#A996BA]">Website URL</dt>
            <dd className="mt-1 font-mono text-xs text-white truncate" title={report.normalizedUrl}>
              {report.normalizedUrl}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#A996BA]">Audit Date</dt>
            <dd className="mt-1 text-white tabular-nums">{formatAuditDate(report.auditedAt)}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#A996BA]">Total Pages Analysed</dt>
            <dd className="mt-1 font-mono text-white tabular-nums">{report.pagesAnalysed}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#A996BA]">Analysis Status</dt>
            <dd className="mt-1 text-[#E9D5FF]">{report.analysisStatus}</dd>
          </div>
        </dl>

        {report.signals && (
          <dl className="mt-6 pt-5 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4 text-xs">
            <div>
              <dt className="text-[#9E8CB0]">HTTP Status</dt>
              <dd className="mt-1 font-mono text-white tabular-nums">{report.signals.statusCode}</dd>
            </div>
            <div>
              <dt className="text-[#9E8CB0]">Word Count</dt>
              <dd className="mt-1 font-mono text-white tabular-nums">{report.signals.wordCount}</dd>
            </div>
            <div>
              <dt className="text-[#9E8CB0]">HTML Response</dt>
              <dd className="mt-1 font-mono text-white tabular-nums">{report.signals.responseTimeMs} ms</dd>
            </div>
            <div>
              <dt className="text-[#9E8CB0]">Internal Links</dt>
              <dd className="mt-1 font-mono text-white tabular-nums">{report.signals.internalLinksCount}</dd>
            </div>
            <div>
              <dt className="text-[#9E8CB0]">Missing Alt</dt>
              <dd className="mt-1 font-mono text-white tabular-nums">
                {report.signals.imagesMissingAlt}/{report.signals.totalImages}
              </dd>
            </div>
            <div>
              <dt className="text-[#9E8CB0]">PageSpeed Mobile</dt>
              <dd className="mt-1 font-mono text-white tabular-nums">
                {report.signals.performanceScore !== null
                  ? `${report.signals.performanceScore}/100`
                  : 'Unavailable'}
              </dd>
            </div>
          </dl>
        )}
      </section>

      {/* B. Performance Overview Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6" aria-label="Performance charts">
        <div className="lg:col-span-7 glass-panel rounded-2xl p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-white">Category Score Comparison</h2>
            <p className="text-xs text-[#A996BA] mt-0.5">
              SEO, Content, Technical SEO, and AI Search Readiness (out of 100)
            </p>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scoreChartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(246,232,255,0.08)" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#D8C7E8', fontSize: 12 }}
                  axisLine={{ stroke: 'rgba(246,232,255,0.12)' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: '#A996BA', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(246,232,255,0.05)' }}
                  contentStyle={{
                    backgroundColor: '#1A1321',
                    borderColor: 'rgba(246,232,255,0.2)',
                    borderRadius: '10px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={56}>
                  {scoreChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 glass-panel rounded-2xl p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-white">Balance Radar</h2>
            <p className="text-xs text-[#A996BA] mt-0.5">
              Relative strength across the four core pillars
            </p>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={scoreChartData} cx="50%" cy="50%" outerRadius="74%">
                <PolarGrid stroke="rgba(246,232,255,0.12)" />
                <PolarAngleAxis dataKey="name" tick={{ fill: '#E9D5FF', fontSize: 12 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Radar
                  name="Score"
                  dataKey="score"
                  stroke="#C084FC"
                  fill="#9333EA"
                  fillOpacity={0.32}
                  strokeWidth={2}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1A1321',
                    borderColor: 'rgba(246,232,255,0.2)',
                    borderRadius: '10px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* C. Priority Issues & D. Improvement Opportunities */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">Top 5 Priority Issues</h2>
            <button
              type="button"
              onClick={() => onNavigate('recommendations')}
              className="text-xs font-medium text-[#D8B4FE] hover:text-white transition-colors cursor-pointer"
            >
              Full Action Plan
            </button>
          </div>
          <ul className="divide-y divide-white/10">
            {report.priorityIssues.slice(0, 5).map((issue, idx) => (
              <li key={`${issue.title}-${idx}`} className="py-3.5 first:pt-1 last:pb-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white">{issue.title}</p>
                    <p className="mt-1 text-xs text-[#C2B1D2] leading-relaxed">{issue.summary}</p>
                  </div>
                  <StatusLabel status={issue.severity} />
                </div>
                <p className="mt-1 text-[11px] text-[#9E8CB0]">{issue.category}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="glass-panel rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">Improvement Opportunities</h2>
            <span className="text-xs text-[#A996BA]">Highest impact</span>
          </div>
          <ul className="divide-y divide-white/10">
            {report.improvementOpportunities.map((opp, idx) => (
              <li key={`${opp.title}-${idx}`} className="py-3.5 first:pt-1 last:pb-1">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-sm font-medium text-white">{opp.title}</h3>
                  <span
                    className={`text-xs font-medium whitespace-nowrap ${
                      opp.impact === 'High' ? 'text-[#E9D5FF]' : 'text-[#B8A6C9]'
                    }`}
                  >
                    {opp.impact} Impact
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#C2B1D2] leading-relaxed">{opp.summary}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* E. Quick Actions */}
      <section aria-label="Quick actions">
        <h2 className="text-base font-semibold text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.tab}
                type="button"
                onClick={() => onNavigate(action.tab)}
                className="text-left glass-panel rounded-xl p-4 hover:bg-[#22192B] hover:border-[#F6E8FF]/25 transition-colors flex flex-col justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <Icon className="w-4 h-4 text-[#D8B4FE]" aria-hidden="true" />
                  <ArrowRight className="w-3.5 h-3.5 text-[#9E8CB0]" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white leading-snug">{action.title}</p>
                  <p className="mt-1 text-xs text-[#B5A4C5]">{action.detail}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Data Source Limitations Footer Box */}
      <section className="rounded-xl border border-white/10 bg-[#140E1B] p-5">
        <h3 className="text-xs font-semibold text-[#E9D5FF] mb-2">Data Coverage &amp; Limitations</h3>
        <ul className="space-y-1.5 text-xs text-[#B7A6C8]">
          {report.limitations.map((lim, i) => (
            <li key={i}>• {lim}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
