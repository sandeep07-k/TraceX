import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Download,
  FileText,
  GitBranch,
  Globe,
  Link2,
  Loader2,
  Mail,
  Network,
  Paperclip,
  Route,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AnalysisPayload, IOC } from '../types/tracex';
import { formatBytes, formatDate, formatLabel, percent, riskColor } from '../lib/format';
import { AuthBadge, CopyButton, RiskBadge, SeverityBadge } from './Badges';
import { ForensicGraphView } from './ForensicGraphView';
import { RiskGauge } from './RiskGauge';

interface CaseWorkspaceProps {
  caseId: string;
  title: string;
  analysis: Partial<AnalysisPayload>;
  reportReady: boolean;
  reportGenerating: boolean;
  reportMessage: string | null;
  onGenerateReport: () => Promise<void>;
  onDownloadReport: () => void;
  onBack: () => void;
}

type TabId = 'overview' | 'forensics' | 'threats' | 'graph' | 'report';

const TABS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: ShieldAlert },
  { id: 'forensics', label: 'Headers & Relay', icon: Route },
  { id: 'threats', label: 'Threats & IOCs', icon: Globe },
  { id: 'graph', label: 'Forensic Graph', icon: GitBranch },
  { id: 'report', label: 'Report', icon: FileText },
];

