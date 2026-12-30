import * as cheerio from 'cheerio';
import type { ExtractedPageSignals } from '../shared/types';
import { safeFetchText } from './ssrf';

function cleanText(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

function extractSchemaTypes($: cheerio.CheerioAPI): { types: string[]; hasFaq: boolean } {
  const found = new Set<string>();
  let hasFaq = false;

  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).contents().text().trim();
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      const stack: unknown[] = Array.isArray(parsed) ? [...parsed] : [parsed];
      while (stack.length > 0) {
        const node = stack.pop();
        if (!node || typeof node !== 'object') continue;
        const obj = node as Record<string, unknown>;
        const nodeType = obj['@type'];
        if (typeof nodeType === 'string') {
          found.add(nodeType);
          if (nodeType.toLowerCase().includes('faqpage')) hasFaq = true;
        } else if (Array.isArray(nodeType)) {
          for (const t of nodeType) {
            if (typeof t === 'string') {
              found.add(t);
              if (t.toLowerCase().includes('faqpage')) hasFaq = true;
            }
          }
        }
        if (Array.isArray(obj['@graph'])) {
          stack.push(...obj['@graph']);
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks silently
    }
  });

  if (!hasFaq) {
    const bodyText = $('body').text().toLowerCase();
    const faqHeading = $('h1, h2, h3, h4').filter((_, el) => {
      const txt = $(el).text().toLowerCase();
      return txt.includes('frequently asked') || txt.trim() === 'faq' || txt.includes('common questions');
    });
    if (faqHeading.length > 0 || (bodyText.includes('frequently asked questions') && $('details').length > 0)) {
      hasFaq = true;
    }
  }

  return { types: Array.from(found), hasFaq };
}

export async function analyzeWebsiteHtml(normalizedUrl: string): Promise<ExtractedPageSignals> {
  const pageResult = await safeFetchText(normalizedUrl, {
    timeoutMs: 10000,
    maxBytes: 2 * 1024 * 1024,
  });

  if (pageResult.statusCode >= 400) {
    throw new Error(
      `The website responded with HTTP ${pageResult.statusCode} and could not be audited. Verify the URL is publicly accessible.`,
    );
  }

  const contentTypeLower = pageResult.contentType.toLowerCase();
  if (
    contentTypeLower &&
    !contentTypeLower.includes('text/html') &&
    !contentTypeLower.includes('application/xhtml') &&
    !contentTypeLower.includes('text/plain')
  ) {
    throw new Error(`The URL returned "${pageResult.contentType}" instead of an HTML webpage.`);
  }

  const $ = cheerio.load(pageResult.body);
  const finalParsed = new URL(pageResult.finalUrl);
  const origin = finalParsed.origin;

  const title = cleanText($('title').first().text());
  const metaDescription = cleanText(
    $('meta[name="description"]').attr('content') ||
      $('meta[property="og:description"]').attr('content') ||
      '',
  );
  const canonicalUrl = $('link[rel="canonical"]').attr('href')?.trim() || null;
  const robotsMeta = $('meta[name="robots"]').attr('content')?.trim() || null;
  const viewportMeta = $('meta[name="viewport"]').attr('content')?.trim() || null;
  const langAttr = $('html').attr('lang')?.trim() || null;
  const hasOpenGraph = $('meta[property^="og:"]').length > 0;
  const hasTwitterCard = $('meta[name^="twitter:"]').length > 0;

  const h1: string[] = [];
  $('h1').each((_, el) => {
    const t = cleanText($(el).text());
    if (t) h1.push(t);
  });

  const h2: string[] = [];
  $('h2').each((_, el) => {
    const t = cleanText($(el).text());
    if (t && h2.length < 18) h2.push(t);
  });

  const h3: string[] = [];
  $('h3').each((_, el) => {
    const t = cleanText($(el).text());
    if (t && h3.length < 18) h3.push(t);
  });

  const totalImages = $('img').length;
  let imagesMissingAlt = 0;
  $('img').each((_, el) => {
    const alt = $(el).attr('alt');
    if (alt === undefined || alt.trim().length === 0) {
      imagesMissingAlt += 1;
    }
  });

  let internalLinksCount = 0;
  let externalLinksCount = 0;
  const internalSampleUrls = new Set<string>();

  $('a[href]').each((_, el) => {
    const href = $(el).attr('href')?.trim();
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) {
      return;
    }
    try {
      const resolved = new URL(href, pageResult.finalUrl);
      if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return;
      if (resolved.hostname.replace(/^www\./i, '') === finalParsed.hostname.replace(/^www\./i, '')) {
        internalLinksCount += 1;
        if (internalSampleUrls.size < 4 && resolved.href !== pageResult.finalUrl) {
          resolved.hash = '';
          internalSampleUrls.add(resolved.href);
        }
      } else {
        externalLinksCount += 1;
      }
    } catch {
      // ignore malformed hrefs
    }
  });

  const { types: schemaTypes, hasFaq } = extractSchemaTypes($);

  // Extract clean body text sample (strip scripts/styles/noscript)
  const $copy = cheerio.load(pageResult.body);
  $copy('script, style, noscript, svg, iframe').remove();
  const bodyText = cleanText($copy('body').text());
  const words = bodyText ? bodyText.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const textSample = words.slice(0, 480).join(' ');

  return {
    url: normalizedUrl,
    finalUrl: pageResult.finalUrl,
    statusCode: pageResult.statusCode,
    responseTimeMs: pageResult.responseTimeMs,
    isHttps: finalParsed.protocol === 'https:',
    title,
    metaDescription,
    h1,
    h2,
    h3,
    canonicalUrl,
    robotsMeta,
    viewportMeta,
    langAttr,
    wordCount,
    textSample,
    totalImages,
    imagesMissingAlt,
    internalLinksCount,
    externalLinksCount,
    hasOpenGraph,
    hasTwitterCard,
    schemaTypes,
    hasFaqStructure: hasFaq,
    robotsTxtAvailable: null,
    sitemapXmlAvailable: null,
    sitemapUrl: null,
    hasRedirect: pageResult.redirected,
    sampleBrokenLinksChecked: 0,
    sampleBrokenLinksFound: 0,
    pagespeedStatus: 'unavailable',
    performanceScore: null,
    accessibilityScore: null,
    bestPracticesScore: null,
    seoLighthouseScore: null,
    lcpMs: null,
    clsValue: null,
    inpOrTbtMs: null,
    pagespeedNote: 'PageSpeed Insights check not yet executed.',
  };
}

