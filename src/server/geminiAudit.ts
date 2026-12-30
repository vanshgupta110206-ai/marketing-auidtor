import { GoogleGenAI } from '@google/genai';
import crypto from 'node:crypto';
import type {
  AiSearchAnalysis,
  AuditReport,
  ContentAnalysis,
  DataSourceKind,
  ExtractedPageSignals,
  KeywordCluster,
  KeywordSuggestion,
  RecommendationItem,
  SeoParameter,
  TechnicalChecklistItem,
} from '../shared/types';
import { calculateOverallScore, clampScore } from '../shared/scoring';
import { extractDomainLabel } from '../shared/urlValidation';

const MODEL_NAME = 'gemini-helium';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'Server AI configuration is missing GEMINI_API_KEY. Please configure it in Settings > Secrets, or preview the Sample Audit.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function buildDeterministicSeoChecks(signals: ExtractedPageSignals): SeoParameter[] {
  const titleLen = signals.title.length;
  const metaLen = signals.metaDescription.length;
  const h1Count = signals.h1.length;

  const titleStatus =
    titleLen === 0 ? 'Critical' : titleLen >= 30 && titleLen <= 65 ? 'Passed' : 'Needs Improvement';
  const metaStatus =
    metaLen === 0 ? 'Critical' : metaLen >= 110 && metaLen <= 165 ? 'Passed' : 'Needs Improvement';
  const h1Status =
    h1Count === 0 ? 'Critical' : h1Count === 1 ? 'Passed' : 'Needs Improvement';
  const imgStatus =
    signals.totalImages === 0
      ? 'Passed'
      : signals.imagesMissingAlt === 0
        ? 'Passed'
        : signals.imagesMissingAlt / signals.totalImages > 0.4
          ? 'Critical'
          : 'Needs Improvement';
  const canonicalStatus = signals.canonicalUrl ? 'Passed' : 'Needs Improvement';
  const noindexFound = Boolean(signals.robotsMeta && signals.robotsMeta.toLowerCase().includes('noindex'));
  const indexabilityStatus = noindexFound ? 'Critical' : 'Passed';
  const schemaStatus = signals.schemaTypes.length > 0 ? 'Passed' : 'Needs Improvement';
  const internalLinksStatus =
    signals.internalLinksCount >= 5 ? 'Passed' : signals.internalLinksCount >= 1 ? 'Needs Improvement' : 'Critical';
  const externalLinksStatus = signals.externalLinksCount >= 1 ? 'Passed' : 'Needs Improvement';

  const parsedUrl = new URL(signals.finalUrl);
  const urlClean = !parsedUrl.search && parsedUrl.pathname.length < 90 && !parsedUrl.pathname.includes('_');

  return [
    {
      id: 'title-tag',
      name: 'Title tag optimisation',
      status: titleStatus,
      importance: 'High',
      observedValue: titleLen ? `"${signals.title}" (${titleLen} chars)` : 'Missing <title> tag',
      explanation:
        titleLen === 0
          ? 'No HTML title tag was found on the homepage.'
          : titleStatus === 'Passed'
            ? 'The title tag length falls inside the ideal 30–65 character search snippet range.'
            : `The title tag is ${titleLen} characters. Titles outside 30–65 characters risk truncation or weak context.`,
      recommendedSolution:
        titleLen === 0
          ? 'Add a clear, keyword-focused <title> tag between 45 and 60 characters.'
          : 'Refine the title tag to place the primary topic early and stay between 45 and 60 characters.',
      dataSource: 'verified',
    },
    {
      id: 'meta-description',
      name: 'Meta description quality',
      status: metaStatus,
      importance: 'High',
      observedValue: metaLen ? `${metaLen} characters detected` : 'Missing meta description',
      explanation:
        metaLen === 0
          ? 'No meta description tag was found, leaving search engines to auto-generate snippets.'
          : metaStatus === 'Passed'
            ? 'Meta description is present and well sized for search result snippets.'
            : `Meta description is ${metaLen} characters (recommended: 120–160 characters).`,
      recommendedSolution:
        'Write a compelling 135–155 character summary highlighting the value proposition and clear next step.',
      dataSource: 'verified',
    },
    {
      id: 'heading-structure',
      name: 'Heading structure',
      status: h1Status,
      importance: 'High',
      observedValue: `${h1Count} H1 · ${signals.h2.length} H2 · ${signals.h3.length} H3`,
      explanation:
        h1Count === 1
          ? 'A single clear H1 heading establishes the page hierarchy.'
          : h1Count === 0
            ? 'No H1 heading was detected in the rendered HTML.'
            : `Multiple H1 headings (${h1Count}) were detected, which can dilute primary page focus.`,
      recommendedSolution:
        'Use exactly one descriptive H1 for the main topic, supported by logical H2 and H3 subsections.',
      dataSource: 'verified',
    },
    {
      id: 'url-structure',
      name: 'URL structure',
      status: urlClean ? 'Passed' : 'Needs Improvement',
      importance: 'Medium',
      observedValue: signals.finalUrl,
      explanation: urlClean
        ? 'The audited URL is clean, concise, and free from unnecessary query parameters.'
        : 'The URL includes query parameters, underscores, or excessive path length.',
      recommendedSolution: 'Prefer short, lowercase, hyphen-separated URLs without session or tracking parameters.',
      dataSource: 'verified',
    },
    {
      id: 'image-optimisation',
      name: 'Image optimisation',
      status: imgStatus,
      importance: 'Medium',
      observedValue:
        signals.totalImages === 0
          ? '0 <img> tags found in raw HTML'
          : `${signals.totalImages - signals.imagesMissingAlt}/${signals.totalImages} images have alt text`,
      explanation:
        signals.imagesMissingAlt === 0
          ? 'All images detected in the HTML include alt attributes.'
          : `${signals.imagesMissingAlt} of ${signals.totalImages} images are missing descriptive alt text.`,
      recommendedSolution:
        'Add concise, descriptive alt attributes to meaningful images and serve modern compressed formats (WebP/AVIF).',
      dataSource: 'verified',
    },
    {
      id: 'internal-linking',
      name: 'Internal linking',
      status: internalLinksStatus,
      importance: 'High',
      observedValue: `${signals.internalLinksCount} internal links detected`,
      explanation:
        signals.internalLinksCount >= 5
          ? 'Healthy number of internal links connecting key pages.'
          : 'Few internal links were found in the initial HTML document.',
      recommendedSolution:
        'Link contextually from the homepage and service sections to core landing pages and pillar guides.',
      dataSource: 'verified',
    },
    {
      id: 'external-linking',
      name: 'External linking',
      status: externalLinksStatus,
      importance: 'Low',
      observedValue: `${signals.externalLinksCount} external links detected`,
      explanation:
        signals.externalLinksCount > 0
          ? 'Outbound links are present for references, social profiles, or partner resources.'
          : 'No outbound links were detected on the audited page.',
      recommendedSolution:
        'Reference authoritative external sources or verified profiles where helpful for trust and user context.',
      dataSource: 'verified',
    },
    {
      id: 'canonical-tag',
      name: 'Canonical tag implementation',
      status: canonicalStatus,
      importance: 'High',
      observedValue: signals.canonicalUrl || 'No rel="canonical" link tag found',
      explanation: signals.canonicalUrl
        ? 'A canonical URL is declared to help consolidate duplicate signals.'
        : 'No canonical tag was detected, increasing risk of URL parameter duplication.',
      recommendedSolution: 'Add a self-referencing <link rel="canonical"> tag pointing to the preferred HTTPS URL.',
      dataSource: 'verified',
    },
    {
      id: 'indexability',
      name: 'Indexability',
      status: indexabilityStatus,
      importance: 'High',
      observedValue: signals.robotsMeta || 'No restrictive robots meta tag detected',
      explanation: noindexFound
        ? 'The robots meta tag includes a "noindex" directive blocking search engines from indexing this page.'
        : 'No meta "noindex" directive was detected on the audited HTML.',
      recommendedSolution: noindexFound
        ? 'Remove the "noindex" directive if this page should appear in search results.'
        : 'Confirm indexing status directly in Google Search Console for full verification.',
      dataSource: 'verified',
    },
    {
      id: 'structured-data',
      name: 'Structured data',
      status: schemaStatus,
      importance: 'Medium',
      observedValue:
        signals.schemaTypes.length > 0 ? signals.schemaTypes.join(', ') : 'No JSON-LD schema detected',
      explanation:
        signals.schemaTypes.length > 0
          ? `Detected structured data types: ${signals.schemaTypes.join(', ')}.`
          : 'No JSON-LD structured data was detected in the HTML head or body.',
      recommendedSolution:
        'Implement Organization, WebSite, Service, and FAQPage JSON-LD schema to improve entity clarity.',
      dataSource: 'verified',
    },
  ];
}

