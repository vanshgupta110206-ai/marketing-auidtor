import { useState } from 'react';
import { Check, Download } from 'lucide-react';
import type { AuditReport, ImportanceLevel } from '../shared/types';
import { calculateChecklistProgress } from '../shared/scoring';
import { downloadChecklistCsv } from '../utils/exportReport';
import { DataSourceText, StatusLabel } from './StatusText';

interface TechnicalChecklistModuleProps {
  report: AuditReport;
  completedIds: Record<string, boolean>;
  onToggleItem: (itemId: string) => void;
}

export function TechnicalChecklistModule({
  report,
  completedIds,
  onToggleItem,
}: TechnicalChecklistModuleProps) {
  const [priorityFilter, setPriorityFilter] = useState<'All' | ImportanceLevel>('All');

  const progress = calculateChecklistProgress(report.technicalChecklist, completedIds);
  const filtered = report.technicalChecklist.filter(
    (item) => priorityFilter === 'All' || item.priority === priorityFilter,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Technical SEO Checklist</h1>
          <p className="mt-1 text-sm text-[#C6B5D6]">
            Interactive 14-point checklist. Mark tasks completed to track execution progress in this browser.
          </p>
        </div>

        <button
          type="button"
          onClick={() => downloadChecklistCsv(report, completedIds)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#F6E8FF]/20 bg-[#1A1321] hover:bg-[#22192B] text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#D8B4FE]" aria-hidden="true" />
          Export Checklist CSV
        </button>
      </div>

      {/* Progress Card */}
      <section className="glass-panel rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-base font-semibold text-white">Task Completion Progress</h2>
            <p className="text-xs text-[#B5A4C5] mt-0.5 tabular-nums">
              {progress.completed} of {progress.total} technical SEO tasks completed
            </p>
          </div>
          <span
            data-testid="checklist-progress-pct"
            className="font-mono text-2xl font-bold text-[#E9D5FF] tabular-nums"
          >
            {progress.percentage}%
          </span>
        </div>
        <div
          className="w-full h-3 rounded-full bg-[#100B16] border border-white/10 overflow-hidden"
          role="progressbar"
          aria-valuenow={progress.percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Technical SEO checklist completion percentage"
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${progress.percentage}%`,
              background: 'linear-gradient(90deg, #6E156D 0%, #C084FC 100%)',
            }}
          />
        </div>
      </section>

      {/* Priority filter */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#1A1321] border border-white/10 w-fit">
        {(['All', 'High', 'Medium', 'Low'] as const).map((level) => (
          <button
            key={level}
            type="button"
            onClick={() => setPriorityFilter(level)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              priorityFilter === level
                ? 'bg-[#4B084A] text-white'
                : 'text-[#C2B1D2] hover:text-white'
            }`}
          >
            {level === 'All' ? `All (${report.technicalChecklist.length})` : `${level} Priority`}
          </button>
        ))}
      </div>

      {/* Checklist items */}
      <div className="glass-panel rounded-2xl divide-y divide-white/10">
        {filtered.map((item) => {
          const isDone = Boolean(completedIds[item.id]);
          return (
            <article
              key={item.id}
              className={`p-5 transition-colors ${isDone ? 'bg-emerald-500/[0.04]' : ''}`}
            >
              <div className="flex items-start gap-4">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isDone}
                  aria-label={`Mark "${item.title}" as completed`}
                  onClick={() => onToggleItem(item.id)}
                  className={`mt-0.5 w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    isDone
                      ? 'bg-emerald-500/90 border-emerald-400 text-[#0B1612]'
                      : 'border-white/25 bg-[#100B16] hover:border-[#D8B4FE]'
                  }`}
                >
                  {isDone && <Check className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div>
                      <h3
                        className={`text-base font-semibold ${
                          isDone ? 'text-[#C4B4D4] line-through' : 'text-white'
                        }`}
                      >
                        {item.title}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A996BA]">
                        <span>Priority: {item.priority}</span>
                        <span aria-hidden="true">·</span>
                        <DataSourceText source={item.dataSource} />
                        {item.observedValue && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[#D8C7E8] break-all">
                              {item.observedValue}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <StatusLabel status={item.status} />
                  </div>

                  <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                    <div>
                      <p className="text-xs font-medium text-[#9E8CB0] mb-1">Assessment</p>
                      <p className="text-[#D1C1E0] leading-relaxed">{item.explanation}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-[#D8B4FE] mb-1">Suggested Fix</p>
                      <p className="text-white/95 leading-relaxed">{item.suggestedFix}</p>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