export async function enrichTechnicalSignals(signals: ExtractedPageSignals): Promise<ExtractedPageSignals> {
  const origin = new URL(signals.finalUrl).origin;
  let robotsTxtAvailable: boolean | null = null;
  let sitemapXmlAvailable: boolean | null = null;
  let sitemapUrl: string | null = null;

  // Check robots.txt
  try {
    const robotsRes = await safeFetchText(`${origin}/robots.txt`, {
      timeoutMs: 6000,
      maxBytes: 128 * 1024,
      accept: 'text/plain,*/*;q=0.5',
    });
    robotsTxtAvailable = robotsRes.statusCode >= 200 && robotsRes.statusCode < 300 && robotsRes.body.length > 0;
    if (robotsTxtAvailable) {
      const sitemapMatch = robotsRes.body.match(/^\s*sitemap:\s*(https?:\/\/\S+)/im);
      if (sitemapMatch) {
        sitemapUrl = sitemapMatch[1].trim();
      }
    }
  } catch {
    robotsTxtAvailable = null;
  }

  // Check sitemap.xml
  const candidateSitemap = sitemapUrl || `${origin}/sitemap.xml`;
  try {
    const smRes = await safeFetchText(candidateSitemap, {
      timeoutMs: 6000,
      maxBytes: 128 * 1024,
      accept: 'application/xml,text/xml,*/*;q=0.5',
    });
    const looksLikeXml =
      smRes.body.toLowerCase().includes('<urlset') ||
      smRes.body.toLowerCase().includes('<sitemapindex') ||
      smRes.contentType.toLowerCase().includes('xml');
    sitemapXmlAvailable = smRes.statusCode >= 200 && smRes.statusCode < 300 && looksLikeXml;
    if (sitemapXmlAvailable) {
      sitemapUrl = candidateSitemap;
    }
  } catch {
    sitemapXmlAvailable = null;
  }

  // Check up to 3 internal links from page HTML safely (skip if origin fails)
  let checked = 0;
  let broken = 0;
  try {
    const baseRes = await safeFetchText(signals.finalUrl, { timeoutMs: 8000, maxBytes: 512 * 1024 });
    const $ = cheerio.load(baseRes.body);
    const baseHost = new URL(signals.finalUrl).hostname.replace(/^www\./i, '');
    const candidates: string[] = [];
    $('a[href]').each((_, el) => {
      if (candidates.length >= 3) return;
      const href = $(el).attr('href')?.trim();
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
      try {
        const resolved = new URL(href, signals.finalUrl);
        if (
          (resolved.protocol === 'https:' || resolved.protocol === 'http:') &&
          resolved.hostname.replace(/^www\./i, '') === baseHost &&
          resolved.href !== signals.finalUrl &&
          !candidates.includes(resolved.href)
        ) {
          candidates.push(resolved.href);
        }
      } catch {
        // ignore
      }
    });

    await Promise.all(
      candidates.map(async (link) => {
        try {
          const check = await safeFetchText(link, { timeoutMs: 5000, maxBytes: 4096, method: 'HEAD' });
          checked += 1;
          if (check.statusCode >= 400 && check.statusCode !== 405 && check.statusCode !== 403) {
            broken += 1;
          }
        } catch {
          // treat unreachable timeout as inconclusive rather than confirmed broken
        }
      }),
    );
  } catch {
    // skip sample check silently if second fetch fails
  }

  return {
    ...signals,
    robotsTxtAvailable,
    sitemapXmlAvailable,
    sitemapUrl,
    sampleBrokenLinksChecked: checked,
    sampleBrokenLinksFound: broken,
  };
}

