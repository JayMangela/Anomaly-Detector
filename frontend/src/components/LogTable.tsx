import React from 'react';
import { Log } from '../types';
import {
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Sparkles,
  ExternalLink,
  Clock,
  Terminal,
} from 'lucide-react';

interface LogTableProps {
  logs: Log[];
  totalLogs: number;
  page: number;
  pageSize: number;
  totalPages: number;
  onPageChange: (newPage: number) => void;
  onSelectLog: (log: Log) => void;
  selectedLogId?: number;
  isLoading: boolean;
}

export const LogTable: React.FC<LogTableProps> = ({
  logs,
  totalLogs,
  page,
  pageSize,
  totalPages,
  onPageChange,
  onSelectLog,
  selectedLogId,
  isLoading,
}) => {
  const getStatusBadge = (code: number) => {
    if (code >= 200 && code < 300) {
      return (
        <span className="px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          {code}
        </span>
      );
    }
    if (code >= 300 && code < 400) {
      return (
        <span className="px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
          {code}
        </span>
      );
    }
    if (code >= 400 && code < 500) {
      return (
        <span className="px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
          {code}
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-red-500/15 text-red-400 border border-red-500/30">
        {code}
      </span>
    );
  };

  const getSeverityBadge = (sev: string) => {
    switch (sev.toUpperCase()) {
      case 'CRITICAL':
      case 'FATAL':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-red-600/20 text-red-400 border border-red-500/40">
            CRITICAL
          </span>
        );
      case 'ERROR':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wider uppercase bg-orange-500/15 text-orange-400 border border-orange-500/30">
            ERROR
          </span>
        );
      case 'WARN':
      case 'WARNING':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wider uppercase bg-amber-500/10 text-amber-400 border border-amber-500/20">
            WARN
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium tracking-wider uppercase bg-slate-800 text-slate-400 border border-slate-700/60">
            INFO
          </span>
        );
    }
  };

  const formatTimestamp = (ts: string) => {
    if (!ts) return 'N/A';
    // If full ISO, display cleanly
    return ts.replace('T', ' ').substring(0, 19);
  };

  return (
    <div className="glass-card rounded-xl border border-slate-800/80 overflow-hidden flex flex-col">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-900/80 border-b border-slate-800 text-slate-400 font-medium tracking-wider text-[11px] uppercase">
              <th className="py-3 px-4">Timestamp</th>
              <th className="py-3 px-4">Source IP</th>
              <th className="py-3 px-4">Method & Endpoint</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-3">Severity</th>
              <th className="py-3 px-3">Latency</th>
              <th className="py-3 px-4">Anomaly Score</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-sans">
            {isLoading ? (
              <tr>
                <td colSpan={8} className="py-16 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                    <span>Loading logs...</span>
                  </div>
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-500">
                  No log entries matched your filter criteria.
                </td>
              </tr>
            ) : (
              logs.map((log) => {
                const isSelected = selectedLogId === log.id;
                const isAnomaly = log.is_anomaly && log.anomaly;
                const anomalyPct = isAnomaly
                  ? Math.round(log.anomaly!.anomaly_score * 100)
                  : 0;

                return (
                  <tr
                    key={log.id}
                    onClick={() => onSelectLog(log)}
                    className={`group transition cursor-pointer hover:bg-slate-800/40 ${
                      isSelected
                        ? 'bg-blue-950/30 border-l-2 border-l-blue-500'
                        : isAnomaly
                        ? 'bg-red-950/15 hover:bg-red-950/25 border-l-2 border-l-red-500/80'
                        : 'border-l-2 border-l-transparent'
                    }`}
                  >
                    {/* Timestamp */}
                    <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-slate-400 group-hover:text-slate-200">
                      {formatTimestamp(log.timestamp)}
                    </td>

                    {/* Source IP */}
                    <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-slate-300">
                      {log.source_ip}
                    </td>

                    {/* Method & Endpoint */}
                    <td className="py-3 px-4 max-w-xs truncate">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] font-bold text-blue-400">
                          {log.method}
                        </span>
                        <span className="text-slate-200 font-mono text-[11px] truncate" title={log.endpoint}>
                          {log.endpoint}
                        </span>
                      </div>
                      {log.message && (
                        <p className="text-[10px] text-slate-500 truncate mt-0.5">
                          {log.message}
                        </p>
                      )}
                    </td>

                    {/* Status Code */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      {getStatusBadge(log.status_code)}
                    </td>

                    {/* Severity */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      {getSeverityBadge(log.severity)}
                    </td>

                    {/* Latency */}
                    <td className="py-3 px-3 whitespace-nowrap font-mono text-[11px]">
                      <span
                        className={
                          log.response_time_ms > 3000
                            ? 'text-red-400 font-bold'
                            : log.response_time_ms > 1000
                            ? 'text-amber-400 font-semibold'
                            : 'text-slate-300'
                        }
                      >
                        {Math.round(log.response_time_ms)}ms
                      </span>
                    </td>

                    {/* Anomaly Score */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      {isAnomaly ? (
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-red-500/20 text-red-300 border border-red-500/30 flex items-center gap-1">
                            <ShieldAlert className="w-3 h-3 text-red-400" />
                            {anomalyPct}%
                          </span>
                          <span className="text-[10px] text-slate-400 hidden lg:inline truncate max-w-[110px]" title={log.anomaly?.anomaly_category}>
                            {log.anomaly?.anomaly_category}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11px] font-mono text-slate-500">
                          Normal
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectLog(log);
                        }}
                        className={`px-2.5 py-1 rounded text-[11px] font-medium transition flex items-center gap-1 ml-auto ${
                          isAnomaly
                            ? 'bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                        }`}
                      >
                        <span>Inspect</span>
                        {isAnomaly && <Sparkles className="w-3 h-3 text-purple-400" />}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="p-3 bg-slate-900/90 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
        <div>
          Showing page <strong className="text-slate-200">{page}</strong> of{' '}
          <strong className="text-slate-200">{totalPages || 1}</strong> ({totalLogs.toLocaleString()} total entries)
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1 || isLoading}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none transition text-slate-300"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="px-3 py-1 bg-slate-800/80 rounded font-mono text-[11px] text-slate-300">
            {page} / {totalPages || 1}
          </span>

          <button
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages || isLoading}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none transition text-slate-300"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
