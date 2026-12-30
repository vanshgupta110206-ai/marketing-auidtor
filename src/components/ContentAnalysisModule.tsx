import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AuditReport } from '../shared/types';
import { getScoreInterpretation } from '../shared/scoring';
import { DataSourceText, StatusLabel } from './StatusText';

interface ContentAnalysisModuleProps {
  report: AuditReport;
}

export function ContentAnalysisModule({ report }: ContentAnalysisModuleProps) {
  const { contentAnalysis } = report;
  const scoreBand = getScoreInterpretation(report.scores.content);

  const chartData = contentAnalysis.evaluations.map((ev) => ({
    name: ev.dimension.replace('Call-to-action effectiveness', 'CTA Effectiveness').replace('Content freshness signals', 'Freshness'),
    score: ev.score,
    color: getScoreInterpretation(ev.score).color,
  }));

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Content Analysis</h1>
          <p className="mt-1 text-sm text-[#C6B5D6]">
            AI evaluation of copy clarity, search intent alignment, structure, topic coverage, and gaps.
          </p>
        </div>
        <div className="glass-panel rounded-xl px-5 py-3 flex items-baseline gap-3 shrink-0">
          <span className="text-xs text-[#B5A4C5]">Content Score</span>
          <span className="font-mono text-2xl font-bold text-white tabular-nums">
            {report.scores.content}
          </span>
          <span className="text-xs font-medium" style={{ color: scoreBand.color }}>
            {scoreBand.label}
          </span>
        </div>
      </div>

      {/* Evaluation Chart */}
      <section className="glass-panel rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-white">Content Quality Dimensions</h2>
            <p className="text-xs text-[#A996BA]">Estimated relative strength based on audited page content</p>
          </div>
          <DataSourceText source={report.mode === 'demo' ? 'demo' : 'estimated'} />
        </div>
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(246,232,255,0.08)" horizontal={false} />
              <XAxis
                type="number"
                domain={[0, 100]}
                tick={{ fill: '#A996BA', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={126}
                tick={{ fill: '#E9D5FF', fontSize: 11 }}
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
              <Bar dataKey="score" radius={[0, 6, 6, 0]} barSize={18}>
                {chartData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Dimension breakdown list */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {contentAnalysis.evaluations.map((ev) => (
          <article key={ev.dimension} className="glass-panel rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-white">{ev.dimension}</h3>
                <span className="font-mono text-sm font-semibold text-[#E9D5FF] tabular-nums">
                  {ev.score}
                </span>
              </div>
              <p className="mt-2 text-xs text-[#C8B8D8] leading-relaxed">{ev.summary}</p>
            </div>
            <div className="mt-3 pt-3 border-t border-white/10">
              <StatusLabel status={ev.rating} />
            </div>
          </article>
        ))}
      </section>

      {/* Strategy & 5 Improvements */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 glass-panel rounded-2xl p-6">
          <h2 className="text-base font-semibold text-white mb-4">
            5 Content Improvement Recommendations
          </h2>
          <ol className="space-y-3.5 text-sm text-[#DDD0EA]">
            {contentAnalysis.fiveImprovements.map((item, idx) => (
              <li key={idx} className="flex gap-3">
                <span className="font-mono text-xs font-semibold text-[#D8B4FE] pt-0.5 tabular-nums shrink-0">
                  0{idx + 1}.
                </span>
                <span className="leading-relaxed">{item}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="lg:col-span-5 rounded-2xl p-6 bg-gradient-to-br from-[#4B084A]/55 to-[#1A1321] border border-[#F6E8FF]/18">
          <h2 className="text-base font-semibold text-white mb-3">Recommended Content Strategy</h2>
          <p className="text-sm text-[#EADBF7] leading-relaxed">
            {contentAnalysis.recommendedStrategy}
          </p>
          <div className="mt-6 pt-5 border-t border-white/15">
            <h3 className="text-xs font-semibold text-[#E9D5FF] mb-2.5">
              Landing Page Improvements
            </h3>
            <ul className="space-y-2 text-xs text-[#D9C7EA]">
              {contentAnalysis.landingPageImprovements.map((idea, i) => (
                <li key={i}>• {idea}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 10 Blog Topic Suggestions */}
      <section className="glass-panel rounded-2xl p-6">
        <h2 className="text-base font-semibold text-white mb-4">10 Blog Topic Suggestions</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-[#A996BA]">
                <th className="py-2.5 pr-4 font-medium w-10">#</th>
                <th className="py-2.5 pr-4 font-medium">Suggested Topic Title</th>
                <th className="py-2.5 pr-4 font-medium whitespace-nowrap">Target Intent</th>
                <th className="py-2.5 font-medium">Recommended Angle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {contentAnalysis.tenBlogTopics.map((topic, idx) => (
                <tr key={idx} className="hover:bg-white/[0.02]">
                  <td className="py-3 pr-4 font-mono text-xs text-[#C4A5E0] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </td>
                  <td className="py-3 pr-4 font-medium text-white">{topic.title}</td>
                  <td className="py-3 pr-4 text-xs text-[#D8C7E8] whitespace-nowrap">
                    {topic.targetIntent}
                  </td>
                  <td className="py-3 text-xs text-[#C2B1D2] leading-relaxed">{topic.angle}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5 Website Content Ideas */}
      <section className="glass-panel rounded-2xl p-6">
        <h2 className="text-base font-semibold text-white mb-4">
          5 Website Content Improvement Ideas
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {contentAnalysis.fiveWebsiteContentIdeas.map((idea, idx) => (
            <div key={idx} className="rounded-xl bg-[#100B16] border border-white/10 p-4">
              <span className="font-mono text-xs text-[#D8B4FE] tabular-nums">Idea 0{idx + 1}</span>
              <p className="mt-1.5 text-sm text-[#DDD0EA] leading-relaxed">{idea}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