export async function fetchPageSpeedInsights(signals: ExtractedPageSignals): Promise<ExtractedPageSignals> {
  const apiKey = process.env.PAGESPEED_API_KEY?.trim();
  const params = new URLSearchParams({
    url: signals.finalUrl,
    strategy: 'mobile',
  });
  params.append('category', 'performance');
  params.append('category', 'accessibility');
  params.append('category', 'best-practices');
  params.append('category', 'seo');
  if (apiKey) {
    params.set('key', apiKey);
  }

  const endpoint = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${params.toString()}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);

  try {
    const res = await fetch(endpoint, { signal: controller.signal });
    if (!res.ok) {
      return {
        ...signals,
        pagespeedStatus: 'unavailable',
        pagespeedNote: `Google PageSpeed Insights returned HTTP ${res.status}. Performance lab metrics are marked unavailable rather than estimated.`,
      };
    }

    const data = (await res.json()) as {
      lighthouseResult?: {
        categories?: Record<string, { score?: number | null }>;
        audits?: Record<string, { numericValue?: number }>;
      };
    };

    const categories = data.lighthouseResult?.categories;
    const audits = data.lighthouseResult?.audits;

    const toPct = (v: number | null | undefined) =>
      typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 100) : null;

    return {
      ...signals,
      pagespeedStatus: 'available',
      performanceScore: toPct(categories?.performance?.score),
      accessibilityScore: toPct(categories?.accessibility?.score),
      bestPracticesScore: toPct(categories?.['best-practices']?.score),
      seoLighthouseScore: toPct(categories?.seo?.score),
      lcpMs:
        typeof audits?.['largest-contentful-paint']?.numericValue === 'number'
          ? Math.round(audits['largest-contentful-paint'].numericValue)
          : null,
      clsValue:
        typeof audits?.['cumulative-layout-shift']?.numericValue === 'number'
          ? Number(audits['cumulative-layout-shift'].numericValue.toFixed(3))
          : null,
      inpOrTbtMs:
        typeof audits?.['total-blocking-time']?.numericValue === 'number'
          ? Math.round(audits['total-blocking-time'].numericValue)
          : null,
      pagespeedNote: 'Live lab metrics retrieved from Google PageSpeed Insights (mobile strategy).',
    };
  } catch {
    return {
      ...signals,
      pagespeedStatus: 'unavailable',
      pagespeedNote:
        'Google PageSpeed Insights could not be reached or timed out. Core Web Vitals are honestly marked unavailable.',
    };
  } finally {
    clearTimeout(timer);
  }
}