function buildDeterministicTechnicalChecklist(signals: ExtractedPageSignals): TechnicalChecklistItem[] {
  const perfStatus =
    signals.performanceScore === null
      ? 'Needs Improvement'
      : signals.performanceScore >= 90
        ? 'Passed'
        : signals.performanceScore >= 50
          ? 'Needs Improvement'
          : 'Critical';

  const cwvStatus =
    signals.lcpMs === null
      ? 'Needs Improvement'
      : signals.lcpMs <= 2500 && (signals.clsValue ?? 0) <= 0.1
        ? 'Passed'
        : signals.lcpMs <= 4000
          ? 'Needs Improvement'
          : 'Critical';

  return [
    {
      id: 'tech-https',
      title: 'HTTPS security',
      status: signals.isHttps ? 'Passed' : 'Critical',
      priority: 'High',
      observedValue: signals.isHttps ? 'HTTPS enabled' : 'Unencrypted HTTP',
      explanation: signals.isHttps
        ? 'The final audited URL uses encrypted HTTPS.'
        : 'The website resolved over insecure HTTP without redirecting to HTTPS.',
      suggestedFix: 'Enforce HTTPS with a valid TLS certificate and permanent 301 redirect from HTTP.',
      dataSource: 'verified',
    },
    {
      id: 'tech-sitemap',
      title: 'XML sitemap',
      status:
        signals.sitemapXmlAvailable === true
          ? 'Passed'
          : signals.sitemapXmlAvailable === false
            ? 'Needs Improvement'
            : 'Needs Improvement',
      priority: 'High',
      observedValue:
        signals.sitemapXmlAvailable === true
          ? `Found (${signals.sitemapUrl})`
          : signals.sitemapXmlAvailable === false
            ? 'Not found at standard path'
            : 'Could not verify',
      explanation:
        signals.sitemapXmlAvailable === true
          ? 'An accessible XML sitemap was detected for search engine discovery.'
          : 'No XML sitemap was confirmed at /sitemap.xml or declared in robots.txt.',
      suggestedFix: 'Generate an XML sitemap listing canonical indexable URLs and submit it in Search Console.',
      dataSource: signals.sitemapXmlAvailable === null ? 'unavailable' : 'verified',
    },
    {
      id: 'tech-robots',
      title: 'Robots.txt',
      status: signals.robotsTxtAvailable === true ? 'Passed' : 'Needs Improvement',
      priority: 'Medium',
      observedValue:
        signals.robotsTxtAvailable === true
          ? 'Accessible at /robots.txt'
          : signals.robotsTxtAvailable === false
            ? 'Not found'
            : 'Could not verify',
      explanation:
        signals.robotsTxtAvailable === true
          ? 'A robots.txt file is reachable at the root domain.'
          : 'Robots.txt was not confirmed at the root domain.',
      suggestedFix: 'Publish a valid /robots.txt file permitting key content crawls and referencing your XML sitemap.',
      dataSource: signals.robotsTxtAvailable === null ? 'unavailable' : 'verified',
    },
    {
      id: 'tech-mobile',
      title: 'Mobile responsiveness',
      status: signals.viewportMeta ? 'Passed' : 'Critical',
      priority: 'High',
      observedValue: signals.viewportMeta || 'Missing viewport meta tag',
      explanation: signals.viewportMeta
        ? 'Viewport meta tag is present. Full visual rendering across devices still warrants manual QA.'
        : 'Missing viewport meta tag typically breaks scaling on mobile devices.',
      suggestedFix: 'Include <meta name="viewport" content="width=device-width, initial-scale=1.0"> and test tap targets.',
      dataSource: 'verified',
    },
    {
      id: 'tech-speed',
      title: 'Page loading performance',
      status: perfStatus,
      priority: 'High',
      observedValue:
        signals.performanceScore !== null
          ? `PageSpeed mobile: ${signals.performanceScore}/100 · HTML TTFB: ${signals.responseTimeMs}ms`
          : `PageSpeed unavailable · HTML response: ${signals.responseTimeMs}ms`,
      explanation:
        signals.performanceScore !== null
          ? signals.pagespeedNote
          : 'HTML response latency was measured directly, while live Lighthouse lab metrics were unavailable.',
      suggestedFix:
        'Optimise hero image sizes, defer non-critical JavaScript, enable compression, and configure edge caching.',
      dataSource: signals.performanceScore !== null ? 'verified' : 'unavailable',
    },
    {
      id: 'tech-broken-links',
      title: 'Broken links',
      status:
        signals.sampleBrokenLinksChecked === 0
          ? 'Needs Improvement'
          : signals.sampleBrokenLinksFound === 0
            ? 'Passed'
            : 'Critical',
      priority: 'High',
      observedValue:
        signals.sampleBrokenLinksChecked > 0
          ? `${signals.sampleBrokenLinksFound} broken out of ${signals.sampleBrokenLinksChecked} sampled`
          : 'Sample check inconclusive',
      explanation:
        signals.sampleBrokenLinksChecked > 0
          ? `Sampled ${signals.sampleBrokenLinksChecked} internal links from the homepage. Full site crawls require deeper scanning.`
          : 'No internal links could be conclusively HEAD-tested during this quick single-page scan.',
      suggestedFix: 'Run a full multi-page crawl periodically and fix or 301-redirect any 404/5xx URLs.',
      dataSource: signals.sampleBrokenLinksChecked > 0 ? 'verified' : 'unavailable',
    },
    {
      id: 'tech-redirects',
      title: 'Redirect issues',
      status: signals.hasRedirect ? 'Needs Improvement' : 'Passed',
      priority: 'Medium',
      observedValue: signals.hasRedirect
        ? `Redirected to ${signals.finalUrl}`
        : 'Direct 200 response (no redirect)',
      explanation: signals.hasRedirect
        ? 'The requested URL redirected to a different destination. Ensure links point directly to the final canonical URL.'
        : 'The requested URL loaded directly without intermediate redirect hops.',
      suggestedFix: 'Update internal links to reference the final canonical URL directly and eliminate redirect chains.',
      dataSource: 'verified',
    },
    {
      id: 'tech-canonical',
      title: 'Canonical tags',
      status: signals.canonicalUrl ? 'Passed' : 'Needs Improvement',
      priority: 'High',
      observedValue: signals.canonicalUrl || 'Not detected',
      explanation: signals.canonicalUrl
        ? 'Canonical link element is present on the homepage.'
        : 'Missing canonical link element leaves duplicate URL variations ambiguous.',
      suggestedFix: 'Set a self-referencing canonical URL on every indexable page.',
      dataSource: 'verified',
    },
    {
      id: 'tech-schema',
      title: 'Schema markup',
      status: signals.schemaTypes.length > 0 ? 'Passed' : 'Needs Improvement',
      priority: 'Medium',
      observedValue:
        signals.schemaTypes.length > 0 ? signals.schemaTypes.join(', ') : 'None detected in JSON-LD',
      explanation:
        signals.schemaTypes.length > 0
          ? 'Structured JSON-LD schema is implemented on the page.'
          : 'No JSON-LD structured data was found in the raw HTML.',
      suggestedFix: 'Add validated Organization, WebSite, and FAQPage/Service schema markup.',
      dataSource: 'verified',
    },
    {
      id: 'tech-images',
      title: 'Image optimisation',
      status:
        signals.imagesMissingAlt === 0
          ? 'Passed'
          : signals.totalImages > 0 && signals.imagesMissingAlt / signals.totalImages > 0.4
            ? 'Critical'
            : 'Needs Improvement',
      priority: 'Medium',
      observedValue: `${signals.totalImages} images (${signals.imagesMissingAlt} missing alt)`,
      explanation:
        signals.imagesMissingAlt === 0
          ? 'All detected images carry alt text attributes.'
          : `${signals.imagesMissingAlt} image(s) lack descriptive alt attributes.`,
      suggestedFix: 'Write descriptive alt attributes, define explicit width/height attributes, and lazy-load below-the-fold images.',
      dataSource: 'verified',
    },
    {
      id: 'tech-cwv',
      title: 'Core Web Vitals',
      status: cwvStatus,
      priority: 'High',
      observedValue:
        signals.lcpMs !== null
          ? `LCP: ${(signals.lcpMs / 1000).toFixed(2)}s · CLS: ${signals.clsValue ?? 'N/A'} · TBT: ${signals.inpOrTbtMs ?? 'N/A'}ms`
          : 'Live CrUX/Lighthouse CWV unavailable',
      explanation:
        signals.lcpMs !== null
          ? 'Measured lab indicators from Google PageSpeed Insights.'
          : 'Real-user Core Web Vitals require verified PageSpeed Insights / Search Console field data.',
      suggestedFix: 'Keep LCP under 2.5s, CLS under 0.1, and INP under 200ms by optimizing hero assets and main-thread JS.',
      dataSource: signals.lcpMs !== null ? 'verified' : 'unavailable',
    },
    {
      id: 'tech-indexability',
      title: 'Indexability',
      status:
        signals.robotsMeta && signals.robotsMeta.toLowerCase().includes('noindex')
          ? 'Critical'
          : 'Passed',
      priority: 'High',
      observedValue: signals.robotsMeta || 'No noindex meta tag found',
      explanation:
        signals.robotsMeta && signals.robotsMeta.toLowerCase().includes('noindex')
          ? 'A meta noindex directive is preventing search engines from indexing this page.'
          : 'The audited HTML does not contain a blocking noindex meta directive.',
      suggestedFix: 'Verify actual coverage and indexing state inside Google Search Console.',
      dataSource: 'verified',
    },
    {
      id: 'tech-architecture',
      title: 'Website architecture',
      status: signals.internalLinksCount >= 5 ? 'Passed' : 'Needs Improvement',
      priority: 'Medium',
      observedValue: `${signals.internalLinksCount} internal links · ${signals.h2.length} H2 sections`,
      explanation: 'Reflects how discoverable core pages and sections are from the audited homepage.',
      suggestedFix: 'Organize core services, case studies, and educational hubs within 3 clicks of the homepage.',
      dataSource: 'estimated',
    },
    {
      id: 'tech-url',
      title: 'URL structure',
      status: !new URL(signals.finalUrl).search ? 'Passed' : 'Needs Improvement',
      priority: 'Low',
      observedValue: signals.finalUrl,
      explanation: 'Clean, descriptive URLs improve usability and crawl efficiency.',
      suggestedFix: 'Keep slugs concise, lowercase, and hyphenated.',
      dataSource: 'verified',
    },
  ];
}

