import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isPrivateOrReservedIp,
  validateAndNormalizeUrl,
  isSafeExternalHref,
} from './urlValidation';
import {
  calculateChecklistProgress,
  calculateOverallScore,
  escapeCsvCell,
  filterKeywords,
  filterSeoParameters,
  getScoreInterpretation,
  buildKeywordsCsv,
} from './scoring';
import type { KeywordSuggestion, SeoParameter, TechnicalChecklistItem } from './types';

test('validateAndNormalizeUrl accepts valid public URLs and normalizes protocol', () => {
  const res1 = validateAndNormalizeUrl('digitallywelldone.com');
  assert.equal(res1.valid, true);
  assert.equal(res1.normalizedUrl, 'https://digitallywelldone.com/');

  const res2 = validateAndNormalizeUrl('https://example.com/about#section');
  assert.equal(res2.valid, true);
  assert.equal(res2.normalizedUrl, 'https://example.com/about');
});

test('validateAndNormalizeUrl blocks empty, invalid, dangerous schemes, and SSRF targets', () => {
  assert.equal(validateAndNormalizeUrl('').valid, false);
  assert.equal(validateAndNormalizeUrl('not-a-domain').valid, false);
  assert.equal(validateAndNormalizeUrl('javascript:alert(1)').valid, false);
  assert.equal(validateAndNormalizeUrl('file:///etc/passwd').valid, false);
  assert.equal(validateAndNormalizeUrl('http://localhost:3000').valid, false);
  assert.equal(validateAndNormalizeUrl('http://127.0.0.1').valid, false);
  assert.equal(validateAndNormalizeUrl('http://169.254.169.254/latest/meta-data/').valid, false);
  assert.equal(validateAndNormalizeUrl('http://10.0.0.5').valid, false);
  assert.equal(validateAndNormalizeUrl('http://192.168.1.1').valid, false);
  assert.equal(validateAndNormalizeUrl('https://user:pass@example.com').valid, false);
  assert.equal(validateAndNormalizeUrl('https://example.com:22').valid, false);
});

