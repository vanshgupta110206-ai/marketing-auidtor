import type {
  AuditScores,
  AuditStatus,
  KeywordCategory,
  KeywordSuggestion,
  ScoreBand,
  SeoParameter,
  TechnicalChecklistItem,
} from './types';

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function getScoreInterpretation(score: number): ScoreBand {
  const safeScore = clampScore(score);
  if (safeScore >= 90) {
    return {
      score: safeScore,
      label: 'Excellent',
      color: '#34D399',
      bgTint: 'rgba(52, 211, 153, 0.14)',
    };
  }
  if (safeScore >= 75) {
    return {
      score: safeScore,
      label: 'Good',
      color: '#C084FC',
      bgTint: 'rgba(192, 132, 252, 0.16)',
    };
  }
  if (safeScore >= 50) {
    return {
      score: safeScore,
      label: 'Needs Improvement',
      color: '#FBBF24',
      bgTint: 'rgba(251, 191, 36, 0.14)',
    };
  }
  return {
    score: safeScore,
    label: 'Critical',
    color: '#F87171',
    bgTint: 'rgba(248, 113, 113, 0.14)',
  };
}

export function calculateOverallScore(scores: Omit<AuditScores, 'overall'>): number {
  const seo = clampScore(scores.seo);
  const content = clampScore(scores.content);
  const technical = clampScore(scores.technical);
  const aiSearch = clampScore(scores.aiSearch);
  return clampScore(seo * 0.3 + content * 0.25 + technical * 0.25 + aiSearch * 0.2);
}

export function calculateChecklistProgress(
  items: TechnicalChecklistItem[],
  completedIds: Record<string, boolean>,
): { completed: number; total: number; percentage: number } {
  const total = items.length;
  if (total === 0) return { completed: 0, total: 0, percentage: 0 };
  const completed = items.filter((item) => Boolean(completedIds[item.id])).length;
  return {
    completed,
    total,
    percentage: Math.round((completed / total) * 100),
  };
}

export function filterSeoParameters(
  params: SeoParameter[],
  query: string,
  statusFilter: 'All' | AuditStatus,
): SeoParameter[] {
  const normalizedQuery = query.trim().toLowerCase();
  return params.filter((item) => {
    const matchesStatus = statusFilter === 'All' || item.status === statusFilter;
    if (!matchesStatus) return false;
    if (!normalizedQuery) return true;
    return (
      item.name.toLowerCase().includes(normalizedQuery) ||
      item.explanation.toLowerCase().includes(normalizedQuery) ||
      item.recommendedSolution.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function filterKeywords(
  keywords: KeywordSuggestion[],
  query: string,
  categoryFilter: 'All' | KeywordCategory,
): KeywordSuggestion[] {
  const normalizedQuery = query.trim().toLowerCase();
  return keywords.filter((kw) => {
    const matchesCategory = categoryFilter === 'All' || kw.category === categoryFilter;
    if (!matchesCategory) return false;
    if (!normalizedQuery) return true;
    return (
      kw.keyword.toLowerCase().includes(normalizedQuery) ||
      kw.cluster.toLowerCase().includes(normalizedQuery) ||
      kw.contentOpportunity.toLowerCase().includes(normalizedQuery) ||
      kw.suggestedTargetPage.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  // Neutralize spreadsheet formula injection characters
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildKeywordsCsv(keywords: KeywordSuggestion[]): string {
  const headers = [
    'Keyword',
    'Category',
    'Search Intent',
    'Cluster',
    'Relevance Score (AI Est.)',
    'Competition Level (AI Est.)',
    'Suggested Target Page',
    'Content Opportunity',
    'Data Source',
  ];
  const rows = keywords.map((kw) =>
    [
      kw.keyword,
      kw.category,
      kw.searchIntent,
      kw.cluster,
      kw.relevanceScore,
      kw.competitionLevel,
      kw.suggestedTargetPage,
      kw.contentOpportunity,
      kw.dataSource === 'demo' ? 'Demo Mode Sample' : 'AI-Generated Idea',
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

export function buildChecklistCsv(
  items: TechnicalChecklistItem[],
  completedIds: Record<string, boolean>,
): string {
  const headers = [
    'Task',
    'Completed',
    'Status',
    'Priority',
    'Observed Value',
    'Explanation',
    'Suggested Fix',
    'Data Source',
  ];
  const rows = items.map((item) =>
    [
      item.title,
      completedIds[item.id] ? 'Yes' : 'No',
      item.status,
      item.priority,
      item.observedValue || 'Not directly measured',
      item.explanation,
      item.suggestedFix,
      item.dataSource,
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

export function formatAuditDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDataSourceLabel(source: 'verified' | 'estimated' | 'unavailable' | 'demo'): string {
  switch (source) {
    case 'verified':
      return 'Verified';
    case 'estimated':
      return 'AI Estimated';
    case 'unavailable':
      return 'Unavailable';
    case 'demo':
      return 'Demo Sample';
  }
}
