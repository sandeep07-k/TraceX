import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { authStatusStyle, riskColor } from '../lib/format';

export function RiskBadge({ level, score }: { level?: string | null; score?: number }) {
  const color = riskColor(level);
  const label = (level || 'UNKNOWN').toUpperCase();
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider ${color.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${color.dot}`} />
      <span>{label}</span>
      {score !== undefined && <span className="opacity-80">· {score}</span>}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity?: string | null }) {
  const normalized = (severity || 'INFO').toUpperCase();
  let cls = 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';
  if (normalized === 'CRITICAL') cls = 'bg-rose-500/15 text-rose-300 border-rose-500/35';
  else if (normalized === 'HIGH') cls = 'bg-orange-500/15 text-orange-300 border-orange-500/35';
  else if (normalized === 'MEDIUM') cls = 'bg-amber-500/15 text-amber-300 border-amber-500/35';
  else if (normalized === 'LOW') cls = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35';
  return (
    <span className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${cls}`}>
      {normalized}
    </span>
  );
}

export function AuthBadge({ status }: { status?: string | null }) {
  const normalized = (status || 'UNKNOWN').toUpperCase();
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider ${authStatusStyle(normalized)}`}
    >
      {normalized}
    </span>
  );
}

export function CopyButton({ value, className = '' }: { value: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? 'Copied' : 'Copy value'}
      className={`inline-flex items-center justify-center rounded p-1 text-slate-500 transition hover:bg-slate-800 hover:text-slate-200 ${className}`}
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}
