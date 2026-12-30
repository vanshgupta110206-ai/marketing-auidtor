import { useEffect, useRef, useState } from 'react';
import type {
  AuditProgressStage,
  AuditReport,
  AuditSseEvent,
  DashboardTab,
} from './shared/types';
import { DEMO_AUDIT_REPORT } from './data/demoAudit';
import {
  clearAuditHistory,
  deleteAuditFromHistory,
  loadAuditHistory,
  loadChecklistState,
  saveAuditToHistory,
  saveChecklistState,
} from './utils/storage';
import { LandingPage } from './components/LandingPage';
import { AuditProgressView } from './components/AuditProgressView';
import { DashboardLayout } from './components/DashboardLayout';
import { DashboardOverview } from './components/DashboardOverview';
import { SeoAuditModule } from './components/SeoAuditModule';
import { ContentAnalysisModule } from './components/ContentAnalysisModule';
import { KeywordResearchModule } from './components/KeywordResearchModule';
import { TechnicalChecklistModule } from './components/TechnicalChecklistModule';
import { AiSearchModule } from './components/AiSearchModule';
import { RecommendationsModule } from './components/RecommendationsModule';
import { HistoryAndIntegrations } from './components/HistoryAndIntegrations';

type AppView = 'landing' | 'analyzing' | 'dashboard';

const INITIAL_STAGES: AuditProgressStage[] = [
  { id: 'scan', label: 'Scanning website structure & extracting HTML signals', status: 'pending' },
  { id: 'technical', label: 'Checking robots.txt, XML sitemap & sample internal links', status: 'pending' },
  { id: 'performance', label: 'Checking PageSpeed Insights lab metrics', status: 'pending' },
  { id: 'ai', label: 'Analysing SEO, content, keywords & AI search readiness (GEO/AEO)', status: 'pending' },
  { id: 'report', label: 'Generating final audit report & dashboard scores', status: 'pending' },
];

