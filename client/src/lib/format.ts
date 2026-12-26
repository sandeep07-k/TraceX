export function riskColor(level?: string | null) {
  const normalized = (level || 'UNKNOWN').toUpperCase();
  switch (normalized) {
    case 'CRITICAL':
      return {
        text: 'text-rose-400',
        bg: 'bg-rose-500/10',
        border: 'border-rose-500/30',
        hex: '#fb7185',
        solid: '#f43f5e',
        badge: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
        dot: 'bg-rose-400',
      };
    case 'HIGH':
      return {
        text: 'text-orange-400',
        bg: 'bg-orange-500/10',
        border: 'border-orange-500/30',
        hex: '#fb923c',
        solid: '#f97316',
        badge: 'bg-orange-500/15 text-orange-300 border-orange-500/35',
        dot: 'bg-orange-400',
      };
    case 'MEDIUM':
      return {
        text: 'text-amber-400',
        bg: 'bg-amber-500/10',
        border: 'border-amber-500/30',
        hex: '#fbbf24',
        solid: '#f59e0b',
        badge: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
        dot: 'bg-amber-400',
      };
    case 'LOW':
      return {
        text: 'text-emerald-400',
        bg: 'bg-emerald-500/10',
        border: 'border-emerald-500/30',
        hex: '#34d399',
        solid: '#10b981',
        badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
        dot: 'bg-emerald-400',
      };
    default:
      return {
        text: 'text-slate-400',
        bg: 'bg-slate-500/10',
        border: 'border-slate-500/30',
        hex: '#94a3b8',
        solid: '#64748b',
        badge: 'bg-slate-500/15 text-slate-300 border-slate-500/35',
        dot: 'bg-slate-400',
      };
  }
}

export function authStatusStyle(status?: string | null) {
  const normalized = (status || 'UNKNOWN').toUpperCase();
  if (normalized === 'PASS') {
    return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35';
  }
  if (normalized === 'FAIL' || normalized === 'HARDFAIL') {
    return 'bg-rose-500/15 text-rose-300 border-rose-500/35';
  }
  if (normalized === 'SOFTFAIL' || normalized === 'NEUTRAL' || normalized === 'TEMPERROR') {
    return 'bg-amber-500/15 text-amber-300 border-amber-500/35';
  }
  return 'bg-slate-500/15 text-slate-300 border-slate-500/30';
}

export function formatDate(value?: string | null): string {
  if (!value) return 'N/A';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatBytes(bytes?: number | null): string {
  if (bytes == null || Number.isNaN(bytes)) return 'N/A';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const ACRONYMS = new Set(['ai', 'bec', 'dkim', 'dmarc', 'id', 'ioc', 'iocs', 'ip', 'ips', 'ml', 'spf', 'url', 'urls']);

export function formatLabel(raw: string): string {
  return raw
    .replace(/_/g, ' ')
    .split(' ')
    .map((word) => {
      if (ACRONYMS.has(word.toLowerCase())) return word.toUpperCase();
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

export function percent(value?: number | null): string {
  if (value == null || Number.isNaN(value)) return '0%';
  return `${Math.round(value * 100)}%`;
}

export const GRAPH_NODE_COLORS: Record<string, { fill: string; stroke: string; badge: string }> = {
  EMAIL: { fill: '#083344', stroke: '#22d3ee', badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35' },
  DOMAIN: { fill: '#1e1b4b', stroke: '#818cf8', badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35' },
  URL: { fill: '#4c0519', stroke: '#fb7185', badge: 'bg-rose-500/15 text-rose-300 border-rose-500/35' },
  MAIL_SERVER: { fill: '#0f2922', stroke: '#34d399', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' },
  IP: { fill: '#422006', stroke: '#fbbf24', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/35' },
  INTELLIGENCE: { fill: '#2e1065', stroke: '#c084fc', badge: 'bg-purple-500/15 text-purple-300 border-purple-500/35' },
};
