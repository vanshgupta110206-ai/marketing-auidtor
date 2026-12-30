import { AlertCircle, AlertTriangle, ArrowLeft, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import type { AuditProgressStage } from '../shared/types';

interface AuditProgressViewProps {
  targetUrl: string;
  stages: AuditProgressStage[];
  errorMessage: string | null;
  onCancel: () => void;
  onRetry: () => void;
  onOpenSample: () => void;
}

export function AuditProgressView({
  targetUrl,
  stages,
  errorMessage,
  onCancel,
  onRetry,
  onOpenSample,
}: AuditProgressViewProps) {
  const completedCount = stages.filter((s) => s.status === 'done' || s.status === 'warning').length;
  const totalCount = stages.length;

  return (
    <div className="min-h-screen bg-[#100B16] text-white flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-2xl">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 text-sm text-[#C6B5D6] hover:text-white mb-6 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Landing Page
        </button>

        <div className="glass-panel rounded-2xl p-7 sm:p-9">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-white/10 pb-6">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#D8B4FE] mb-1">
                {errorMessage ? 'Audit Interrupted' : 'Live Website Analysis'}
              </p>
              <h1 className="text-2xl font-bold text-white tracking-tight">
                {errorMessage ? 'We Could Not Complete This Audit' : 'Analysing Your Website'}
              </h1>
              <p className="mt-1.5 text-sm text-[#C4B4D4] truncate font-mono">{targetUrl}</p>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <p className="font-mono text-sm font-semibold text-[#F6E8FF] tabular-nums">
                {completedCount} / {totalCount} stages
              </p>
              <p className="text-xs text-[#9E8CB0]">Actual completed steps</p>
            </div>
          </div>

          <ol className="mt-6 space-y-4">
            {stages.map((stage) => {
              return (
                <li key={stage.id} className="flex items-start gap-3.5">
                  <div className="mt-0.5 shrink-0">
                    {stage.status === 'done' && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-300" aria-label="Completed" />
                    )}
                    {stage.status === 'warning' && (
                      <AlertTriangle className="w-5 h-5 text-amber-300" aria-label="Completed with notice" />
                    )}
                    {stage.status === 'active' && (
                      <Loader2 className="w-5 h-5 text-[#D8B4FE] animate-spin" aria-label="In progress" />
                    )}
                    {stage.status === 'error' && (
                      <AlertCircle className="w-5 h-5 text-rose-300" aria-label="Error" />
                    )}
                    {stage.status === 'pending' && (
                      <span
                        className="block w-5 h-5 rounded-full border border-white/20"
                        aria-label="Pending"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium ${
                        stage.status === 'pending' ? 'text-[#8E7CA0]' : 'text-white'
                      }`}
                    >
                      {stage.label}
                    </p>
                    {stage.detail && (
                      <p className="mt-0.5 text-xs text-[#BFAED0] leading-relaxed">{stage.detail}</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>

          {errorMessage && (
            <div
              role="alert"
              className="mt-7 rounded-xl bg-rose-500/10 border border-rose-400/25 p-4 text-sm text-rose-200 space-y-4"
            >
              <p className="leading-relaxed">{errorMessage}</p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onRetry}
                  className="dwd-gradient-btn px-4 py-2 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry Audit
                </button>
                <button
                  type="button"
                  onClick={onOpenSample}
                  className="px-4 py-2 rounded-lg border border-white/20 text-xs font-medium text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Preview Sample Audit (Demo Mode)
                </button>
              </div>
            </div>
          )}

          {!errorMessage && (
            <p className="mt-7 text-xs text-[#9E8CB0] leading-relaxed">
              Each step updates as the backend genuinely completes fetching HTML, checking robots/sitemap,
              querying PageSpeed Insights, and running Gemini AI analysis.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
