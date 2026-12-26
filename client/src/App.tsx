import { useCallback, useEffect, useState } from 'react';
import {
  FileSearch,
  FolderOpen,
  Menu,
  Shield,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  createManualCase,
  generateReport,
  getCaseDetail,
  getHealth,
  getReportDownloadUrl,
  listCases,
  uploadEmail,
} from './api/client';
import type { AnalysisPayload, CaseSummary, HealthResponse } from './types/tracex';
import { UploadView } from './components/UploadView';
import { CasesView } from './components/CasesView';
import { CaseWorkspace } from './components/CaseWorkspace';

type View = 'upload' | 'cases' | 'case';

interface ActiveCaseState {
  caseId: string;
  title: string;
  analysis: Partial<AnalysisPayload>;
}

export function App() {
  const [view, setView] = useState<View>('upload');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState(false);

  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [casesLoading, setCasesLoading] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [activeCase, setActiveCase] = useState<ActiveCaseState | null>(null);
  const [reportReadyMap, setReportReadyMap] = useState<Record<string, boolean>>({});
  const [reportGenerating, setReportGenerating] = useState(false);
  const [reportMessage, setReportMessage] = useState<string | null>(null);

  const [toast, setToast] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const showToast = useCallback((type: 'error' | 'success', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  }, []);

  const refreshCases = useCallback(async () => {
    setCasesLoading(true);
    try {
      const data = await listCases(100);
      setCases(data);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to load cases');
    } finally {
      setCasesLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    getHealth()
      .then((res) => {
        setHealth(res);
        setHealthError(false);
      })
      .catch(() => setHealthError(true));
    void refreshCases();
  }, [refreshCases]);

  const handleUpload = async (file: File) => {
    setUploading(true);
    setUploadError(null);
    setReportMessage(null);
    try {
      const result = await uploadEmail(file);
      setActiveCase({
        caseId: result.case_id,
        title: result.email?.subject || file.name,
        analysis: {
          source_filename: result.filename,
          email: result.email,
          header_forensics: result.header_forensics,
          authentication: result.authentication,
          threat_analysis: result.threat_analysis,
          risk: result.risk,
          ai_analysis: result.ai_analysis,
          intelligence: result.intelligence,
          relay_trace: result.relay_trace,
          correlation: result.correlation,
          forensic_graph: result.forensic_graph,
        },
      });
      setView('case');
      showToast('success', `Analyzed ${file.name} → ${result.case_id}`);
      void refreshCases();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Email analysis failed.';
      setUploadError(message);
      showToast('error', message);
    } finally {
      setUploading(false);
    }
  };

  const handleOpenCase = async (caseId: string) => {
    setReportMessage(null);
    try {
      const detail = await getCaseDetail(caseId);
      setActiveCase({
        caseId: detail.case_id,
        title: detail.title,
        analysis: detail.analysis || {},
      });
      setView('case');
      setSidebarOpen(false);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to open case.');
    }
  };

  const handleCreateCase = async (title: string) => {
    try {
      const created = await createManualCase(title);
      await refreshCases();
      showToast('success', `Created case ${created.case_id}`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to create case.');
    }
  };

  const handleGenerateReport = async () => {
    if (!activeCase) return;
    setReportGenerating(true);
    setReportMessage(null);
    try {
      const res = await generateReport(activeCase.caseId);
      setReportReadyMap((prev) => ({ ...prev, [activeCase.caseId]: true }));
      setReportMessage(res.message);
      showToast('success', `PDF generated for ${activeCase.caseId}`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to generate report.');
    } finally {
      setReportGenerating(false);
    }
  };

  const handleDownloadReport = () => {
    if (!activeCase) return;
    const url = getReportDownloadUrl(activeCase.caseId);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeCase.caseId}_forensic_report.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const navItems: Array<{
    id: View;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    disabled?: boolean;
    badge?: string;
  }> = [
    { id: 'upload', label: 'Investigate', icon: UploadCloud },
    {
      id: 'case',
      label: 'Active Case',
      icon: FileSearch,
      disabled: !activeCase,
      badge: activeCase?.caseId,
    },
    {
      id: 'cases',
      label: 'Case History',
      icon: FolderOpen,
      badge: cases.length > 0 ? String(cases.length) : undefined,
    },
  ];

  return (
    <div className="flex min-h-screen text-slate-100">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-800/80 bg-[#080d17] transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-5">
          <button
            type="button"
            onClick={() => {
              setView('upload');
              setSidebarOpen(false);
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/15 text-cyan-400">
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight text-slate-50">TraceX</p>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">
                Email Forensics
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={item.disabled}
                onClick={() => {
                  setView(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-cyan-500/15 text-cyan-300 ring-1 ring-inset ring-cyan-500/30'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                } ${item.disabled ? 'cursor-not-allowed opacity-40' : ''}`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.badge && (
                  <span className="rounded bg-slate-800/90 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* System Status Footer */}
        <div className="border-t border-slate-800/80 p-4">
          <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                API Engine
              </span>
              <span
                className={`inline-flex items-center gap-1.5 font-mono text-[10px] font-medium ${
                  healthError
                    ? 'text-rose-400'
                    : health
                      ? 'text-emerald-400'
                      : 'text-slate-400'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    healthError
                      ? 'bg-rose-400'
                      : health
                        ? 'bg-emerald-400'
                        : 'bg-slate-500'
                  }`}
                />
                {healthError ? 'Offline' : health ? 'Online' : 'Checking…'}
              </span>
            </div>
            {health && (
              <div className="mt-2 space-y-1 font-mono text-[10px] text-slate-400">
                <div className="flex justify-between">
                  <span className="text-slate-500">Version</span>
                  <span>v{health.version}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Storage</span>
                  <span className="text-cyan-400">{health.storage_mode || 'unknown'}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-800/80 bg-[#06090f]/85 px-4 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-800 p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 font-mono text-xs text-slate-400">
              <span>TraceX</span>
              <span className="text-slate-600">/</span>
              <span className="text-slate-100">
                {view === 'upload'
                  ? 'Investigate'
                  : view === 'cases'
                    ? 'Case History'
                    : activeCase?.caseId || 'Case'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setUploadError(null);
              setView('upload');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400"
          >
            <UploadCloud className="h-3.5 w-3.5" />
            New Scan
          </button>
        </header>

        {/* Active View */}
        <main className="flex-1 p-4 md:p-6 lg:p-8">
          {view === 'upload' && (
            <UploadView
              cases={cases}
              onUpload={handleUpload}
              onOpenCase={handleOpenCase}
              onViewAllCases={() => {
                setView('cases');
                void refreshCases();
              }}
              uploading={uploading}
              error={uploadError}
            />
          )}

          {view === 'cases' && (
            <CasesView
              cases={cases}
              loading={casesLoading}
              onRefresh={() => void refreshCases()}
              onOpenCase={handleOpenCase}
              onCreateCase={handleCreateCase}
            />
          )}

          {view === 'case' && activeCase && (
            <CaseWorkspace
              caseId={activeCase.caseId}
              title={activeCase.title}
              analysis={activeCase.analysis}
              reportReady={Boolean(reportReadyMap[activeCase.caseId])}
              reportGenerating={reportGenerating}
              reportMessage={reportMessage}
              onGenerateReport={handleGenerateReport}
              onDownloadReport={handleDownloadReport}
              onBack={() => setView('cases')}
            />
          )}
        </main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50">
          <div
            className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium shadow-xl backdrop-blur-md ${
              toast.type === 'error'
                ? 'border-rose-500/40 bg-rose-950/90 text-rose-200'
                : 'border-emerald-500/40 bg-emerald-950/90 text-emerald-200'
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="ml-1 opacity-70 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