const GEMINI_AUDIT_SCHEMA = {
  type: 'object',
  properties: {
    executiveSummary: { type: 'string' },
    contentScore: { type: 'number' },
    aiSearchReadinessScore: { type: 'number' },
    seoAiParameters: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          status: { type: 'string', enum: ['Passed', 'Needs Improvement', 'Critical'] },
          importance: { type: 'string', enum: ['High', 'Medium', 'Low'] },
          explanation: { type: 'string' },
          recommendedSolution: { type: 'string' },
        },
        required: ['name', 'status', 'importance', 'explanation', 'recommendedSolution'],
      },
    },
    contentEvaluations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          dimension: { type: 'string' },
          rating: { type: 'string', enum: ['Passed', 'Needs Improvement', 'Critical'] },
          score: { type: 'number' },
          summary: { type: 'string' },
        },
        required: ['dimension', 'rating', 'score', 'summary'],
      },
    },
    fiveImprovements: { type: 'array', items: { type: 'string' } },
    tenBlogTopics: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          targetIntent: { type: 'string' },
          angle: { type: 'string' },
        },
        required: ['title', 'targetIntent', 'angle'],
      },
    },
    fiveWebsiteContentIdeas: { type: 'array', items: { type: 'string' } },
    landingPageImprovements: { type: 'array', items: { type: 'string' } },
    recommendedStrategy: { type: 'string' },
    keywords: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          keyword: { type: 'string' },
          searchIntent: { type: 'string', enum: ['Informational', 'Commercial', 'Transactional', 'Navigational'] },
          category: {
            type: 'string',
            enum: [
              'Primary Keywords',
              'Secondary Keywords',
              'Long-Tail Keywords',
              'Local SEO Keywords',
              'Question-Based Keywords',
              'Transactional Keywords',
            ],
          },
          relevanceScore: { type: 'number' },
          competitionLevel: { type: 'string', enum: ['Low', 'Medium', 'High'] },
          suggestedTargetPage: { type: 'string' },
          contentOpportunity: { type: 'string' },
          cluster: { type: 'string' },
        },
        required: [
          'keyword',
          'searchIntent',
          'category',
          'relevanceScore',
          'competitionLevel',
          'suggestedTargetPage',
          'contentOpportunity',
          'cluster',
        ],
      },
    },
    keywordClusters: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          topicFocus: { type: 'string' },
          keywords: { type: 'array', items: { type: 'string' } },
          recommendedContentFormat: { type: 'string' },
        },
        required: ['name', 'topicFocus', 'keywords', 'recommendedContentFormat'],
      },
    },
    aiSearchDimensions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          status: { type: 'string', enum: ['Passed', 'Needs Improvement', 'Critical'] },
          summary: { type: 'string' },
        },
        required: ['name', 'status', 'summary'],
      },
    },
    geoRecommendations: { type: 'array', items: { type: 'string' } },
    aeoRecommendations: { type: 'array', items: { type: 'string' } },
    faqSuggestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          suggestedAnswerOutline: { type: 'string' },
        },
        required: ['question', 'suggestedAnswerOutline'],
      },
    },
    entityRecommendations: { type: 'array', items: { type: 'string' } },
    suggestedSchemaJsonLd: { type: 'string' },
    contentRestructuring: { type: 'array', items: { type: 'string' } },
    recommendations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          priority: { type: 'string', enum: ['High Priority', 'Medium Priority', 'Low Priority'] },
          identifiedIssue: { type: 'string' },
          whyItMatters: { type: 'string' },
          recommendedAction: { type: 'string' },
          expectedBenefit: { type: 'string' },
          implementationDifficulty: { type: 'string', enum: ['Easy', 'Moderate', 'Complex'] },
          category: { type: 'string' },
        },
        required: [
          'priority',
          'identifiedIssue',
          'whyItMatters',
          'recommendedAction',
          'expectedBenefit',
          'implementationDifficulty',
          'category',
        ],
      },
    },
    improvementOpportunities: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          impact: { type: 'string', enum: ['High', 'Medium'] },
          summary: { type: 'string' },
        },
        required: ['title', 'impact', 'summary'],
      },
    },
  },
  required: [
    'executiveSummary',
    'contentScore',
    'aiSearchReadinessScore',
    'seoAiParameters',
    'contentEvaluations',
    'fiveImprovements',
    'tenBlogTopics',
    'fiveWebsiteContentIdeas',
    'landingPageImprovements',
    'recommendedStrategy',
    'keywords',
    'keywordClusters',
    'aiSearchDimensions',
    'geoRecommendations',
    'aeoRecommendations',
    'faqSuggestions',
    'entityRecommendations',
    'suggestedSchemaJsonLd',
    'contentRestructuring',
    'recommendations',
    'improvementOpportunities',
  ],
};

