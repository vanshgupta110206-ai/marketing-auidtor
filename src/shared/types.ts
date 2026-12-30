export type DataSourceKind = 'verified' | 'estimated' | 'unavailable' | 'demo';

export type AuditStatus = 'Passed' | 'Needs Improvement' | 'Critical';

export type ImportanceLevel = 'High' | 'Medium' | 'Low';

export type KeywordCategory =
  | 'Primary Keywords'
  | 'Secondary Keywords'
  | 'Long-Tail Keywords'
  | 'Local SEO Keywords'
  | 'Question-Based Keywords'
  | 'Transactional Keywords';

export type PriorityLevel = 'High Priority' | 'Medium Priority' | 'Low Priority';

export type ImplementationDifficulty = 'Easy' | 'Moderate' | 'Complex';

export interface ScoreBand {
  score: number;
  label: 'Excellent' | 'Good' | 'Needs Improvement' | 'Critical';
  color: string;
  bgTint: string;
}

export interface AuditScores {
  overall: number;
  seo: number;
  content: number;
  technical: number;
  aiSearch: number;
}

export interface SeoParameter {
  id: string;
  name: string;
  status: AuditStatus;
  importance: ImportanceLevel;
  explanation: string;
  recommendedSolution: string;
  observedValue?: string;
  dataSource: DataSourceKind;
}

export interface ContentMetricEvaluation {
  dimension: string;
  rating: AuditStatus;
  score: number;
  summary: string;
  dataSource: DataSourceKind;
}

export interface ContentAnalysis {
  evaluations: ContentMetricEvaluation[];
  fiveImprovements: string[];
  tenBlogTopics: Array<{
    title: string;
    targetIntent: string;
    angle: string;
  }>;
  fiveWebsiteContentIdeas: string[];
  landingPageImprovements: string[];
  recommendedStrategy: string;
}

export interface KeywordSuggestion {
  id: string;
  keyword: string;
  searchIntent: 'Informational' | 'Commercial' | 'Transactional' | 'Navigational';
  category: KeywordCategory;
  relevanceScore: number;
  competitionLevel: 'Low' | 'Medium' | 'High';
  suggestedTargetPage: string;
  contentOpportunity: string;
  cluster: string;
  dataSource: DataSourceKind;
}

export interface KeywordCluster {
  name: string;
  topicFocus: string;
  keywords: string[];
  recommendedContentFormat: string;
}

export interface TechnicalChecklistItem {
  id: string;
  title: string;
  status: AuditStatus;
  priority: ImportanceLevel;
  explanation: string;
  suggestedFix: string;
  observedValue?: string;
  dataSource: DataSourceKind;
  completed?: boolean;
}

export interface AiSearchDimension {
  id: string;
  name: string;
  status: AuditStatus;
  summary: string;
  dataSource: DataSourceKind;
}

export interface AiSearchAnalysis {
  readinessScore: number;
  dimensions: AiSearchDimension[];
  geoRecommendations: string[];
  aeoRecommendations: string[];
  faqSuggestions: Array<{
    question: string;
    suggestedAnswerOutline: string;
  }>;
  entityRecommendations: string[];
  suggestedSchemaJsonLd: string;
  contentRestructuring: string[];
  dataSourceNotice: string;
}

export interface RecommendationItem {
  id: string;
  priority: PriorityLevel;
  identifiedIssue: string;
  whyItMatters: string;
  recommendedAction: string;
  expectedBenefit: string;
  implementationDifficulty: ImplementationDifficulty;
  category: string;
}

export interface ExtractedPageSignals {
  url: string;
  finalUrl: string;
  statusCode: number;
  responseTimeMs: number;
  isHttps: boolean;
  title: string;
  metaDescription: string;
  h1: string[];
  h2: string[];
  h3: string[];
  canonicalUrl: string | null;
  robotsMeta: string | null;
  viewportMeta: string | null;
  langAttr: string | null;
  wordCount: number;
  textSample: string;
  totalImages: number;
  imagesMissingAlt: number;
  internalLinksCount: number;
  externalLinksCount: number;
  hasOpenGraph: boolean;
  hasTwitterCard: boolean;
  schemaTypes: string[];
  hasFaqStructure: boolean;
  robotsTxtAvailable: boolean | null;
  sitemapXmlAvailable: boolean | null;
  sitemapUrl: string | null;
  hasRedirect: boolean;
  sampleBrokenLinksChecked: number;
  sampleBrokenLinksFound: number;
  pagespeedStatus: 'available' | 'unavailable';
  performanceScore: number | null;
  accessibilityScore: number | null;
  bestPracticesScore: number | null;
  seoLighthouseScore: number | null;
  lcpMs: number | null;
  clsValue: number | null;
  inpOrTbtMs: number | null;
  pagespeedNote: string;
}

export interface AuditReport {
  id: string;
  url: string;
  normalizedUrl: string;
  domain: string;
  auditedAt: string;
  mode: 'live' | 'demo';
  pagesAnalysed: number;
  analysisStatus: string;
  executiveSummary: string;
  scores: AuditScores;
  signals: ExtractedPageSignals | null;
  seoParameters: SeoParameter[];
  contentAnalysis: ContentAnalysis;
  keywords: KeywordSuggestion[];
  keywordClusters: KeywordCluster[];
  technicalChecklist: TechnicalChecklistItem[];
  aiSearch: AiSearchAnalysis;
  recommendations: RecommendationItem[];
  priorityIssues: Array<{
    title: string;
    category: string;
    severity: 'Critical' | 'Needs Improvement';
    summary: string;
  }>;
  improvementOpportunities: Array<{
    title: string;
    impact: 'High' | 'Medium';
    summary: string;
  }>;
  dataSources: {
    htmlCrawl: DataSourceKind;
    robotsSitemap: DataSourceKind;
    performanceMetrics: DataSourceKind;
    searchConsole: DataSourceKind;
    aiAnalysis: DataSourceKind;
    keywordMetrics: DataSourceKind;
  };
  limitations: string[];
}

export interface AuditProgressStage {
  id: string;
  label: string;
  status: 'pending' | 'active' | 'done' | 'warning' | 'error';
  detail?: string;
}

export type AuditSseEvent =
  | { type: 'stage'; stageId: string; status: AuditProgressStage['status']; detail?: string }
  | { type: 'complete'; report: AuditReport }
  | { type: 'error'; message: string; code?: string };

export type DashboardTab =
  | 'overview'
  | 'seo'
  | 'content'
  | 'keywords'
  | 'technical'
  | 'ai-search'
  | 'recommendations'
  | 'history';
