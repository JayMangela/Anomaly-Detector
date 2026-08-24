import React, { useState } from 'react';
import { Log, AIExplanationResult } from '../types';
import { api } from '../services/api';
import {
  X,
  ShieldAlert,
  Sparkles,
  RefreshCw,
  Terminal,
  AlertTriangle,
  CheckCircle,
  HelpCircle,
  Clock,
  Globe,
  Cpu,
  ArrowRight,
  Info,
} from 'lucide-react';

interface AnomalyDetailPanelProps {
  log: Log | null;
  onClose: () => void;
  onExplanationGenerated: (logId: number, explanation: AIExplanationResult) => void;
}

export const AnomalyDetailPanel: React.FC<AnomalyDetailPanelProps> = ({
  log,
  onClose,
  onExplanationGenerated,
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!log) return null;

  const isAnomaly = log.is_anomaly && log.anomaly;
  const anomaly = log.anomaly;
  const anomalyPct = anomaly ? Math.round(anomaly.anomaly_score * 100) : 0;
  const signals = anomaly?.detection_signals || [];

  const handleGenerateAI = async (forceRefresh: boolean = false) => {
    if (!anomaly) return;
    setIsGenerating(true);
    setError(null);

    try {
      const result = await api.explainAnomaly(anomaly.id, forceRefresh);
      onExplanationGenerated(log.id, result);
    } catch (err: any) {
      setError(err.message || 'Failed to communicate with AI explanation service.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex justify-end bg-black/60 backdrop-blur-sm transition-all duration-300">
      <div
        className="w-full max-w-2xl bg-[#0F1626] border-l border-slate-800 shadow-2xl h-full flex flex-col transform transition-transform duration-300 ease-in-out overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Panel Header */}
        <div className="p-5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`p-2.5 rounded-xl border ${
                isAnomaly
                  ? 'bg-red-500/10 border-red-500/30 text-red-400'
                  : 'bg-blue-500/10 border-blue-500/30 text-blue-400'
              }`}
            >
              {isAnomaly ? <ShieldAlert className="w-5 h-5" /> : <Terminal className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">Log Event #{log.id}</h3>
                {isAnomaly && (
                  <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-red-500/20 text-red-300 border border-red-500/40">
                    {anomalyPct}% ANOMALY
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                {log.timestamp ? log.timestamp.replace('T', ' ') : ''}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Section 1: Raw Log Parameters */}
          <div>
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-blue-400" /> Event Metadata
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
                <span className="text-[10px] text-slate-500 block uppercase">Source IP</span>
                <span className="text-xs font-mono text-slate-200 font-medium">{log.source_ip}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
                <span className="text-[10px] text-slate-500 block uppercase">HTTP Method</span>
                <span className="text-xs font-mono text-blue-400 font-bold">{log.method}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
                <span className="text-[10px] text-slate-500 block uppercase">Status Code</span>
                <span
                  className={`text-xs font-mono font-bold ${
                    log.status_code >= 500
                      ? 'text-red-400'
                      : log.status_code >= 400
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {log.status_code}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
                <span className="text-[10px] text-slate-500 block uppercase">Latency</span>
                <span className="text-xs font-mono text-slate-200 font-medium">
                  {Math.round(log.response_time_ms)} ms
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
                <span className="text-[10px] text-slate-500 block uppercase">Severity</span>
                <span className="text-xs font-semibold text-slate-200">{log.severity}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
                <span className="text-[10px] text-slate-500 block uppercase">Event Type</span>
                <span className="text-xs font-mono text-slate-300">{log.event_type}</span>
              </div>
            </div>

            <div className="mt-2.5 p-3 rounded-lg bg-slate-900/60 border border-slate-800">
              <span className="text-[10px] text-slate-500 block uppercase mb-1">Target Endpoint</span>
              <span className="text-xs font-mono text-slate-100 break-all">{log.endpoint}</span>
            </div>

            {log.message && (
              <div className="mt-2.5 p-3 rounded-lg bg-slate-900/60 border border-slate-800">
                <span className="text-[10px] text-slate-500 block uppercase mb-1">Log Message</span>
                <p className="text-xs text-slate-300 font-mono">{log.message}</p>
              </div>
            )}
          </div>

          {/* Section 2: Programmatic Detection Signals (ALGORITHMIC) */}
          {isAnomaly && (
            <div className="p-4 rounded-xl bg-red-950/20 border border-red-900/40">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-red-400" />
                  <h4 className="text-xs font-bold text-red-300 uppercase tracking-wider">
                    Programmatic Detection Signals
                  </h4>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-900/40 text-red-300 border border-red-800/50">
                  Isolation Forest + Heuristics
                </span>
              </div>

              <p className="text-xs text-slate-400 mb-3">
                Deterministic mathematical signals that caused our detection algorithm to flag this log:
              </p>

              <div className="space-y-2">
                {signals.length > 0 ? (
                  signals.map((signal, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-slate-900/80 border border-red-900/30 flex items-start gap-2.5 text-xs text-slate-200"
                    >
                      <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                      <span>{signal}</span>
                    </div>
                  ))
                ) : (
                  <div className="text-xs text-slate-400 italic">
                    Isolation Forest decision function outlier score exceeded contamination threshold.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Section 3: AI Explanation & Root Cause (AI IS ONLY EXPLAINER) */}
          {isAnomaly && (
            <div className="p-5 rounded-xl bg-gradient-to-b from-purple-950/20 to-slate-900/80 border border-purple-900/40 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-purple-900/30">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  <h4 className="text-xs font-bold text-purple-300 uppercase tracking-wider">
                    AI Root Cause & Remediation
                  </h4>
                </div>
                <span className="text-[10px] text-slate-400 italic">
                  AI explains what was detected (does NOT detect)
                </span>
              </div>

              {anomaly?.ai_explanation ? (
                <div className="space-y-4 text-xs">
                  {/* What Happened */}
                  <div className="p-3 rounded-lg bg-slate-900/80 border border-purple-900/30">
                    <span className="text-[11px] font-semibold text-purple-300 block mb-1 flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5 text-purple-400" /> What Happened?
                    </span>
                    <p className="text-slate-200 leading-relaxed">{anomaly.ai_explanation}</p>
                  </div>

                  {/* Likely Root Cause */}
                  {anomaly.likely_root_cause && (
                    <div className="p-3 rounded-lg bg-slate-900/80 border border-purple-900/30">
                      <span className="text-[11px] font-semibold text-amber-300 block mb-1 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> Likely Root Cause
                      </span>
                      <p className="text-slate-200 leading-relaxed">{anomaly.likely_root_cause}</p>
                    </div>
                  )}

                  {/* Recommended Action */}
                  {anomaly.recommended_action && (
                    <div className="p-3 rounded-lg bg-slate-900/80 border border-purple-900/30">
                      <span className="text-[11px] font-semibold text-emerald-300 block mb-1 flex items-center gap-1.5">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> Recommended Action
                      </span>
                      <p className="text-slate-200 leading-relaxed">{anomaly.recommended_action}</p>
                    </div>
                  )}

                  <div className="pt-2 flex justify-between items-center text-[11px] text-slate-500">
                    <span>Generated from algorithmic detection facts</span>
                    <button
                      onClick={() => handleGenerateAI(true)}
                      disabled={isGenerating}
                      className="text-purple-400 hover:text-purple-300 flex items-center gap-1 font-medium transition"
                    >
                      <RefreshCw className={`w-3 h-3 ${isGenerating ? 'animate-spin' : ''}`} />
                      Re-analyze with AI
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 space-y-3">
                  <div className="w-10 h-10 rounded-full bg-purple-500/10 text-purple-400 flex items-center justify-center mx-auto">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="text-xs font-semibold text-slate-200">
                      Ready for AI Root Cause Analysis
                    </h5>
                    <p className="text-[11px] text-slate-400 max-w-sm mx-auto mt-1">
                      Send the algorithmic detection signals and log attributes to generate an on-demand technical interpretation.
                    </p>
                  </div>

                  <button
                    onClick={() => handleGenerateAI(false)}
                    disabled={isGenerating}
                    className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium inline-flex items-center gap-2 shadow-lg shadow-purple-600/30 transition disabled:opacity-50"
                  >
                    {isGenerating ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Analyzing with AI...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Generate AI Explanation</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {error && (
                <div className="p-3 rounded-lg bg-red-900/30 border border-red-800 text-xs text-red-300">
                  {error}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Panel Footer */}
        <div className="p-4 bg-slate-900/90 border-t border-slate-800 flex justify-between items-center text-xs text-slate-500">
          <span>Smart Log Analyzer Inspector</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