export default function App() {
  const [view, setView] = useState<AppView>('landing');
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [targetUrl, setTargetUrl] = useState('');
  const [stages, setStages] = useState<AuditProgressStage[]>(INITIAL_STAGES);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [history, setHistory] = useState<AuditReport[]>([]);
  const [activeReport, setActiveReport] = useState<AuditReport>(DEMO_AUDIT_REPORT);
  const [completedIds, setCompletedIds] = useState<Record<string, boolean>>({});
  const abortRef = useRef<AbortController | null>(null);

  // Load saved browser audit history on mount
  useEffect(() => {
    const saved = loadAuditHistory();
    setHistory(saved);

    // Optional direct jump to sample dashboard via ?autostart=1
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const target = saved[0] || DEMO_AUDIT_REPORT;
      setActiveReport(target);
      setCompletedIds(loadChecklistState(target.id));
      setView('dashboard');
    }
  }, []);

  // Clean up any in-flight SSE stream on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const openReport = (report: AuditReport, tab: DashboardTab = 'overview', persist = false) => {
    if (persist) {
      const nextHistory = saveAuditToHistory(report);
      setHistory(nextHistory);
    }
    setActiveReport(report);
    setCompletedIds(loadChecklistState(report.id));
    setActiveTab(tab);
    setView('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const runLiveAudit = async (normalizedUrl: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setTargetUrl(normalizedUrl);
    setAuditError(null);
    setStages(INITIAL_STAGES.map((s) => ({ ...s, status: 'pending', detail: undefined })));
    setView('analyzing');

    try {
      const response = await fetch('/api/audit/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: normalizedUrl }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let errorMsg = `Audit failed with status ${response.status}.`;
        try {
          const json = (await response.json()) as { error?: string };
          if (json?.error) errorMsg = json.error;
        } catch {
          // ignore
        }
        setAuditError(errorMsg);
        setStages((prev) =>
          prev.map((s, idx) => (idx === 0 ? { ...s, status: 'error', detail: errorMsg } : s)),
        );
        return;
      }

      if (!response.body) {
        throw new Error('The server did not return a readable audit stream.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const chunks = buffer.split('\n\n');
        buffer = chunks.pop() || '';

        for (const chunk of chunks) {
          const line = chunk
            .split('\n')
            .find((l) => l.startsWith('data:'));
          if (!line) continue;

          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;

          let event: AuditSseEvent;
          try {
            event = JSON.parse(jsonStr) as AuditSseEvent;
          } catch {
            continue;
          }

          if (event.type === 'stage') {
            setStages((prev) =>
              prev.map((s) =>
                s.id === event.stageId
                  ? { ...s, status: event.status, detail: event.detail }
                  : s,
              ),
            );
          } else if (event.type === 'complete') {
            openReport(event.report, 'overview', true);
            return;
          } else if (event.type === 'error') {
            setAuditError(event.message);
            setStages((prev) =>
              prev.map((s) =>
                s.status === 'active' ? { ...s, status: 'error', detail: event.message } : s,
              ),
            );
            return;
          }
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      const msg =
        err instanceof Error
          ? err.message
          : 'A network error interrupted the audit. Please try again.';
      setAuditError(msg);
      setStages((prev) =>
        prev.map((s) => (s.status === 'active' ? { ...s, status: 'error', detail: msg } : s)),
      );
    }
  };

  const handleToggleChecklist = (itemId: string) => {
    setCompletedIds((prev) => {
      const next = { ...prev, [itemId]: !prev[itemId] };
      saveChecklistState(activeReport.id, next);
      return next;
    });
  };

  const handleCancelAudit = () => {
    abortRef.current?.abort();
    setView('landing');
  };

  const handleOpenSample = () => {
    openReport(DEMO_AUDIT_REPORT, 'overview', true);
  };

  const handleOpenHistory = () => {
    const context = history[0] || DEMO_AUDIT_REPORT;
    openReport(context, 'history', false);
  };

  const handleDeleteAudit = (id: string) => {
    const updated = deleteAuditFromHistory(id);
    setHistory(updated);
  };

  const handleClearHistory = () => {
    clearAuditHistory();
    setHistory([]);
  };

  if (view === 'landing') {
    return (
      <LandingPage
        initialUrl={targetUrl}
        historyCount={history.length}
        onStartAudit={runLiveAudit}
        onOpenSampleAudit={handleOpenSample}
        onOpenHistory={handleOpenHistory}
      />
    );
  }

  if (view === 'analyzing') {
    return (
      <AuditProgressView
        targetUrl={targetUrl}
        stages={stages}
        errorMessage={auditError}
        onCancel={handleCancelAudit}
        onRetry={() => runLiveAudit(targetUrl)}
        onOpenSample={handleOpenSample}
      />
    );
  }

  return (
    <DashboardLayout
      report={activeReport}
      activeTab={activeTab}
      completedIds={completedIds}
      historyCount={history.length}
      onSelectTab={setActiveTab}
      onBackHome={() => setView('landing')}
      onRerunAudit={runLiveAudit}
    >
      {activeTab === 'overview' && (
        <DashboardOverview report={activeReport} onNavigate={setActiveTab} />
      )}
      {activeTab === 'seo' && <SeoAuditModule report={activeReport} />}
      {activeTab === 'content' && <ContentAnalysisModule report={activeReport} />}
      {activeTab === 'keywords' && <KeywordResearchModule report={activeReport} />}
      {activeTab === 'technical' && (
        <TechnicalChecklistModule
          report={activeReport}
          completedIds={completedIds}
          onToggleItem={handleToggleChecklist}
        />
      )}
      {activeTab === 'ai-search' && <AiSearchModule report={activeReport} />}
      {activeTab === 'recommendations' && <RecommendationsModule report={activeReport} />}
      {activeTab === 'history' && (
        <HistoryAndIntegrations
          history={history}
          activeAuditId={activeReport.id}
          onSelectAudit={(report) => openReport(report, 'overview', false)}
          onRerunUrl={runLiveAudit}
          onDeleteAudit={handleDeleteAudit}
          onClearAll={handleClearHistory}
        />
      )}
    </DashboardLayout>
  );
}
