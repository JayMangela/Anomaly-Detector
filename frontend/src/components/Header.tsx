import React from 'react';
import { Activity, Upload, Database, RefreshCw, Trash2, Cpu, ShieldAlert } from 'lucide-react';

interface HeaderProps {
  onUploadClick: () => void;
  onLoadDemoClick: () => void;
  onClearClick: () => void;
  onRefreshClick: () => void;
  isLoading: boolean;
  isDemoLoading: boolean;
  aiConfigured: boolean;
  totalLogs: number;
}

export const Header: React.FC<HeaderProps> = ({
  onUploadClick,
  onLoadDemoClick,
  onClearClick,
  onRefreshClick,
  isLoading,
  isDemoLoading,
  aiConfigured,
  totalLogs,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#0B0F19]/90 backdrop-blur-md border-b border-slate-800/80 px-6 py-4">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        {/* Brand & Title */}
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-xl shadow-lg shadow-blue-500/20 text-white">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-white tracking-tight">Smart Log Analyzer</h1>
              <span className="text-[11px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                Hybrid Engine
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Deterministic Anomaly Detection + AI Root Cause & Remediation
            </p>
          </div>
        </div>

        {/* Status Indicators & Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* AI Badge */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-xs">
            <Cpu className="w-3.5 h-3.5 text-purple-400" />
            <span className="text-slate-400">AI Explainer:</span>
            <span className={aiConfigured ? 'text-emerald-400 font-medium' : 'text-amber-400 font-medium'}>
              {aiConfigured ? 'Active' : 'Offline Mode'}
            </span>
          </div>

          {/* Action Buttons */}
          <button
            onClick={onRefreshClick}
            disabled={isLoading}
            className="p-2 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition disabled:opacity-50"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          {totalLogs > 0 && (
            <button
              onClick={onClearClick}
              disabled={isLoading}
              className="p-2 rounded-lg bg-red-950/30 hover:bg-red-900/50 border border-red-900/40 text-red-400 hover:text-red-300 transition text-xs flex items-center gap-1.5"
              title="Clear all stored logs"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}

          <button
            onClick={onLoadDemoClick}
            disabled={isDemoLoading || isLoading}
            className="px-3.5 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 transition disabled:opacity-50"
          >
            <Database className="w-3.5 h-3.5 text-blue-400" />
            <span>{isDemoLoading ? 'Synthesizing...' : 'Load Demo Data'}</span>
          </button>

          <button
            onClick={onUploadClick}
            disabled={isLoading}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium flex items-center gap-1.5 shadow-lg shadow-blue-600/25 transition disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload CSV</span>
          </button>
        </div>
      </div>
    </header>
  );
};
