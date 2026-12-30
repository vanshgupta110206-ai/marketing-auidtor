import { AlertCircle, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { AuditStatus, DataSourceKind } from '../shared/types';
import { formatDataSourceLabel } from '../shared/scoring';

export function StatusLabel({ status }: { status: AuditStatus }) {
  if (status === 'Passed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        Passed
      </span>
    );
  }
  if (status === 'Needs Improvement') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        Needs Improvement
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-300 whitespace-nowrap">
      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      Critical
    </span>
  );
}

export function DataSourceText({ source }: { source: DataSourceKind }) {
  const colorClass =
    source === 'verified'
      ? 'text-[#E9D5FF]'
      : source === 'estimated'
        ? 'text-[#C4B5FD]'
        : source === 'demo'
          ? 'text-amber-200/90'
          : 'text-[#A090B0]';

  return (
    <span className={`text-xs font-medium whitespace-nowrap ${colorClass}`}>
      {formatDataSourceLabel(source)}
    </span>
  );
}
