import { useMemo, useState } from 'react';
import { ArrowRight, FolderOpen, Plus, RefreshCw, Search, X } from 'lucide-react';
import type { CaseSummary } from '../types/tracex';
import { formatDate } from '../lib/format';
import { RiskBadge } from './Badges';

interface CasesViewProps {
  cases: CaseSummary[];
  loading: boolean;
  onRefresh: () => void;
  onOpenCase: (caseId: string) => void;
  onCreateCase: (title: string) => Promise<void>;
}

const FILTERS = ['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'UNKNOWN'] as const;

export function CasesView({
  cases,
  loading,
  onRefresh,
  onOpenCase,
  onCreateCase,
}: CasesViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [creating, setCreating] = useState(false);

  const filtered = useMemo(() => {
    return cases.filter((c) => {
      const level = (c.risk_level || 'UNKNOWN').toUpperCase();
      if (filter !== 'ALL' && level !== filter) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        c.case_id.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        level.toLowerCase().includes(q)
      );
    });
  }, [cases, filter, query]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    try {
      await onCreateCase(newTitle.trim());
      setNewTitle('');
      setModalOpen(false);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan-400">
            Investigation Archive
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-50">
            Case History
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400"
          >
            <Plus className="h-3.5 w-3.5" />
            New Case
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="surface-card flex flex-col gap-3 rounded-xl p-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 md:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by case ID or subject…"
            className="w-full rounded-lg border border-slate-800 bg-slate-950/70 py-2 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500/60 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium transition ${
                filter === item
                  ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300'
                  : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="surface-card overflow-hidden rounded-xl">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <FolderOpen className="h-9 w-9 text-slate-600" />
            <p className="mt-3 text-sm font-medium text-slate-300">No matching cases</p>
            <p className="mt-1 text-xs text-slate-500">
              {cases.length === 0
                ? 'Upload an .eml file to create your first forensic case.'
                : 'Try clearing the search query or risk level filter.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-slate-800/80 bg-slate-900/60 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
                <tr>
                  <th className="px-4 py-3">Case ID</th>
                  <th className="px-4 py-3">Subject / Title</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Risk</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filtered.map((item) => (
                  <tr
                    key={item.case_id}
                    onClick={() => onOpenCase(item.case_id)}
                    className="cursor-pointer transition hover:bg-slate-900/50"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-medium text-cyan-400">
                      {item.case_id}
                    </td>
                    <td className="max-w-xs truncate px-4 py-3 font-medium text-slate-100">
                      {item.title}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded border border-slate-700/80 bg-slate-800/60 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
                        {item.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <RiskBadge level={item.risk_level} score={item.risk_score} />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-400">
                      {formatDate(item.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-cyan-400">
                        Inspect
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Case Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="surface-elevated w-full max-w-md rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-100">Create Manual Case</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-400">
                  Case Title
                </label>
                <input
                  type="text"
                  autoFocus
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., Executive Wire Transfer Spoof"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500/70 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || !newTitle.trim()}
                  className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
                >
                  {creating ? 'Creating…' : 'Create Case'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