interface GeminiRawOutput {
  executiveSummary: string;
  contentScore: number;
  aiSearchReadinessScore: number;
  seoAiParameters: Array<{
    name: string;
    status: 'Passed' | 'Needs Improvement' | 'Critical';
    importance: 'High' | 'Medium' | 'Low';
    explanation: string;
    recommendedSolution: string;
  }>;
  contentEvaluations: Array<{
    dimension: string;
    rating: 'Passed' | 'Needs Improvement' | 'Critical';
    score: number;
    summary: string;
  }>;
  fiveImprovements: string[];
  tenBlogTopics: Array<{ title: string; targetIntent: string; angle: string }>;
  fiveWebsiteContentIdeas: string[];
  landingPageImprovements: string[];
  recommendedStrategy: string;
  keywords: Array<{
    keyword: string;
    searchIntent: 'Informational' | 'Commercial' | 'Transactional' | 'Navigational';
    category: KeywordSuggestion['category'];
    relevanceScore: number;
    competitionLevel: 'Low' | 'Medium' | 'High';
    suggestedTargetPage: string;
    contentOpportunity: string;
    cluster: string;
  }>;
  keywordClusters: KeywordCluster[];
  aiSearchDimensions: Array<{
    name: string;
    status: 'Passed' | 'Needs Improvement' | 'Critical';
    summary: string;
  }>;
  geoRecommendations: string[];
  aeoRecommendations: string[];
  faqSuggestions: Array<{ question: string; suggestedAnswerOutline: string }>;
  entityRecommendations: string[];
  suggestedSchemaJsonLd: string;
  contentRestructuring: string[];
  recommendations: Array<{
    priority: RecommendationItem['priority'];
    identifiedIssue: string;
    whyItMatters: string;
    recommendedAction: string;
    expectedBenefit: string;
    implementationDifficulty: RecommendationItem['implementationDifficulty'];
    category: string;
  }>;
  improvementOpportunities: Array<{ title: string; impact: 'High' | 'Medium'; summary: string }>;
}

