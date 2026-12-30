import { useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  Cpu,
  Download,
  FileText,
  History,
  KeyRound,
  LayoutDashboard,
  Lightbulb,
  Menu,
  Printer,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { AuditReport, DashboardTab } from '../shared/types';
import { downloadAuditPdf } from '../utils/exportReport';
import { DataSourceText } from './StatusText';

interface DashboardLayoutProps {
  report: AuditReport;
  activeTab: DashboardTab;
  completedIds: Record<string, boolean>;
  historyCount: number;
  onSelectTab: (tab: DashboardTab) => void;
  onBackHome: () => void;
  onRerunAudit: (url: string) => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: DashboardTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'seo', label: 'SEO Audit', icon: Search },
  { id: 'content', label: 'Content Analysis', icon: FileText },
  { id: 'keywords', label: 'Keyword Research', icon: KeyRound },
  { id: 'technical', label: 'Technical Checklist', icon: SlidersHorizontal },
  { id: 'ai-search', label: 'AI Search (GEO/AEO)', icon: Cpu },
  { id: 'recommendations', label: 'Action Plan', icon: Lightbulb },
  { id: 'history', label: 'Audit History', icon: History },
];

export function DashboardLayout({
  report,
  activeTab,
  completedIds,
  historyCount,
  onSelectTab,
  onBackHome,
  onRerunAudit,
  children,
}: DashboardLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleTabSelect = (tab: DashboardTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDownloadPdf = () => {
    downloadAuditPdf(report, completedIds);
  };

  const handlePrint = () => {
    window.print();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-white/10">
        <button
          type="button"
          onClick={onBackHome}
          className="font-display text-lg font-bold tracking-tight text-white hover:text-[#E9D5FF] transition-colors cursor-pointer text-left"
        >
          Digitally Well Done
        </button>
        <p className="mt-0.5 text-xs text-[#A996BA]">DWD AI Marketing Auditor</p>
      </div>

      <nav aria-label="Audit report sections" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleTabSelect(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#4B084A] text-white'
                  : 'text-[#CBBAD9] hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
              {item.id === 'history' && historyCount > 0 && (
                <span className="ml-auto font-mono text-xs text-[#E9D5FF] tabular-nums">
                  {historyCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-2.5">
        <button
          type="button"
          onClick={onBackHome}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-white/15 text-xs font-medium text-[#E9D5FF] hover:bg-white/5 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Audit Another Website
        </button>
        <p className="text-[11px] text-[#8E7CA0] text-center">
          digitallywelldone.com
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#100B16] text-white flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#140E1C] border-r border-white/10 no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Dashboard navigation"
        >
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-[#140E1C] border-r border-white/15 h-full z-10">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-4 right-4 p-2 rounded-lg text-[#C7B8D6] hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Action Bar */}
        <header className="sticky top-0 z-30 border-b border-white/10 bg-[#100B16]/90 backdrop-blur-md no-print">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 rounded-lg text-[#D8C7E8] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold text-sm text-white truncate">{report.domain}</span>
                  <span className="text-[#8E7CA0] hidden sm:inline" aria-hidden="true">·</span>
                  <span className="hidden sm:inline">
                    <DataSourceText source={report.mode === 'demo' ? 'demo' : 'verified'} />
                  </span>
                </div>
                <p className="text-[11px] text-[#A996BA] truncate sm:hidden">
                  {report.mode === 'demo' ? 'Demo Mode Sample' : 'Live Audit Report'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onRerunAudit(report.normalizedUrl)}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 text-xs font-medium text-[#E9D5FF] hover:bg-white/5 transition-colors whitespace-nowrap cursor-pointer"
                title="Re-run live website audit"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                Re-run Audit
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 text-xs font-medium text-[#E9D5FF] hover:bg-white/5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                Print
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="dwd-gradient-btn inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-lg text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Download Complete Audit Report</span>
                <span className="sm:hidden">PDF Report</span>
              </button>
            </div>
          </div>
        </header>

        {/* Demo Mode Transparency Banner */}
        {report.mode === 'demo' && (
          <div className="bg-amber-400/10 border-b border-amber-300/20 no-print">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-100">
              <p>
                <strong>Demo Mode Active:</strong> Showing an illustrative sample report for
                digitallywelldone.com — no live crawl was run for these figures.
              </p>
              <button
                type="button"
                onClick={onBackHome}
                className="text-amber-200 hover:text-white font-semibold underline underline-offset-4 whitespace-nowrap self-start sm:self-auto cursor-pointer"
              >
                Run a Live Audit
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
