import { useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  FileSearch,
  GitBranch,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import type { CaseSummary } from '../types/tracex';
import { formatDate } from '../lib/format';
import { RiskBadge } from './Badges';

interface UploadViewProps {
  cases: CaseSummary[];
  onUpload: (file: File) => Promise<void>;
  onOpenCase: (caseId: string) => void;
  onViewAllCases: () => void;
  uploading: boolean;
  error: string | null;
}

const PIPELINE_STEPS = [
  { label: 'Parse .EML', desc: 'Headers, MIME, URLs, attachments', icon: FileSearch },
  { label: 'Auth Checks', desc: 'SPF, DKIM & DMARC verification', icon: ShieldCheck },
  { label: 'Threat + AI', desc: 'Phishing, BEC, TF-IDF model', icon: Cpu },
  { label: 'Risk & IOCs', desc: 'Explainable scoring + enrichment', icon: Activity },
  { label: 'Relay Graph', desc: 'Hop trace & entity correlation', icon: GitBranch },
];

export function UploadView({
  cases,
  onUpload,
  onOpenCase,
  onViewAllCases,
  uploading,
  error,
}: UploadViewProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const criticalOrHigh = cases.filter((c) => {
    const level = (c.risk_level || '').toUpperCase();
    return level === 'CRITICAL' || level === 'HIGH';
  }).length;

  const avgScore =
    cases.length > 0
      ? Math.round(cases.reduce((acc, c) => acc + (c.risk_score || 0), 0) / cases.length)
      : 0;

  const handleFile = async (file?: File | null) => {
    if (!file) return;
    setLocalError(null);
    if (!file.name.toLowerCase().endsWith('.eml')) {
      setLocalError('Only .eml email files are supported.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setLocalError('File exceeds the 10 MB upload limit.');
      return;
    }
    await onUpload(file);
  };

  const displayError = localError || error;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Hero heading */}
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan-400">
            Email Forensic Intake
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-50 md:text-3xl">
            Investigate a Suspicious Email
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
            Upload a raw <code className="rounded bg-slate-800/80 px-1.5 py-0.5 font-mono text-xs text-cyan-300">.eml</code> message to run header forensics, SPF/DKIM/DMARC verification, phishing &amp; BEC detection, ML scoring, relay tracing, and interactive graph correlation.
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="surface-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Investigations</span>
            <FileSearch className="h-4 w-4 text-cyan-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-50">{cases.length}</p>
        </div>
        <div className="surface-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>High / Critical Threats</span>
            <ShieldAlert className="h-4 w-4 text-rose-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-rose-400">{criticalOrHigh}</p>
        </div>
        <div className="surface-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Average Risk Score</span>
            <Activity className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-50">
            {avgScore}
            <span className="ml-1 text-sm font-normal text-slate-500">/ 100</span>
          </p>
        </div>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          const dropped = e.dataTransfer.files?.[0];
          void handleFile(dropped);
        }}
        onClick={() => !uploading && inputRef.current?.click()}
        className={`group relative cursor-pointer overflow-hidden rounded-2xl border border-dashed p-10 text-center transition md:p-14 ${
          dragActive
            ? 'border-cyan-400 bg-cyan-500/10'
            : 'border-slate-700/80 bg-[#0c121e]/90 hover:border-cyan-500/50 hover:bg-[#0f1728]'
        } ${uploading ? 'pointer-events-none opacity-90' : ''}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".eml"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            void handleFile(file);
          }}
        />

        <div className="mx-auto flex max-w-md flex-col items-center">
          <div
            className={`flex h-14 w-14 items-center justify-center rounded-2xl border transition ${
              dragActive
                ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-300'
                : 'border-slate-700 bg-slate-900 text-cyan-400 group-hover:border-cyan-500/40'
            }`}
          >
            {uploading ? (
              <Loader2 className="h-7 w-7 animate-spin" />
            ) : (
              <UploadCloud className="h-7 w-7" />
            )}
          </div>

          {uploading ? (
            <>
              <h2 className="mt-5 text-lg font-semibold text-slate-50">
                Running Forensic Analysis Pipeline…
              </h2>
              <p className="mt-1.5 text-xs text-slate-400">
                Parsing headers, checking authentication, running ML phishing classifier, extracting IOCs, and building correlation graph.
              </p>
            </>
          ) : (
            <>
              <h2 className="mt-5 text-lg font-semibold text-slate-50">
                Drop your <span className="font-mono text-cyan-400">.eml</span> file here
              </h2>
              <p className="mt-1.5 text-sm text-slate-400">
                or click to browse from disk · max 10 MB
              </p>
              <span className="mt-5 inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition group-hover:bg-cyan-400">
                Select Email File
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </>
          )}
        </div>
      </div>

      {displayError && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{displayError}</span>
        </div>
      )}

      {/* Pipeline overview */}
      <div className="surface-card rounded-xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
            Automated Analysis Pipeline
          </h3>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            5 Engines Ready
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {PIPELINE_STEPS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div
                key={step.label}
                className="rounded-lg border border-slate-800/80 bg-slate-900/50 p-3"
              >
                <div className="flex items-center justify-between">
                  <Icon className="h-4 w-4 text-cyan-400" />
                  <span className="font-mono text-[10px] text-slate-500">0{idx + 1}</span>
                </div>
                <p className="mt-2 text-xs font-semibold text-slate-100">{step.label}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent cases */}
      <div className="surface-card rounded-xl p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
            Recent Investigations
          </h3>
          {cases.length > 0 && (
            <button
              type="button"
              onClick={onViewAllCases}
              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 transition hover:text-cyan-300"
            >
              View all ({cases.length})
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {cases.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No investigations yet. Upload an <code className="font-mono text-slate-400">.eml</code> file above to create your first case.
          </p>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {cases.slice(0, 5).map((item) => (
              <button
                key={item.case_id}
                type="button"
                onClick={() => onOpenCase(item.case_id)}
                className="flex w-full items-center justify-between gap-4 py-3 text-left transition hover:bg-slate-900/60 md:px-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-medium text-cyan-400">
                      {item.case_id}
                    </span>
                    <span className="truncate text-sm font-medium text-slate-100">
                      {item.title}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                    {formatDate(item.created_at)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <RiskBadge level={item.risk_level} score={item.risk_score} />
                  <ArrowRight className="h-4 w-4 text-slate-600" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