function scoreFromStatuses(statuses: Array<'Passed' | 'Needs Improvement' | 'Critical'>): number {
  if (statuses.length === 0) return 50;
  const total = statuses.reduce((acc, s) => {
    if (s === 'Passed') return acc + 100;
    if (s === 'Needs Improvement') return acc + 65;
    return acc + 25;
  }, 0);
  return clampScore(total / statuses.length);
}

export async function generateFullGeminiAudit(signals: ExtractedPageSignals): Promise<AuditReport> {
  const ai = getGeminiClient();
  const domain = extractDomainLabel(signals.finalUrl);

  const deterministicSeo = buildDeterministicSeoChecks(signals);
  const technicalChecklist = buildDeterministicTechnicalChecklist(signals);

  const prompt = `
You are a senior digital marketing strategist, technical SEO specialist, and GEO/AEO (AI Search Optimisation) consultant working for Digitally Well Done (DWD).

Analyse the following REAL extracted homepage HTML signals for ${signals.finalUrl} (domain: ${domain}).
Be specific to this exact business, audience, headings, and copy. Do NOT give vague boilerplate advice.
IMPORTANT HONESTY RULES:
- Never fabricate live search volume, CPC, domain rating, or actual AI search rankings.
- Base all keyword ideas strictly on the website's business/content signals.
- Keep your findings grounded in the actual HTML text provided below.

EXTRACTED SIGNALS:
- Final URL: ${signals.finalUrl}
- HTTP Status: ${signals.statusCode}
- HTTPS: ${signals.isHttps}
- HTML Response Time: ${signals.responseTimeMs}ms
- Title: ${signals.title || '(missing)'}
- Meta Description: ${signals.metaDescription || '(missing)'}
- Canonical: ${signals.canonicalUrl || '(missing)'}
- Robots Meta: ${signals.robotsMeta || '(none)'}
- Viewport Meta: ${signals.viewportMeta || '(missing)'}
- HTML Lang: ${signals.langAttr || '(missing)'}
- Word Count: ${signals.wordCount}
- H1 headings: ${JSON.stringify(signals.h1)}
- H2 headings: ${JSON.stringify(signals.h2)}
- H3 headings: ${JSON.stringify(signals.h3)}
- Images: ${signals.totalImages} total, ${signals.imagesMissingAlt} missing alt
- Internal links: ${signals.internalLinksCount}
- External links: ${signals.externalLinksCount}
- Open Graph present: ${signals.hasOpenGraph}
- Twitter Card present: ${signals.hasTwitterCard}
- JSON-LD Schema types: ${JSON.stringify(signals.schemaTypes)}
- FAQ section detected: ${signals.hasFaqStructure}
- robots.txt available: ${signals.robotsTxtAvailable}
- sitemap.xml available: ${signals.sitemapXmlAvailable}
- PageSpeed Mobile Score: ${signals.performanceScore ?? 'Unavailable'}
- Body Content Sample: """${signals.textSample.slice(0, 3200)}"""

Return a strict JSON object containing:
1. "executiveSummary": concise 2–3 sentence summary specific to ${domain}.
2. "contentScore": 0–100 honest score for content quality & relevance based on the sample.
3. "aiSearchReadinessScore": 0–100 honest score for GEO/AEO readiness.
4. "seoAiParameters": EXACTLY 3 parameters named "Keyword placement", "Content relevance", and "Duplicate content indicators" with status, importance, explanation, and recommendedSolution.
5. "contentEvaluations": EXACTLY 9 evaluations covering: "Content quality", "Readability", "Relevance", "Search intent", "Content structure", "Content freshness signals", "Topic coverage", "Call-to-action effectiveness", and "Content gaps".
6. "fiveImprovements": EXACTLY 5 actionable content improvements specific to this website.
7. "tenBlogTopics": EXACTLY 10 specific blog topic ideas with title, targetIntent, and angle.
8. "fiveWebsiteContentIdeas": EXACTLY 5 concrete website page/content improvement ideas.
9. "landingPageImprovements": 4 specific landing page conversion/SEO improvements.
10. "recommendedStrategy": concise strategic roadmap paragraph (3–4 sentences).
11. "keywords": 18–24 AI-generated keyword ideas distributed across ALL 6 categories: "Primary Keywords", "Secondary Keywords", "Long-Tail Keywords", "Local SEO Keywords", "Question-Based Keywords", "Transactional Keywords" (at least 3 per category). No fake search volumes.
12. "keywordClusters": 4–5 topic clusters grouping the generated keywords.
13. "aiSearchDimensions": EXACTLY 11 evaluations covering: "Content clarity", "Direct answer availability", "Question-based content", "FAQ implementation", "Schema markup", "Entity clarity", "Brand information consistency", "Author expertise signals", "Topical authority indicators", "Citation-friendly content structure", and "Trust and credibility signals".
14. "geoRecommendations": 4–5 specific GEO recommendations.
15. "aeoRecommendations": 4–5 specific AEO recommendations.
16. "faqSuggestions": 5 FAQ questions with suggestedAnswerOutline specific to this business.
17. "entityRecommendations": 4 entity optimisation steps.
18. "suggestedSchemaJsonLd": a valid JSON-LD string tailored to this site (Organization + WebSite or FAQPage).
19. "contentRestructuring": 4 specific suggestions to make copy more answer-engine and citation friendly.
20. "recommendations": 9 specific recommendations (3 High Priority, 3 Medium Priority, 3 Low Priority) with identifiedIssue, whyItMatters, recommendedAction, expectedBenefit, implementationDifficulty, category.
21. "improvementOpportunities": 4 highest-impact quick/strategic opportunities.
`.trim();

  const interaction = await ai.interactions.create({
    model: MODEL_NAME,
    input: prompt,
    system_instruction:
      'You are an analytical digital marketing auditor for Digitally Well Done. Always output valid JSON adhering strictly to the requested schema. Never fabricate live search volumes, rankings, or unavailable metrics.',
    generation_config: {
      thinking_level: 'low',
    },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: GEMINI_AUDIT_SCHEMA,
    },
    store: false,
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('The AI analysis service returned an empty response. Please try again.');
  }

  let parsed: GeminiRawOutput;
  try {
    parsed = JSON.parse(rawText) as GeminiRawOutput;
  } catch {
    throw new Error('The AI analysis response could not be parsed cleanly. Please re-run the audit.');
  }

  const aiSeoParams: SeoParameter[] = (parsed.seoAiParameters || []).slice(0, 4).map((p, idx) => ({
    id: `ai-seo-${idx}`,
    name: p.name,
    status: p.status,
    importance: p.importance,
    explanation: p.explanation,
    recommendedSolution: p.recommendedSolution,
    dataSource: 'estimated' as DataSourceKind,
  }));

  const seoParameters: SeoParameter[] = [...deterministicSeo, ...aiSeoParams];
  const seoScore = scoreFromStatuses(seoParameters.map((s) => s.status));

  const technicalMeasuredStatuses = technicalChecklist
    .filter((item) => item.dataSource !== 'unavailable')
    .map((item) => item.status);
  const technicalScore = scoreFromStatuses(technicalMeasuredStatuses);

  const contentScore = clampScore(parsed.contentScore);
  const aiSearchScore = clampScore(parsed.aiSearchReadinessScore);
  const overall = calculateOverallScore({
    seo: seoScore,
    content: contentScore,
    technical: technicalScore,
    aiSearch: aiSearchScore,
  });

  const contentAnalysis: ContentAnalysis = {
    evaluations: (parsed.contentEvaluations || []).map((ev) => ({
      dimension: ev.dimension,
      rating: ev.rating,
      score: clampScore(ev.score),
      summary: ev.summary,
      dataSource: 'estimated',
    })),
    fiveImprovements: parsed.fiveImprovements || [],
    tenBlogTopics: parsed.tenBlogTopics || [],
    fiveWebsiteContentIdeas: parsed.fiveWebsiteContentIdeas || [],
    landingPageImprovements: parsed.landingPageImprovements || [],
    recommendedStrategy: parsed.recommendedStrategy || '',
  };

  const keywords: KeywordSuggestion[] = (parsed.keywords || []).map((kw, idx) => ({
    id: `kw-${idx + 1}`,
    keyword: kw.keyword,
    searchIntent: kw.searchIntent,
    category: kw.category,
    relevanceScore: clampScore(kw.relevanceScore),
    competitionLevel: kw.competitionLevel,
    suggestedTargetPage: kw.suggestedTargetPage,
    contentOpportunity: kw.contentOpportunity,
    cluster: kw.cluster,
    dataSource: 'estimated',
  }));

  const aiSearch: AiSearchAnalysis = {
    readinessScore: aiSearchScore,
    dimensions: (parsed.aiSearchDimensions || []).map((dim, idx) => ({
      id: `ai-dim-${idx}`,
      name: dim.name,
      status: dim.status,
      summary: dim.summary,
      dataSource: 'estimated',
    })),
    geoRecommendations: parsed.geoRecommendations || [],
    aeoRecommendations: parsed.aeoRecommendations || [],
    faqSuggestions: parsed.faqSuggestions || [],
    entityRecommendations: parsed.entityRecommendations || [],
    suggestedSchemaJsonLd: parsed.suggestedSchemaJsonLd || '',
    contentRestructuring: parsed.contentRestructuring || [],
    dataSourceNotice:
      'AI Search Readiness reflects structural and content signals evaluated by AI. Actual visibility or citations in Google AI Overviews, ChatGPT Search, or Perplexity are not verified without live tracking.',
  };

  const recommendations: RecommendationItem[] = (parsed.recommendations || []).map((rec, idx) => ({
    id: `rec-${idx + 1}`,
    priority: rec.priority,
    identifiedIssue: rec.identifiedIssue,
    whyItMatters: rec.whyItMatters,
    recommendedAction: rec.recommendedAction,
    expectedBenefit: rec.expectedBenefit,
    implementationDifficulty: rec.implementationDifficulty,
    category: rec.category,
  }));

  const priorityIssues = [
    ...seoParameters
      .filter((s) => s.status === 'Critical')
      .map((s) => ({
        title: s.name,
        category: 'SEO',
        severity: 'Critical' as const,
        summary: s.explanation,
      })),
    ...technicalChecklist
      .filter((t) => t.status === 'Critical')
      .map((t) => ({
        title: t.title,
        category: 'Technical SEO',
        severity: 'Critical' as const,
        summary: t.explanation,
      })),
    ...seoParameters
      .filter((s) => s.status === 'Needs Improvement')
      .map((s) => ({
        title: s.name,
        category: 'SEO',
        severity: 'Needs Improvement' as const,
        summary: s.explanation,
      })),
  ].slice(0, 5);

  const limitations: string[] = [
    'This audit crawled the primary landing page HTML rather than a multi-page site crawl.',
    'Keyword suggestions are AI-generated strategic ideas; live search volume, CPC, and difficulty require a paid keyword API.',
    'Google Search Console impressions, clicks, and index coverage are not connected.',
  ];
  if (signals.pagespeedStatus === 'unavailable') {
    limitations.push('Google PageSpeed Insights lab metrics were unavailable during this run.');
  }

  return {
    id: crypto.randomUUID(),
    url: signals.url,
    normalizedUrl: signals.finalUrl,
    domain,
    auditedAt: new Date().toISOString(),
    mode: 'live',
    pagesAnalysed: 1,
    analysisStatus:
      signals.pagespeedStatus === 'available'
        ? 'Completed (Live HTML + PageSpeed + Gemini AI)'
        : 'Completed (Live HTML + Gemini AI)',
    executiveSummary: parsed.executiveSummary,
    scores: {
      overall,
      seo: seoScore,
      content: contentScore,
      technical: technicalScore,
      aiSearch: aiSearchScore,
    },
    signals,
    seoParameters,
    contentAnalysis,
    keywords,
    keywordClusters: parsed.keywordClusters || [],
    technicalChecklist,
    aiSearch,
    recommendations,
    priorityIssues,
    improvementOpportunities: parsed.improvementOpportunities || [],
    dataSources: {
      htmlCrawl: 'verified',
      robotsSitemap:
        signals.robotsTxtAvailable !== null || signals.sitemapXmlAvailable !== null
          ? 'verified'
          : 'unavailable',
      performanceMetrics: signals.pagespeedStatus === 'available' ? 'verified' : 'unavailable',
      searchConsole: 'unavailable',
      aiAnalysis: 'estimated',
      keywordMetrics: 'estimated',
    },
    limitations,
  };
}
