import React, { useMemo, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { ActivityLog } from '../../types';
import { formatDateTime } from '../../utils/formatters';

interface AdminActivityLogsTabProps {
  logs: ActivityLog[];
  onRefresh: () => Promise<void>;
}

const ENTITY_FILTERS: { id: 'all' | ActivityLog['entityType']; label: string }[] = [
  { id: 'all', label: 'All Events' },
  { id: 'auction', label: 'Auctions' },
  { id: 'emd', label: 'EMD' },
  { id: 'bid', label: 'Bids' },
  { id: 'listing', label: 'Listings' },
  { id: 'user', label: 'Users' },
  { id: 'settings', label: 'Settings' },
  { id: 'catalogue', label: 'Catalogues' },
];

export const AdminActivityLogsTab: React.FC<AdminActivityLogsTabProps> = ({
  logs,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState<'all' | ActivityLog['entityType']>('all');
  const [refreshing, setRefreshing] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((log) => {
      if (entityFilter !== 'all' && log.entityType !== entityFilter) return false;
      if (!q) return true;
      return (
        log.actorName.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.details.toLowerCase().includes(q) ||
        log.entityId.toLowerCase().includes(q)
      );
    });
  }, [logs, search, entityFilter]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="rounded-xl border border-[#E5EAF0] bg-white p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#10243A]">
            Platform Activity &amp; Audit Logs ({filtered.length})
          </h2>
          <p className="text-xs text-[#667085]">
            Server-recorded security, moderation, EMD verification, bid placement, and configuration audit trail.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search actor, action, details..."
              className="h-9 w-full rounded-lg border border-[#E5EAF0] bg-[#F5F7FA] pl-9 pr-3 text-xs text-[#172B43] focus:border-[#2457C5] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="button"
            disabled={refreshing}
            onClick={handleRefresh}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5EAF0] px-3 text-xs font-semibold text-[#172B43] hover:bg-[#F5F7FA] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {ENTITY_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setEntityFilter(f.id)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              entityFilter === f.id
                ? 'border-[#10243A] bg-[#10243A] text-white'
                : 'border-[#E5EAF0] bg-white text-[#172B43] hover:bg-[#F5F7FA]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#E5EAF0] text-xs text-[#667085]">
              <th className="pb-3 font-medium">Timestamp</th>
              <th className="pb-3 font-medium">Actor</th>
              <th className="pb-3 font-medium">Entity</th>
              <th className="pb-3 font-medium">Action</th>
              <th className="pb-3 font-medium">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5EAF0]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-xs text-[#667085]">
                  No activity logs match the current filter.
                </td>
              </tr>
            ) : (
              filtered.map((log) => (
                <tr key={log.id}>
                  <td className="py-3 pr-3 font-mono text-xs text-[#667085] whitespace-nowrap tabular-nums">
                    {formatDateTime(log.createdAt)}
                  </td>
                  <td className="py-3 pr-3">
                    <p className="text-xs font-semibold text-[#10243A]">{log.actorName}</p>
                    <p className="text-[11px] capitalize text-[#667085]">{log.actorRole}</p>
                  </td>
                  <td className="py-3 pr-3">
                    <span className="inline-block rounded bg-[#F5F7FA] px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-[#2457C5]">
                      {log.entityType}
                    </span>
                  </td>
                  <td className="py-3 pr-3 font-mono text-xs font-medium text-[#172B43]">
                    {log.action}
                  </td>
                  <td className="py-3 text-xs text-[#667085]">{log.details}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