test('isPrivateOrReservedIp flags loopback, private, link-local, and IPv4-mapped IPv6', () => {
  assert.equal(isPrivateOrReservedIp('127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('172.16.4.1'), true);
  assert.equal(isPrivateOrReservedIp('172.32.0.1'), false);
  assert.equal(isPrivateOrReservedIp('192.168.10.20'), true);
  assert.equal(isPrivateOrReservedIp('::1'), true);
  assert.equal(isPrivateOrReservedIp('fe80::1'), true);
  assert.equal(isPrivateOrReservedIp('fc00::1234'), true);
  assert.equal(isPrivateOrReservedIp('::ffff:127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('93.184.216.34'), false);
});

test('isSafeExternalHref only allows http and https schemes', () => {
  assert.equal(isSafeExternalHref('https://digitallywelldone.com'), true);
  assert.equal(isSafeExternalHref('http://example.com'), true);
  assert.equal(isSafeExternalHref('javascript:alert(1)'), false);
  assert.equal(isSafeExternalHref('data:text/html,<h1>x</h1>'), false);
});

test('getScoreInterpretation maps exact required ranges', () => {
  assert.equal(getScoreInterpretation(95).label, 'Excellent');
  assert.equal(getScoreInterpretation(90).label, 'Excellent');
  assert.equal(getScoreInterpretation(89).label, 'Good');
  assert.equal(getScoreInterpretation(75).label, 'Good');
  assert.equal(getScoreInterpretation(74).label, 'Needs Improvement');
  assert.equal(getScoreInterpretation(50).label, 'Needs Improvement');
  assert.equal(getScoreInterpretation(49).label, 'Critical');
  assert.equal(getScoreInterpretation(0).label, 'Critical');
});

test('calculateOverallScore applies expected weighted average and clamps range', () => {
  assert.equal(
    calculateOverallScore({ seo: 80, content: 80, technical: 80, aiSearch: 80 }),
    80,
  );
  assert.equal(
    calculateOverallScore({ seo: 120, content: 100, technical: 100, aiSearch: 100 }),
    100,
  );
  assert.equal(
    calculateOverallScore({ seo: 90, content: 70, technical: 60, aiSearch: 50 }),
    Math.round(90 * 0.3 + 70 * 0.25 + 60 * 0.25 + 50 * 0.2),
  );
});

test('calculateChecklistProgress computes accurate completion percentage', () => {
  const items: TechnicalChecklistItem[] = [
    { id: 'a', title: 'A', status: 'Passed', priority: 'High', explanation: '', suggestedFix: '', dataSource: 'verified' },
    { id: 'b', title: 'B', status: 'Critical', priority: 'High', explanation: '', suggestedFix: '', dataSource: 'verified' },
    { id: 'c', title: 'C', status: 'Needs Improvement', priority: 'Medium', explanation: '', suggestedFix: '', dataSource: 'verified' },
    { id: 'd', title: 'D', status: 'Passed', priority: 'Low', explanation: '', suggestedFix: '', dataSource: 'verified' },
  ];
  assert.deepEqual(calculateChecklistProgress(items, {}), { completed: 0, total: 4, percentage: 0 });
  assert.deepEqual(calculateChecklistProgress(items, { a: true, c: true }), { completed: 2, total: 4, percentage: 50 });
  assert.deepEqual(calculateChecklistProgress(items, { a: true, b: true, c: true, d: true }), { completed: 4, total: 4, percentage: 100 });
});

test('filterSeoParameters and filterKeywords apply query and category/status filters', () => {
  const seo: SeoParameter[] = [
    { id: '1', name: 'Title tag', status: 'Passed', importance: 'High', explanation: 'Good length', recommendedSolution: 'Keep', dataSource: 'verified' },
    { id: '2', name: 'Meta description', status: 'Critical', importance: 'High', explanation: 'Missing tag', recommendedSolution: 'Add meta description', dataSource: 'verified' },
  ];
  assert.equal(filterSeoParameters(seo, '', 'All').length, 2);
  assert.equal(filterSeoParameters(seo, '', 'Critical').length, 1);
  assert.equal(filterSeoParameters(seo, 'missing', 'All')[0].id, '2');

  const kws: KeywordSuggestion[] = [
    {
      id: 'k1',
      keyword: 'digital marketing audit',
      searchIntent: 'Commercial',
      category: 'Primary Keywords',
      relevanceScore: 95,
      competitionLevel: 'High',
      suggestedTargetPage: '/',
      contentOpportunity: 'Hero optimization',
      cluster: 'SEO Audit',
      dataSource: 'estimated',
    },
    {
      id: 'k2',
      keyword: 'how to improve AI search visibility',
      searchIntent: 'Informational',
      category: 'Question-Based Keywords',
      relevanceScore: 88,
      competitionLevel: 'Medium',
      suggestedTargetPage: '/blog/geo-guide',
      contentOpportunity: 'Guide article',
      cluster: 'GEO & AEO',
      dataSource: 'estimated',
    },
  ];
  assert.equal(filterKeywords(kws, '', 'Primary Keywords').length, 1);
  assert.equal(filterKeywords(kws, 'visibility', 'All')[0].id, 'k2');
});

test('escapeCsvCell handles commas, quotes, and spreadsheet formula prefixes', () => {
  assert.equal(escapeCsvCell('simple'), 'simple');
  assert.equal(escapeCsvCell('hello, "world"'), '"hello, ""world"""');
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(escapeCsvCell('+cmd'), "'+cmd");
  const csv = buildKeywordsCsv([
    {
      id: '1',
      keyword: 'seo, audit',
      searchIntent: 'Commercial',
      category: 'Primary Keywords',
      relevanceScore: 90,
      competitionLevel: 'Medium',
      suggestedTargetPage: '/',
      contentOpportunity: 'Landing page',
      cluster: 'Audits',
      dataSource: 'estimated',
    },
  ]);
  assert.ok(csv.includes('"seo, audit"'));
});
