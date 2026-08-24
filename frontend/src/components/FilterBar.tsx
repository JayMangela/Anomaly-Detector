import React from 'react';
import { Search, Filter, ShieldAlert, X, Layers } from 'lucide-react';
import { LogFilters } from '../types';

interface FilterBarProps {
  filters: LogFilters;
  onFilterChange: (updated: Partial<LogFilters>) => void;
  onResetFilters: () => void;
  totalFiltered: number;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  onFilterChange,
  onResetFilters,
  totalFiltered,
}) => {
  const hasActiveFilters =
    Boolean(filters.search) ||
    Boolean(filters.severity) ||
    filters.anomaly !== undefined ||
    Boolean(filters.sourceIp) ||
    Boolean(filters.statusCode) ||
    Boolean(filters.endpoint);

  return (
    <div className="glass-card p-4 rounded-xl border border-slate-800/80 mb-4 space-y-3">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Search Bar */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.search || ''}
            onChange={(e) => onFilterChange({ search: e.target.value, page: 1 })}
            placeholder="Search endpoint, IP, message, event type..."
            className="w-full pl-9 pr-4 py-2 bg-slate-900/90 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition"
          />
          {filters.search && (
            <button
              onClick={() => onFilterChange({ search: '', page: 1 })}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Anomaly Only Toggle */}
          <button
            onClick={() =>
              onFilterChange({
                anomaly: filters.anomaly === true ? undefined : true,
                page: 1,
              })
            }
            className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 transition border ${
              filters.anomaly === true
                ? 'bg-red-500/20 text-red-400 border-red-500/40 glow-anomaly'
                : 'bg-slate-900/80 text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Anomalies Only</span>
          </button>

          {/* Severity Dropdown */}
          <div className="relative">
            <select
              value={filters.severity || ''}
              onChange={(e) => onFilterChange({ severity: e.target.value || undefined, page: 1 })}
              aria-label="Filter by Severity"
              className="px-3 py-2 bg-slate-900/80 border border-slate-800 rounded-lg text-xs text-slate-300 focus:outline-none focus:border-blue-500 transition cursor-pointer appearance-none pr-7"
            >
              <option value="">All Severities</option>
              <option value="INFO">INFO</option>
              <option value="WARN">WARN</option>
              <option value="ERROR">ERROR</option>
              <option value="CRITICAL">CRITICAL</option>
            </select>
            <Filter className="w-3 h-3 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Status Code Dropdown */}
          <div className="relative">
            <select
              value={filters.statusCode || ''}
              onChange={(e) =>
                onFilterChange({
                  statusCode: e.target.value ? parseInt(e.target.value, 10) : undefined,
                  page: 1,
                })
              }
              aria-label="Filter by HTTP Status"
              className="px-3 py-2 bg-slate-900/80 border border-slate-800 rounded-lg text-xs text-slate-300 focus:outline-none focus:border-blue-500 transition cursor-pointer appearance-none pr-7"
            >
              <option value="">All Statuses</option>
              <option value="200">200 OK</option>
              <option value="201">201 Created</option>
              <option value="400">400 Bad Request</option>
              <option value="401">401 Unauthorized</option>
              <option value="403">403 Forbidden</option>
              <option value="404">404 Not Found</option>
              <option value="500">500 Internal Error</option>
              <option value="502">502 Bad Gateway</option>
              <option value="504">504 Gateway Timeout</option>
              <option value="599">599 System Outlier</option>
            </select>
            <Layers className="w-3 h-3 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Reset Filters */}
          {hasActiveFilters && (
            <button
              onClick={onResetFilters}
              className="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 text-slate-400 hover:text-slate-200 border border-slate-700 text-xs flex items-center gap-1 transition"
              title="Reset all filters"
            >
              <X className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Result count feedback */}
      <div className="flex justify-between items-center text-[11px] text-slate-500 pt-1 border-t border-slate-800/50">
        <span>
          Showing <strong className="text-slate-300 font-mono">{totalFiltered.toLocaleString()}</strong> matching logs
        </span>
        {filters.anomaly === true && (
          <span className="text-red-400 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
            Filtered to algorithmic anomaly detections
          </span>
        )}
      </div>
    </div>
  );
};