export function CaseWorkspace({
  caseId,
  title,
  analysis,
  reportReady,
  reportGenerating,
  reportMessage,
  onGenerateReport,
  onDownloadReport,
  onBack,
}: CaseWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [expandedHop, setExpandedHop] = useState<number | null>(null);
  const [bodyMode, setBodyMode] = useState<'text' | 'html'>('text');
  const [iocFilter, setIocFilter] = useState<'ALL' | 'IP' | 'DOMAIN' | 'URL' | 'HASH'>('ALL');
  const [iocQuery, setIocQuery] = useState('');

  const hasAnalysis = Boolean(analysis && analysis.email && analysis.risk);

  const email = analysis.email;
  const header = analysis.header_forensics;
  const auth = analysis.authentication;
  const threat = analysis.threat_analysis;
  const risk = analysis.risk;
  const ai = analysis.ai_analysis;
  const intel = analysis.intelligence;
  const relay = analysis.relay_trace;
  const correlation = analysis.correlation;
  const graph = analysis.forensic_graph;

  const riskBreakdownData = useMemo(() => {
    if (!risk?.components) return [];
    return Object.entries(risk.components).map(([key, value]) => ({
      name: formatLabel(key),
      value,
      fill: value >= 15 ? '#f43f5e' : value >= 8 ? '#f59e0b' : value > 0 ? '#22d3ee' : '#334155',
    }));
  }, [risk]);

  const filteredIocs = useMemo(() => {
    const all: IOC[] = intel?.iocs?.all ?? [];
    return all.filter((ioc) => {
      if (iocFilter !== 'ALL' && ioc.type.toUpperCase() !== iocFilter) return false;
      if (!iocQuery.trim()) return true;
      const q = iocQuery.toLowerCase();
      return ioc.value.toLowerCase().includes(q) || ioc.source.toLowerCase().includes(q);
    });
  }, [intel, iocFilter, iocQuery]);

  if (!hasAnalysis) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-slate-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to cases
        </button>
        <div className="surface-card rounded-2xl p-10 text-center">
          <p className="font-mono text-xs text-cyan-400">{caseId}</p>
          <h1 className="mt-1 text-xl font-semibold text-slate-100">{title}</h1>
          <p className="mt-3 text-sm text-slate-400">
            This case was created manually and does not have an analyzed <code className="font-mono text-cyan-300">.eml</code> payload attached yet.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* Header banner */}
      <div className="surface-card rounded-2xl p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900/70 px-2 py-1 text-[11px] text-slate-400 transition hover:text-slate-100"
              >
                <ArrowLeft className="h-3 w-3" />
                Back
              </button>
              <span className="font-mono text-xs font-semibold text-cyan-400">{caseId}</span>
              <CopyButton value={caseId} />
              <RiskBadge level={risk?.level} score={risk?.score} />
            </div>
            <h1 className="truncate text-xl font-semibold tracking-tight text-slate-50 md:text-2xl">
              {email?.subject || title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-slate-500" />
                {email?.sender || email?.sender_email || 'Unknown sender'}
              </span>
              {analysis.source_filename && (
                <span className="text-slate-500">file: {analysis.source_filename}</span>
              )}
              {email?.date && <span className="text-slate-500">{formatDate(email.date)}</span>}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onGenerateReport}
              disabled={reportGenerating}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-100 transition hover:border-cyan-500/50 hover:text-cyan-300 disabled:opacity-50"
            >
              {reportGenerating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileText className="h-3.5 w-3.5" />
              )}
              {reportReady ? 'Regenerate PDF' : 'Generate PDF'}
            </button>
            {reportReady && (
              <button
                type="button"
                onClick={onDownloadReport}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400"
              >
                <Download className="h-3.5 w-3.5" />
                Download PDF
              </button>
            )}
          </div>
        </div>

        {/* Navigation tabs */}
        <div className="mt-5 flex gap-1 overflow-x-auto border-t border-slate-800/80 pt-3">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                  active
                    ? 'bg-cyan-500/15 text-cyan-300 ring-1 ring-inset ring-cyan-500/35'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Risk Score Gauge */}
            <div className="surface-card flex flex-col items-center justify-center rounded-xl p-6 lg:col-span-4">
              <p className="mb-2 self-start text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                Composite Risk Score
              </p>
              <RiskGauge score={risk?.score ?? 0} level={risk?.level ?? 'UNKNOWN'} />
              <div className="mt-3 grid w-full grid-cols-3 gap-2 border-t border-slate-800/80 pt-3 text-center">
                <div>
                  <p className="font-mono text-sm font-semibold text-slate-100">
                    {risk?.evidence_count ?? 0}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">Signals</p>
                </div>
                <div>
                  <p className="font-mono text-sm font-semibold text-slate-100">
                    {intel?.iocs?.total ?? 0}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">IOCs</p>
                </div>
                <div>
                  <p className="font-mono text-sm font-semibold text-slate-100">
                    {relay?.hop_count ?? 0}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">Hops</p>
                </div>
              </div>
            </div>

            {/* Risk Breakdown Chart */}
            <div className="surface-card rounded-xl p-5 lg:col-span-8">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Risk Score Contribution Breakdown
                </h2>
                <span className="font-mono text-[11px] text-slate-500">
                  Max 100 composite points
                </span>
              </div>
              <div className="h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={riskBreakdownData}
                    layout="vertical"
                    margin={{ top: 4, right: 24, left: 16, bottom: 4 }}
                  >
                    <XAxis
                      type="number"
                      tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      axisLine={{ stroke: '#1e293b' }}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={126}
                      tick={{ fill: '#cbd5e1', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(148,163,184,0.06)' }}
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        border: '1px solid rgba(148,163,184,0.2)',
                        borderRadius: '8px',
                        fontSize: '12px',
                        fontFamily: 'JetBrains Mono',
                        color: '#f1f5f9',
                      }}
                    />
                    <Bar dataKey="value" radius={[0, 5, 5, 0]} barSize={16}>
                      {riskBreakdownData.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Auth verdict strip */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {(['spf', 'dkim', 'dmarc'] as const).map((protocol) => {
              const check = auth?.[protocol];
              const isPass = (check?.status || '').toUpperCase() === 'PASS';
              const isFail = (check?.status || '').toUpperCase().includes('FAIL');
              return (
                <div key={protocol} className="surface-card rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {isPass ? (
                        <ShieldCheck className="h-4 w-4 text-emerald-400" />
                      ) : isFail ? (
                        <ShieldX className="h-4 w-4 text-rose-400" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-slate-400" />
                      )}
                      <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
                        {protocol.toUpperCase()}
                      </span>
                    </div>
                    <AuthBadge status={check?.status} />
                  </div>
                  <div className="mt-3 flex items-center justify-between font-mono text-[11px] text-slate-400">
                    <span>{check?.source || 'No header source'}</span>
                    <span>conf {percent(check?.confidence)}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full ${
                        isPass ? 'bg-emerald-500' : isFail ? 'bg-rose-500' : 'bg-slate-500'
                      }`}
                      style={{ width: `${Math.round((check?.confidence ?? 0) * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Evidence + AI Panel */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Explainable reasons */}
            <div className="surface-card rounded-xl p-5 lg:col-span-7">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Explainable Risk Evidence
                </h2>
                <span className="font-mono text-[11px] text-slate-500">
                  {(risk?.explanations ?? []).length} findings
                </span>
              </div>
              <div className="space-y-2">
                {(risk?.explanations ?? []).map((ev, idx) => (
                  <div
                    key={`${ev.code}-${idx}`}
                    className="flex items-start justify-between gap-3 rounded-lg border border-slate-800/80 bg-slate-900/50 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <SeverityBadge severity={ev.severity} />
                        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                          {ev.category}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-200">{ev.message}</p>
                    </div>
                    <span className="shrink-0 rounded bg-slate-800 px-2 py-0.5 font-mono text-xs font-semibold text-rose-300">
                      +{ev.score_contribution}
                    </span>
                  </div>
                ))}
                {(risk?.explanations ?? []).length === 0 && (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    No significant risk evidence recorded for this email.
                  </div>
                )}
              </div>
            </div>

            {/* AI Classifier + Threat categories */}
            <div className="space-y-4 lg:col-span-5">
              <div className="surface-card rounded-xl p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Cpu className="h-4 w-4 text-cyan-400" />
                    <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                      AI Classification
                    </h2>
                  </div>
                  <span
                    className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                      ai?.prediction?.label === 'phishing'
                        ? 'border-rose-500/35 bg-rose-500/15 text-rose-300'
                        : 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    {ai?.prediction?.label || 'UNKNOWN'}
                  </span>
                </div>
                <p className="mt-1 font-mono text-[11px] text-slate-500">{ai?.model}</p>

                <div className="mt-4 space-y-2.5">
                  <div>
                    <div className="mb-1 flex justify-between font-mono text-xs">
                      <span className="text-rose-300">Phishing Probability</span>
                      <span className="text-slate-100">
                        {percent(ai?.prediction?.phishing_probability)}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-rose-500"
                        style={{
                          width: `${Math.round((ai?.prediction?.phishing_probability ?? 0) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between font-mono text-xs">
                      <span className="text-emerald-300">Legitimate Probability</span>
                      <span className="text-slate-100">
                        {percent(ai?.prediction?.legitimate_probability)}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{
                          width: `${Math.round((ai?.prediction?.legitimate_probability ?? 0) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {(ai?.language_patterns ?? []).length > 0 && (
                  <div className="mt-4 border-t border-slate-800/80 pt-3">
                    <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                      Language Patterns Detected
                    </p>
                    <div className="space-y-2">
                      {ai!.language_patterns.map((pat) => (
                        <div key={pat.category}>
                          <span className="font-mono text-[10px] uppercase text-amber-400">
                            {formatLabel(pat.category)}:
                          </span>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {pat.matches.map((m) => (
                              <span
                                key={m}
                                className="rounded border border-amber-500/25 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-200"
                              >
                                {m}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Compact threat scores */}
              <div className="surface-card rounded-xl p-5">
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Threat Detectors
                </h2>
                <div className="space-y-2.5">
                  {(['phishing', 'bec', 'impersonation'] as const).map((cat) => {
                    const item = threat?.[cat];
                    const score = item?.score ?? 0;
                    const barColor =
                      score >= 70
                        ? 'bg-rose-500'
                        : score >= 40
                          ? 'bg-amber-500'
                          : 'bg-emerald-500';
                    return (
                      <div key={cat}>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-200">{formatLabel(cat)}</span>
                          <span className="font-mono text-[11px] text-slate-400">
                            {item?.detected ? (
                              <span className="mr-2 text-rose-400">DETECTED</span>
                            ) : (
                              <span className="mr-2 text-emerald-400">CLEAR</span>
                            )}
                            {score}/100
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                          <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.min(100, score)}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: HEADERS & RELAY */}
      {activeTab === 'forensics' && (
        <div className="space-y-4">
          {/* Endpoint mismatch comparator */}
          <div className="surface-card rounded-xl p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                Sender Endpoint Integrity
              </h2>
              <div className="flex flex-wrap gap-2">
                {header?.reply_to_mismatch && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/35 bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-rose-300">
                    <AlertTriangle className="h-3 w-3" />
                    Reply-To Mismatch
                  </span>
                )}
                {header?.return_path_mismatch && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
                    <AlertTriangle className="h-3 w-3" />
                    Return-Path Mismatch
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {[
                { label: 'From (Sender)', data: header?.sender, mismatch: false },
                { label: 'Reply-To', data: header?.reply_to, mismatch: header?.reply_to_mismatch },
                {
                  label: 'Return-Path',
                  data: header?.return_path,
                  mismatch: header?.return_path_mismatch,
                },
              ].map((ep) => (
                <div
                  key={ep.label}
                  className={`rounded-lg border p-3.5 ${
                    ep.mismatch
                      ? 'border-rose-500/40 bg-rose-500/5'
                      : 'border-slate-800 bg-slate-900/50'
                  }`}
                >
                  <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    {ep.label}
                  </p>
                  <p className="mt-1 break-all font-mono text-xs font-medium text-slate-100">
                    {ep.data?.email || 'Not present'}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-cyan-400">
                    domain: {ep.data?.domain || 'N/A'}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 rounded-lg border border-slate-800/80 bg-slate-950/60 p-3 font-mono text-xs text-slate-400 md:grid-cols-2">
              <div className="truncate">
                <span className="text-slate-500">Message-ID: </span>
                <span className="text-slate-200">{email?.message_id || 'N/A'}</span>
              </div>
              <div className="truncate">
                <span className="text-slate-500">Recipients: </span>
                <span className="text-slate-200">
                  {(email?.recipients ?? []).join(', ') || 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Relay Path Timeline */}
          <div className="surface-card rounded-xl p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Network className="h-4 w-4 text-cyan-400" />
                <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Reconstructed Relay Path
                </h2>
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                {relay?.hop_count ?? 0} hops · {(relay?.relay_ips ?? []).length} IPs
              </span>
            </div>

            {(relay?.relay_chain ?? []).length === 0 ? (
              <p className="text-sm text-slate-500">No Received relay headers available.</p>
            ) : (
              <div className="relative space-y-3 pl-6 before:absolute before:bottom-2 before:left-[9px] before:top-2 before:w-px before:bg-slate-800">
                {relay!.relay_chain.map((hop) => {
                  const isOpen = expandedHop === hop.hop;
                  return (
                    <div key={hop.hop} className="relative">
                      <span className="absolute -left-6 top-3 flex h-5 w-5 items-center justify-center rounded-full border border-cyan-500/50 bg-[#0c121e] font-mono text-[10px] font-bold text-cyan-400">
                        {hop.hop}
                      </span>
                      <div className="rounded-lg border border-slate-800/80 bg-slate-900/50 p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                            <span className="text-slate-100">{hop.from_host || 'unknown'}</span>
                            <span className="text-cyan-400">→</span>
                            <span className="text-emerald-300">{hop.by_host || 'unknown'}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setExpandedHop(isOpen ? null : hop.hop)}
                            className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400 hover:text-cyan-300"
                          >
                            {isOpen ? 'Hide raw' : 'Raw header'}
                            {isOpen ? (
                              <ChevronUp className="h-3 w-3" />
                            ) : (
                              <ChevronDown className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {hop.ips.map((ip) => (
                            <span
                              key={ip}
                              className="inline-flex items-center gap-1 rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] text-amber-300"
                            >
                              {ip}
                              <CopyButton value={ip} className="p-0" />
                            </span>
                          ))}
                          {hop.timestamp && (
                            <span className="font-mono text-[11px] text-slate-500">
                              {formatDate(hop.timestamp)}
                            </span>
                          )}
                        </div>
                        {isOpen && (
                          <pre className="mt-2.5 overflow-x-auto rounded border border-slate-800 bg-slate-950 p-2.5 font-mono text-[11px] leading-relaxed text-slate-300">
                            {hop.raw}
                          </pre>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Header findings */}
          {(header?.findings ?? []).length > 0 && (
            <div className="surface-card rounded-xl p-5">
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                Header Forensic Findings ({header!.findings.length})
              </h2>
              <div className="space-y-2">
                {header!.findings.map((f, idx) => (
                  <div
                    key={`${f.type}-${idx}`}
                    className="flex items-start gap-3 rounded-lg border border-slate-800/80 bg-slate-900/40 px-3.5 py-2.5"
                  >
                    <SeverityBadge severity={f.severity} />
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-medium text-slate-200">{f.type}</p>
                      <p className="mt-0.5 text-xs text-slate-400">{f.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Email body & attachments */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="surface-card rounded-xl p-5 lg:col-span-8">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Message Content (Safe Read-Only View)
                </h2>
                <div className="flex rounded-md border border-slate-800 bg-slate-950 p-0.5 font-mono text-[10px]">
                  <button
                    type="button"
                    onClick={() => setBodyMode('text')}
                    className={`rounded px-2 py-1 ${
                      bodyMode === 'text' ? 'bg-slate-800 text-cyan-300' : 'text-slate-500'
                    }`}
                  >
                    Plain Text
                  </button>
                  <button
                    type="button"
                    onClick={() => setBodyMode('html')}
                    className={`rounded px-2 py-1 ${
                      bodyMode === 'html' ? 'bg-slate-800 text-cyan-300' : 'text-slate-500'
                    }`}
                  >
                    HTML Source
                  </button>
                </div>
              </div>
              <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-lg border border-slate-800/80 bg-slate-950/80 p-4 font-mono text-xs leading-relaxed text-slate-300">
                {bodyMode === 'text'
                  ? email?.text_body || '(No plain-text body)'
                  : email?.html_body || '(No HTML body)'}
              </pre>
            </div>

            <div className="surface-card rounded-xl p-5 lg:col-span-4">
              <div className="mb-3 flex items-center gap-2">
                <Paperclip className="h-4 w-4 text-slate-400" />
                <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Attachments ({(email?.attachments ?? []).length})
                </h2>
              </div>
              {(email?.attachments ?? []).length === 0 ? (
                <p className="text-xs text-slate-500">No file attachments found.</p>
              ) : (
                <div className="space-y-2">
                  {email!.attachments.map((att, idx) => (
                    <div
                      key={`${att.filename}-${idx}`}
                      className="rounded-lg border border-slate-800/80 bg-slate-900/50 p-3"
                    >
                      <p className="break-all font-mono text-xs font-medium text-slate-100">
                        {att.filename}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-slate-500">
                        {att.content_type || 'unknown'} · {formatBytes(att.size)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: THREATS & IOCS */}
      {activeTab === 'threats' && (
        <div className="space-y-4">
          {/* Threat categories deep dive */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {(['phishing', 'bec', 'impersonation'] as const).map((cat) => {
              const item = threat?.[cat];
              return (
                <div key={cat} className="surface-card rounded-xl p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-100">{formatLabel(cat)}</h3>
                    <span
                      className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                        item?.detected
                          ? 'border-rose-500/35 bg-rose-500/15 text-rose-300'
                          : 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                      }`}
                    >
                      {item?.detected ? 'DETECTED' : 'CLEAR'}
                    </span>
                  </div>
                  <p className="mt-2 font-mono text-2xl font-bold text-slate-50">
                    {item?.score ?? 0}
                    <span className="ml-1 text-xs font-normal text-slate-500">
                      / 100 · conf {percent(item?.confidence)}
                    </span>
                  </p>
                  <div className="mt-3 space-y-1.5 border-t border-slate-800/80 pt-3">
                    {(item?.indicators ?? []).length > 0 ? (
                      item!.indicators.map((ind) => (
                        <div key={ind} className="flex items-start gap-2 text-xs text-slate-300">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                          <span>{ind}</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-500">No indicators triggered.</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* URLs */}
          <div className="surface-card rounded-xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Link2 className="h-4 w-4 text-cyan-400" />
                <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                  URL Security Analysis
                </h2>
              </div>
              <span className="font-mono text-[11px] text-slate-400">
                {threat?.urls?.count ?? 0} URLs ·{' '}
                <span className="text-rose-400">
                  {threat?.urls?.suspicious_count ?? 0} suspicious
                </span>
              </span>
            </div>
            {(threat?.urls?.results ?? []).length === 0 ? (
              <p className="text-xs text-slate-500">No URLs extracted from this email.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead className="border-b border-slate-800 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="py-2 pr-3">URL</th>
                      <th className="py-2 px-3">Domain</th>
                      <th className="py-2 px-3">Risk</th>
                      <th className="py-2 pl-3">Issues / Signals</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {threat!.urls.results.map((u, idx) => {
                      const riskVal = String(
                        u.risk ?? (u.suspicious || u.is_suspicious ? 'HIGH' : 'LOW')
                      ).toUpperCase();
                      const issuesRaw = (u.issues ?? u.reasons ?? u.indicators ?? []) as string[];
                      return (
                        <tr key={`${u.url}-${idx}`}>
                          <td className="max-w-sm break-all py-2.5 pr-3 font-mono text-slate-200">
                            <div className="flex items-center gap-1.5">
                              <span>{u.url || 'N/A'}</span>
                              {u.url && <CopyButton value={String(u.url)} />}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-cyan-300">
                            {u.domain || 'N/A'}
                          </td>
                          <td className="py-2.5 px-3">
                            <RiskBadge level={riskVal} />
                          </td>
                          <td className="py-2.5 pl-3 text-slate-300">
                            {Array.isArray(issuesRaw) && issuesRaw.length > 0
                              ? issuesRaw.join(', ')
                              : 'None flagged'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* IOC Explorer */}
          <div className="surface-card rounded-xl p-5">
            <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Indicators of Compromise ({intel?.iocs?.total ?? 0})
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={iocQuery}
                    onChange={(e) => setIocQuery(e.target.value)}
                    placeholder="Filter IOCs…"
                    className="rounded-md border border-slate-800 bg-slate-950/80 py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500/60 focus:outline-none"
                  />
                </div>
                <div className="flex gap-1">
                  {(['ALL', 'IP', 'DOMAIN', 'URL', 'HASH'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setIocFilter(t)}
                      className={`rounded border px-2 py-1 font-mono text-[10px] font-medium ${
                        iocFilter === t
                          ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300'
                          : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[580px] text-left text-xs">
                <thead className="border-b border-slate-800 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="py-2 pr-3">Type</th>
                    <th className="py-2 px-3">Indicator Value</th>
                    <th className="py-2 px-3">Source</th>
                    <th className="py-2 pl-3">Confidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredIocs.map((ioc, idx) => (
                    <tr key={`${ioc.type}-${ioc.value}-${idx}`}>
                      <td className="py-2.5 pr-3">
                        <span className="rounded border border-slate-700 bg-slate-800/70 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                          {ioc.type}
                        </span>
                      </td>
                      <td className="max-w-md break-all py-2.5 px-3 font-mono text-slate-100">
                        <div className="flex items-center gap-1.5">
                          <span>{ioc.value}</span>
                          <CopyButton value={ioc.value} />
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-400">{ioc.source}</td>
                      <td className="py-2.5 pl-3 font-mono text-slate-300">
                        {percent(ioc.confidence)}
                      </td>
                    </tr>
                  ))}
                  {filteredIocs.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-500">
                        No indicators match this filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Correlations */}
          {(correlation?.relationships ?? []).length > 0 && (
            <div className="surface-card rounded-xl p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Entity Correlations ({correlation!.relationship_count})
                </h2>
                <SeverityBadge severity={correlation!.highest_severity} />
              </div>
              <div className="space-y-2">
                {correlation!.relationships.map((rel, idx) => (
                  <div
                    key={`${rel.type}-${idx}`}
                    className="rounded-lg border border-slate-800/80 bg-slate-900/40 p-3"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <SeverityBadge severity={rel.severity} />
                      <span className="font-mono text-xs text-slate-200">{rel.type}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{rel.message}</p>
                    {Array.isArray(rel.entities) && rel.entities.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {rel.entities.map((ent, i) => (
                          <span
                            key={`${ent.value}-${i}`}
                            className="rounded border border-slate-700/80 bg-slate-950 px-2 py-0.5 font-mono text-[10px] text-cyan-300"
                          >
                            {ent.type}: {ent.value}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: FORENSIC GRAPH */}
      {activeTab === 'graph' && (
        <ForensicGraphView
          graph={
            graph ?? { nodes: [], edges: [], node_count: 0, edge_count: 0 }
          }
        />
      )}

      {/* TAB: REPORT */}
      {activeTab === 'report' && (
        <div className="surface-card mx-auto max-w-3xl rounded-2xl p-6 md:p-8">
          <div className="flex flex-col gap-4 border-b border-slate-800 pb-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan-400">
                TraceX Forensic PDF Report
              </p>
              <h2 className="mt-1 text-xl font-semibold text-slate-50">{caseId}</h2>
              <p className="mt-1 text-xs text-slate-400">
                Export a formatted A4 forensic PDF including executive risk assessment, authentication verdicts, header forensics, threat analysis, AI predictions, IOCs, and relay hops.
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-2 sm:items-end">
              <button
                type="button"
                onClick={onGenerateReport}
                disabled={reportGenerating}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
              >
                {reportGenerating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileText className="h-4 w-4" />
                )}
                {reportReady ? 'Regenerate Report' : 'Generate PDF Report'}
              </button>
              {reportReady && (
                <button
                  type="button"
                  onClick={onDownloadReport}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
                >
                  <Download className="h-4 w-4" />
                  Download PDF
                </button>
              )}
            </div>
          </div>

          {reportMessage && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {reportMessage}
            </div>
          )}

          {/* Report preview summary */}
          <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              { label: 'Risk Score', value: `${risk?.score ?? 0} / 100 (${risk?.level ?? 'UNKNOWN'})`, color: riskColor(risk?.level).text },
              { label: 'Source File', value: analysis.source_filename || 'N/A' },
              { label: 'Subject', value: email?.subject || 'N/A' },
              { label: 'Sender', value: email?.sender_email || email?.sender || 'N/A' },
              { label: 'SPF / DKIM / DMARC', value: `${auth?.spf?.status ?? 'N/A'} / ${auth?.dkim?.status ?? 'N/A'} / ${auth?.dmarc?.status ?? 'N/A'}` },
              { label: 'AI Classification', value: `${ai?.prediction?.label ?? 'N/A'} (${percent(ai?.prediction?.confidence)})` },
              { label: 'Extracted IOCs', value: String(intel?.iocs?.total ?? 0) },
              { label: 'Relay Hops', value: String(relay?.hop_count ?? 0) },
            ].map((row) => (
              <div key={row.label} className="rounded-lg border border-slate-800/80 bg-slate-900/50 p-3">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  {row.label}
                </dt>
                <dd className={`mt-1 break-all font-mono text-xs font-medium ${row.color || 'text-slate-100'}`}>
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
