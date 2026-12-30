import { useState } from 'react';
import type { AuditReport, PriorityLevel } from '../shared/types';

interface RecommendationsModuleProps {
  report: AuditReport;
}

const PRIORITY_GROUPS: PriorityLevel[] = ['High Priority', 'Medium Priority', 'Low Priority'];

export function RecommendationsModule({ report }: RecommendationsModuleProps) {
  const [filter, setFilter] = useState<'All' | PriorityLevel>('All');

  const groupsToShow = filter === 'All' ? PRIORITY_GROUPS : [filter];

  const priorityColor = (level: PriorityLevel) => {
    if (level === 'High Priority') return 'text-rose-300';
    if (level === 'Medium Priority') return 'text-amber-300';
    return 'text-[#D8B4FE]';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            AI Recommendation Engine &amp; Action Plan
          </h1>
          <p className="mt-1 text-sm text-[#C6B5D6]">
            Website-specific action plan prioritised by business impact and implementation difficulty.
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#1A1321] border border-white/10 w-fit">
        {(['All', ...PRIORITY_GROUPS] as const).map((tab) => {
          const count =
            tab === 'All'
              ? report.recommendations.length
              : report.recommendations.filter((r) => r.priority === tab).length;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                filter === tab ? 'bg-[#4B084A] text-white' : 'text-[#C2B1D2] hover:text-white'
              }`}
            >
              {tab} ({count})
            </button>
          );
        })}
      </div>

      <div className="space-y-8">
        {groupsToShow.map((group) => {
          const items = report.recommendations.filter((r) => r.priority === group);
          if (items.length === 0) return null;

          return (
            <section key={group} className="space-y-3">
              <h2 className={`text-base font-semibold ${priorityColor(group)}`}>{group}</h2>
              <div className="grid grid-cols-1 gap-4">
                {items.map((rec) => (
                  <article key={rec.id} className="glass-panel rounded-2xl p-6">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 pb-4 border-b border-white/10">
                      <div>
                        <h3 className="text-base font-semibold text-white">{rec.identifiedIssue}</h3>
                        <p className="mt-1 text-xs text-[#A996BA]">
                          {rec.category} · Difficulty: {rec.implementationDifficulty}
                        </p>
                      </div>
                      <span className={`text-xs font-medium whitespace-nowrap ${priorityColor(rec.priority)}`}>
                        {rec.priority}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
                      <div>
                        <p className="text-xs font-medium text-[#A996BA] mb-1">Why It Matters</p>
                        <p className="text-[#D4C4E4] leading-relaxed">{rec.whyItMatters}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-[#D8B4FE] mb-1">Recommended Action</p>
                        <p className="text-white/95 leading-relaxed">{rec.recommendedAction}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-emerald-300 mb-1">Expected Benefit</p>
                        <p className="text-[#D4C4E4] leading-relaxed">{rec.expectedBenefit}</p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
