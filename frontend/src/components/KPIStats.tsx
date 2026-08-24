import React from 'react';
import { Database, ShieldAlert, AlertTriangle, Clock, Zap, Percent } from 'lucide-react';
import { DashboardStats } from '../types';

interface KPIStatsProps {
  stats: DashboardStats;
}

export const KPIStats: React.FC<KPIStatsProps> = ({ stats }) => {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      {/* 1. Total Logs */}
      <div className="glass-card p-4 rounded-xl border border-slate-800/80 flex flex-col justify-between">
        <div className="flex items-center justify-between text-slate-400 mb-2">
          <span className="text-xs font-medium">Total Logs</span>
          <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
            <Database className="w-4 h-4" />
          </div>
        </div>
        <div>
          <div className="text-2xl font-bold text-white tracking-tight">
            {stats.total_logs.toLocaleString()}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Ingested events</p>
        </div>
      </div>

      {/* 2. Flagged Anomalies */}
      <div className="glass-card p-4 rounded-xl border border-red-900/30 glow-anomaly flex flex-col justify-between relative overflow-hidden">
        <div className="absolute top-0 right-0 w-16 h-16 bg-red-500/5 rounded-full blur-xl pointer-events-none" />
        <div className="flex items-center justify-between text-slate-400 mb-2">
          <span className="text-xs font-medium text-red-300">Anomalies Detected</span>
          <div className="p-1.5 rounded-lg bg-red-500/15 text-red-400">
            <ShieldAlert className="w-4 h-4" />
          </div>
        </div>
        <div>
          <div className="text-2xl font-bold text-red-400 tracking-tight">
            {stats.total_anomalies.toLocaleString()}
          </div>
          <p className="text-[11px] text-red-400/70 mt-1">Programmatic ML/Rule flags</p>
        </div>
      </div>

      {/* 3. Anomaly Rate */}
      <div className="glass-card p-4 rounded-xl border border-slate-800/80 flex flex-col justify-between">
        <div className="flex items-center justify-between text-slate-400 mb-2">
          <span className="text-xs font-medium">Anomaly Rate</span>
          <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
            <Percent className="w-4 h-4" />
          </div>
        </div>
        <div>
          <div className="text-2xl font-bold text-amber-400 tracking-tight">
            {stats.anomaly_rate}%
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-amber-400 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(stats.anomaly_rate * 5, 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* 4. Critical & Error Events */}
      <div className="glass-card p-4 rounded-xl border border-slate-800/80 flex flex-col justify-between">
        <div className="flex items-center justify-between text-slate-400 mb-2">
          <span className="text-xs font-medium">Critical Events</span>
          <div className="p-1.5 rounded-lg bg-orange-500/10 text-orange-400">
            <AlertTriangle className="w-4 h-4" />
          </div>
        </div>
        <div>
          <div className="text-2xl font-bold text-orange-400 tracking-tight">
            {stats.critical_events.toLocaleString()}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">ERROR / CRITICAL logs</p>
        </div>
      </div>

      {/* 5. Avg Latency */}
      <div className="glass-card p-4 rounded-xl border border-slate-800/80 flex flex-col justify-between">
        <div className="flex items-center justify-between text-slate-400 mb-2">
          <span className="text-xs font-medium">Avg Latency</span>
          <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400">
            <Clock className="w-4 h-4" />
          </div>
        </div>
        <div>
          <div className="text-2xl font-bold text-white tracking-tight">
            {stats.avg_response_time_ms} <span className="text-xs font-normal text-slate-400">ms</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">System mean response</p>
        </div>
      </div>

      {/* 6. Overall Error Rate */}
      <div className="glass-card p-4 rounded-xl border border-slate-800/80 flex flex-col justify-between">
        <div className="flex items-center justify-between text-slate-400 mb-2">
          <span className="text-xs font-medium">HTTP Error Rate</span>
          <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400">
            <Zap className="w-4 h-4" />
          </div>
        </div>
        <div>
          <div className="text-2xl font-bold text-purple-300 tracking-tight">
            {stats.error_rate}%
          </div>
          <p className="text-[11px] text-slate-500 mt-1">4xx & 5xx responses</p>
        </div>
      </div>
    </div>
  );
};
