import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { AuditReport } from '../shared/types';
import {
  buildChecklistCsv,
  buildKeywordsCsv,
  calculateChecklistProgress,
  formatAuditDate,
  formatDataSourceLabel,
  getScoreInterpretation,
} from '../shared/scoring';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadKeywordsCsv(report: AuditReport): void {
  const csv = buildKeywordsCsv(report.keywords);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `dwd-keywords-${report.domain.replace(/[^a-z0-9.-]/gi, '_')}.csv`);
}

export function downloadChecklistCsv(
  report: AuditReport,
  completedIds: Record<string, boolean>,
): void {
  const csv = buildChecklistCsv(report.technicalChecklist, completedIds);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(
    blob,
    `dwd-technical-checklist-${report.domain.replace(/[^a-z0-9.-]/gi, '_')}.csv`,
  );
}

function getLastTableY(doc: jsPDF, fallbackY: number): number {
  const docWithTable = doc as jsPDF & { lastAutoTable?: { finalY: number } };
  return docWithTable.lastAutoTable?.finalY ?? fallbackY;
}

export function downloadAuditPdf(
  report: AuditReport,
  completedIds: Record<string, boolean>,
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;

  const PURPLE_PRIMARY: [number, number, number] = [75, 8, 74]; // #4B084A
  const PURPLE_DARK: [number, number, number] = [16, 11, 22]; // #100B16
  const PURPLE_LIGHT: [number, number, number] = [246, 232, 255]; // #F6E8FF
  const TEXT_DARK: [number, number, number] = [24, 18, 32];
  const TEXT_MUTED: [number, number, number] = [95, 84, 110];

  const addPageHeaderFooter = (title: string) => {
    doc.setFillColor(...PURPLE_PRIMARY);
    doc.rect(0, 0, pageWidth, 6, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...PURPLE_PRIMARY);
    doc.text('DIGITALLY WELL DONE  |  AI MARKETING AUDIT', margin, 26);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...TEXT_MUTED);
    doc.text(report.domain, pageWidth - margin, 26, { align: 'right' });

    doc.setDrawColor(230, 220, 240);
    doc.line(margin, 34, pageWidth - margin, 34);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(...TEXT_DARK);
    doc.text(title, margin, 62);
  };

  const addFooterOnAllPages = () => {
    const totalPages = doc.getNumberOfPages();
    for (let i = 2; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setDrawColor(230, 220, 240);
      doc.line(margin, pageHeight - 36, pageWidth - margin, pageHeight - 36);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...TEXT_MUTED);
      doc.text(
        `Digitally Well Done (digitallywelldone.com)  ·  ${report.mode === 'demo' ? 'DEMO MODE SAMPLE' : 'Live Audit Report'}`,
        margin,
        pageHeight - 20,
      );
      doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 20, { align: 'right' });
    }
  };

  // =========================================================================
  // 1. COVER PAGE
  // =========================================================================
  doc.setFillColor(...PURPLE_DARK);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');
  doc.setFillColor(...PURPLE_PRIMARY);
  doc.rect(0, 0, 14, pageHeight, 'F');

  doc.setFillColor(104, 18, 102);
  doc.circle(pageWidth - 40, 120, 170, 'F');
  doc.setFillColor(...PURPLE_DARK);
  doc.circle(pageWidth - 20, 140, 118, 'F');

  doc.setTextColor(...PURPLE_LIGHT);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('DIGITALLY WELL DONE', margin + 10, 86);

  doc.setFontSize(34);
  doc.setTextColor(255, 255, 255);
  doc.text('AI Marketing', margin + 10, 195);
  doc.text('Audit Report', margin + 10, 236);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13);
  doc.setTextColor(220, 200, 238);
  doc.text('Comprehensive SEO, Content, Keyword, Technical SEO', margin + 10, 274);
  doc.text('& AI Search Visibility (GEO / AEO) Analysis', margin + 10, 294);

  if (report.mode === 'demo') {
    doc.setFillColor(251, 191, 36);
    doc.roundedRect(margin + 10, 326, 220, 26, 4, 4, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(24, 18, 32);
    doc.text('DEMO MODE  ·  ILLUSTRATIVE SAMPLE', margin + 22, 343);
  }

  // Cover metadata card
  doc.setFillColor(26, 19, 33);
  doc.roundedRect(margin + 10, 410, contentWidth - 10, 150, 8, 8, 'F');
  doc.setDrawColor(95, 45, 98);
  doc.roundedRect(margin + 10, 410, contentWidth - 10, 150, 8, 8, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...PURPLE_LIGHT);
  doc.text('AUDITED WEBSITE', margin + 30, 440);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text(report.normalizedUrl, margin + 30, 462, { maxWidth: contentWidth - 60 });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(200, 185, 220);
  doc.text(`Audit Date: ${formatAuditDate(report.auditedAt)}`, margin + 30, 496);
  doc.text(`Pages Analysed: ${report.pagesAnalysed}`, margin + 30, 515);
  doc.text(`Status: ${report.analysisStatus}`, margin + 30, 534);

  // Overall score callout on cover
  const overallBand = getScoreInterpretation(report.scores.overall);
  doc.setFillColor(...PURPLE_PRIMARY);
  doc.roundedRect(margin + 10, 594, contentWidth - 10, 96, 8, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...PURPLE_LIGHT);
  doc.text('OVERALL DIGITAL MARKETING SCORE', margin + 30, 625);
  doc.setFontSize(36);
  doc.setTextColor(255, 255, 255);
  doc.text(`${report.scores.overall} / 100`, margin + 30, 668);
  doc.setFontSize(14);
  doc.setTextColor(...PURPLE_LIGHT);
  doc.text(overallBand.label, pageWidth - margin - 24, 650, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(175, 160, 195);
  doc.text('Prepared by Digitally Well Done  ·  https://digitallywelldone.com', margin + 10, pageHeight - 52);

  // =========================================================================
  // 2. EXECUTIVE OVERVIEW & SCORES
  // =========================================================================
  doc.addPage();
  addPageHeaderFooter('Executive Summary & Score Breakdown');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(...TEXT_DARK);
  const summaryLines = doc.splitTextToSize(report.executiveSummary, contentWidth);
  doc.text(summaryLines, margin, 88);

  let y = 96 + summaryLines.length * 14;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Category', 'Score', 'Rating', 'Primary Data Source']],
    body: [
      ['Overall Marketing Score', `${report.scores.overall}/100`, getScoreInterpretation(report.scores.overall).label, report.mode === 'demo' ? 'Demo Sample' : 'Weighted Composite'],
      ['SEO Score', `${report.scores.seo}/100`, getScoreInterpretation(report.scores.seo).label, formatDataSourceLabel(report.dataSources.htmlCrawl)],
      ['Content Score', `${report.scores.content}/100`, getScoreInterpretation(report.scores.content).label, formatDataSourceLabel(report.dataSources.aiAnalysis)],
      ['Technical SEO Score', `${report.scores.technical}/100`, getScoreInterpretation(report.scores.technical).label, formatDataSourceLabel(report.dataSources.robotsSitemap)],
      ['AI Search Readiness (GEO/AEO)', `${report.scores.aiSearch}/100`, getScoreInterpretation(report.scores.aiSearch).label, formatDataSourceLabel(report.dataSources.aiAnalysis)],
    ],
    headStyles: { fillColor: PURPLE_PRIMARY, textColor: [255, 255, 255], fontSize: 9.5 },
    bodyStyles: { fontSize: 9.5, textColor: TEXT_DARK },
    alternateRowStyles: { fillColor: [250, 245, 254] },
  });

  y = getLastTableY(doc, y + 140) + 26;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...TEXT_DARK);
  doc.text('Top Priority Issues', margin, y);

  autoTable(doc, {
    startY: y + 10,
    margin: { left: margin, right: margin },
    head: [['Issue', 'Category', 'Severity', 'Summary']],
    body: report.priorityIssues.map((p) => [p.title, p.category, p.severity, p.summary]),
    headStyles: { fillColor: [45, 22, 54], textColor: [255, 255, 255], fontSize: 9 },
    bodyStyles: { fontSize: 8.5, textColor: TEXT_DARK },
    columnStyles: { 0: { cellWidth: 120 }, 1: { cellWidth: 70 }, 2: { cellWidth: 80 } },
  });

  // =========================================================================
  // 3. SEO AUDIT RESULTS
  // =========================================================================
  doc.addPage();
  addPageHeaderFooter('SEO Audit Results');

  autoTable(doc, {
    startY: 82,
    margin: { left: margin, right: margin },
    head: [['Parameter', 'Status', 'Importance', 'Explanation', 'Recommended Solution', 'Source']],
    body: report.seoParameters.map((p) => [
      p.name,
      p.status,
      p.importance,
      p.explanation,
      p.recommendedSolution,
      formatDataSourceLabel(p.dataSource),
    ]),
    headStyles: { fillColor: PURPLE_PRIMARY, textColor: [255, 255, 255], fontSize: 8 },
    bodyStyles: { fontSize: 7.5, textColor: TEXT_DARK, cellPadding: 4 },
    alternateRowStyles: { fillColor: [250, 245, 254] },
    columnStyles: {
      0: { cellWidth: 78 },
      1: { cellWidth: 60 },
      2: { cellWidth: 46 },
      5: { cellWidth: 48 },
    },
  });

  // =========================================================================
  // 4. CONTENT ANALYSIS
  // =========================================================================
  doc.addPage();
  addPageHeaderFooter('Content Analysis & Editorial Strategy');

  autoTable(doc, {
    startY: 82,
    margin: { left: margin, right: margin },
    head: [['Dimension', 'Rating', 'Est. Score', 'Summary']],
    body: report.contentAnalysis.evaluations.map((e) => [
      e.dimension,
      e.rating,
      `${e.score}/100`,
      e.summary,
    ]),
    headStyles: { fillColor: PURPLE_PRIMARY, textColor: [255, 255, 255], fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: TEXT_DARK },
    alternateRowStyles: { fillColor: [250, 245, 254] },
  });

  y = getLastTableY(doc, 260) + 22;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...TEXT_DARK);
  doc.text('5 Content Improvement Recommendations', margin, y);

  autoTable(doc, {
    startY: y + 8,
    margin: { left: margin, right: margin },
    head: [['#', 'Recommendation']],
    body: report.contentAnalysis.fiveImprovements.map((item, i) => [String(i + 1), item]),
    headStyles: { fillColor: [45, 22, 54], textColor: [255, 255, 255], fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: TEXT_DARK },
    columnStyles: { 0: { cellWidth: 26 } },
  });

  y = getLastTableY(doc, y + 120) + 22;
  if (y > pageHeight - 160) {
    doc.addPage();
    addPageHeaderFooter('Content Analysis — Blog & Strategy Ideas');
    y = 82;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...TEXT_DARK);
  doc.text('10 Blog Topic Suggestions', margin, y);

  autoTable(doc, {
    startY: y + 8,
    margin: { left: margin, right: margin },
    head: [['Topic Title', 'Intent', 'Editorial Angle']],
    body: report.contentAnalysis.tenBlogTopics.map((b) => [b.title, b.targetIntent, b.angle]),
    headStyles: { fillColor: PURPLE_PRIMARY, textColor: [255, 255, 255], fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: TEXT_DARK },
  });

  // =========================================================================
  // 5. KEYWORD SUGGESTIONS
  // =========================================================================
  doc.addPage();
  addPageHeaderFooter('Keyword Research Suggestions');

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(...TEXT_MUTED);
  doc.text(
    'Note: Keywords below are AI-generated strategic ideas based on page context. Live search volume and CPC require connected external keyword data.',
    margin,
    80,
    { maxWidth: contentWidth },
  );

  autoTable(doc, {
    startY: 100,
    margin: { left: margin, right: margin },
    head: [['Keyword', 'Category', 'Intent', 'Cluster', 'Rel.', 'Comp.', 'Target Page']],
    body: report.keywords.map((k) => [
      k.keyword,
      k.category.replace(' Keywords', ''),
      k.searchIntent,
      k.cluster,
      `${k.relevanceScore}`,
      k.competitionLevel,
      k.suggestedTargetPage,
    ]),
    headStyles: { fillColor: PURPLE_PRIMARY, textColor: [255, 255, 255], fontSize: 7.8 },
    bodyStyles: { fontSize: 7.5, textColor: TEXT_DARK, cellPadding: 4 },
    alternateRowStyles: { fillColor: [250, 245, 254] },
  });

  // =========================================================================
  // 6. TECHNICAL SEO CHECKLIST
  // =========================================================================
  doc.addPage();
  const progress = calculateChecklistProgress(report.technicalChecklist, completedIds);
  addPageHeaderFooter(`Technical SEO Checklist (${progress.percentage}% Completed)`);

  autoTable(doc, {
    startY: 82,
    margin: { left: margin, right: margin },
    head: [['Task', 'Done', 'Status', 'Priority', 'Observed', 'Suggested Fix']],
    body: report.technicalChecklist.map((item) => [
      item.title,
      completedIds[item.id] ? 'Yes' : 'No',
      item.status,
      item.priority,
      item.observedValue || formatDataSourceLabel(item.dataSource),
      item.suggestedFix,
    ]),
    headStyles: { fillColor: PURPLE_PRIMARY, textColor: [255, 255, 255], fontSize: 8 },
    bodyStyles: { fontSize: 7.5, textColor: TEXT_DARK, cellPadding: 4 },
    alternateRowStyles: { fillColor: [250, 245, 254] },
    columnStyles: { 1: { cellWidth: 34 }, 2: { cellWidth: 60 }, 3: { cellWidth: 42 } },
  });

  // =========================================================================
  // 7. AI SEARCH OPTIMISATION (GEO + AEO)
  // =========================================================================
  doc.addPage();
  addPageHeaderFooter(`AI Search Optimisation — GEO & AEO (${report.aiSearch.readinessScore}/100)`);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(...TEXT_MUTED);
  const noticeLines = doc.splitTextToSize(report.aiSearch.dataSourceNotice, contentWidth);
  doc.text(noticeLines, margin, 80);

  autoTable(doc, {
    startY: 86 + noticeLines.length * 11,
    margin: { left: margin, right: margin },
    head: [['Dimension', 'Status', 'Assessment']],
    body: report.aiSearch.dimensions.map((d) => [d.name, d.status, d.summary]),
    headStyles: { fillColor: PURPLE_PRIMARY, textColor: [255, 255, 255], fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: TEXT_DARK },
  });

  y = getLastTableY(doc, 320) + 22;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...TEXT_DARK);
  doc.text('GEO & AEO Action Recommendations', margin, y);

  autoTable(doc, {
    startY: y + 8,
    margin: { left: margin, right: margin },
    head: [['Type', 'Recommendation']],
    body: [
      ...report.aiSearch.geoRecommendations.map((r) => ['GEO', r]),
      ...report.aiSearch.aeoRecommendations.map((r) => ['AEO', r]),
    ],
    headStyles: { fillColor: [45, 22, 54], textColor: [255, 255, 255], fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: TEXT_DARK },
    columnStyles: { 0: { cellWidth: 42 } },
  });

  // =========================================================================
  // 8. ACTION PLAN & FINAL SUMMARY
  // =========================================================================
  doc.addPage();
  addPageHeaderFooter('Prioritised Action Plan & Final Summary');

  autoTable(doc, {
    startY: 82,
    margin: { left: margin, right: margin },
    head: [['Priority', 'Identified Issue', 'Recommended Action', 'Expected Benefit', 'Difficulty']],
    body: report.recommendations.map((rec) => [
      rec.priority.replace(' Priority', ''),
      rec.identifiedIssue,
      rec.recommendedAction,
      rec.expectedBenefit,
      rec.implementationDifficulty,
    ]),
    headStyles: { fillColor: PURPLE_PRIMARY, textColor: [255, 255, 255], fontSize: 8 },
    bodyStyles: { fontSize: 7.5, textColor: TEXT_DARK, cellPadding: 4 },
    alternateRowStyles: { fillColor: [250, 245, 254] },
    columnStyles: { 0: { cellWidth: 44 }, 4: { cellWidth: 48 } },
  });

  y = getLastTableY(doc, 380) + 28;
  if (y > pageHeight - 160) {
    doc.addPage();
    addPageHeaderFooter('Final Summary & Methodology Notes');
    y = 84;
  }

  doc.setFillColor(...PURPLE_LIGHT);
  doc.roundedRect(margin, y, contentWidth, 118, 6, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...PURPLE_PRIMARY);
  doc.text('Final Summary & Data Limitations', margin + 16, y + 24);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(...TEXT_DARK);
  const limText = report.limitations.map((l) => `• ${l}`).join('\n');
  const limLines = doc.splitTextToSize(limText, contentWidth - 32);
  doc.text(limLines, margin + 16, y + 42);

  addFooterOnAllPages();
  doc.save(`DWD-AI-Marketing-Audit-${report.domain.replace(/[^a-z0-9.-]/gi, '_')}.pdf`);
}
