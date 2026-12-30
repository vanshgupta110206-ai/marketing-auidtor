import type { AuditReport } from '../shared/types';

const HISTORY_KEY = 'dwd_auditor_history_v1';
const CHECKLIST_KEY = 'dwd_auditor_checklists_v1';
const MAX_HISTORY_ITEMS = 15;

export function loadAuditHistory(): AuditReport[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AuditReport[]) : [];
  } catch {
    return [];
  }
}

export function saveAuditToHistory(report: AuditReport): AuditReport[] {
  const existing = loadAuditHistory();
  // Avoid duplicating the static demo ID if already saved
  const filtered = existing.filter((item) => item.id !== report.id);
  const updated = [report, ...filtered].slice(0, MAX_HISTORY_ITEMS);
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // Handle storage quota gracefully
  }
  return updated;
}

export function deleteAuditFromHistory(auditId: string): AuditReport[] {
  const updated = loadAuditHistory().filter((item) => item.id !== auditId);
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

export function clearAuditHistory(): void {
  try {
    window.localStorage.removeItem(HISTORY_KEY);
  } catch {
    // ignore
  }
}

export function loadChecklistState(auditId: string): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(CHECKLIST_KEY);
    if (!raw) return {};
    const map = JSON.parse(raw) as Record<string, Record<string, boolean>>;
    return map[auditId] || {};
  } catch {
    return {};
  }
}

export function saveChecklistState(auditId: string, state: Record<string, boolean>): void {
  try {
    const raw = window.localStorage.getItem(CHECKLIST_KEY);
    const map: Record<string, Record<string, boolean>> = raw ? JSON.parse(raw) : {};
    map[auditId] = state;
    window.localStorage.setItem(CHECKLIST_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}
