import React from 'react';
import { Database, Upload, ShieldCheck, Activity, Cpu, Sparkles } from 'lucide-react';

interface EmptyStateProps {
  onLoadDemo: () => void;
  onUpload: () => void;
  isLoading: boolean;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  onLoadDemo,
  onUpload,
  isLoading,
}) => {
  return (
    <div className="glass-card rounded-2xl border border-slate-800/80 p-8 md:p-12 text-center max-w-2xl mx-auto my-8">
      <div className="relative inline-block mb-6">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-xl shadow-blue-500/20 mx-auto">
          <Activity className="w-8 h-8" />
        </div>
        <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center text-purple-400">
          <Sparkles className="w-3.5 h-3.5" />
        </div>
      </div>

      <h2 className="text-xl font-bold text-white tracking-tight mb-2">
        No System Logs Analyzed Yet
      </h2>
      <p className="text-xs text-slate-400 max-w-md mx-auto mb-8 leading-relaxed">
        Load the pre-synthesized dataset with 7,500 logs and realistic injected anomaly patterns, or upload your own CSV log file.
      </p>

      {/* Feature cards preview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left mb-8">
        <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
          <div className="flex items-center gap-1.5 text-blue-400 font-semibold text-xs mb-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>1. Ingest & Persist</span>
          </div>
          <p className="text-[11px] text-slate-500">
            Stores structured logs in SQLite database with indexing.
          </p>
        </div>

        <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
          <div className="flex items-center gap-1.5 text-red-400 font-semibold text-xs mb-1">
            <Cpu className="w-3.5 h-3.5" />
            <span>2. Programmatic ML</span>
          </div>
          <p className="text-[11px] text-slate-500">
            Isolation Forest + rule signals flag anomalies (No AI detection).
          </p>
        </div>

        <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
          <div className="flex items-center gap-1.5 text-purple-400 font-semibold text-xs mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>3. AI Explainer</span>
          </div>
          <p className="text-[11px] text-slate-500">
            LLM interprets detected signals and suggests root causes.
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <button
          onClick={onLoadDemo}
          disabled={isLoading}
          className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 transition disabled:opacity-50"
        >
          <Database className="w-4 h-4" />
          <span>{isLoading ? 'Synthesizing & Ingesting...' : 'Load Demo Dataset (7,500 Logs)'}</span>
        </button>

        <button
          onClick={onUpload}
          disabled={isLoading}
          className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700/90 text-slate-200 border border-slate-700 text-xs font-medium flex items-center justify-center gap-2 transition"
        >
          <Upload className="w-4 h-4" />
          <span>Upload Custom CSV</span>
        </button>
      </div>
    </div>
  );
};
