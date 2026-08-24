import React, { useState, useRef } from 'react';
import { Upload, X, CheckCircle, AlertTriangle, FileText, RefreshCw, Database } from 'lucide-react';
import { api } from '../services/api';
import { UploadStats } from '../types';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUploadSuccess: (stats: UploadStats) => void;
}

export const UploadModal: React.FC<UploadModalProps> = ({
  isOpen,
  onClose,
  onUploadSuccess,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<UploadStats | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const selected = e.dataTransfer.files[0];
      if (selected.name.endsWith('.csv') || selected.name.endsWith('.txt')) {
        setFile(selected);
        setError(null);
      } else {
        setError('Please drop a valid .csv log file.');
      }
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setIsUploading(true);
    setError(null);

    try {
      const result = await api.uploadCSV(file);
      setStats(result);
      onUploadSuccess(result);
    } catch (err: any) {
      setError(err.message || 'Failed to upload and process CSV file.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setStats(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-lg glass-panel rounded-2xl p-6 shadow-2xl border border-slate-800 relative">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Upload Log Dataset</h3>
              <p className="text-xs text-slate-400">Ingest CSV for programmatic anomaly analysis</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Upload Success View */}
        {stats ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-900/40 text-center">
              <div className="w-10 h-10 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto mb-2">
                <CheckCircle className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-white">Log Processing Complete</h4>
              <p className="text-xs text-slate-400 mt-0.5">
                Dataset successfully parsed and analyzed by Isolation Forest engine
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800">
                <span className="text-slate-500 block">Total Rows Processed</span>
                <span className="text-base font-bold text-white font-mono">{stats.total_rows.toLocaleString()}</span>
              </div>
              <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800">
                <span className="text-slate-500 block">Valid Logs Ingested</span>
                <span className="text-base font-bold text-emerald-400 font-mono">{stats.valid_rows.toLocaleString()}</span>
              </div>
              <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800">
                <span className="text-slate-500 block">Rejected Malformed Rows</span>
                <span className={`text-base font-bold font-mono ${stats.invalid_rows > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
                  {stats.invalid_rows.toLocaleString()}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-900/80 border border-red-900/30 glow-anomaly">
                <span className="text-red-400 block">Anomalies Detected</span>
                <span className="text-base font-bold text-red-400 font-mono">{stats.anomalies_detected.toLocaleString()}</span>
              </div>
            </div>

            {stats.errors && stats.errors.length > 0 && (
              <div className="p-3 rounded-lg bg-amber-950/20 border border-amber-900/40 text-xs">
                <div className="flex items-center gap-1.5 text-amber-400 font-semibold mb-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Validation Notices ({stats.errors.length})</span>
                </div>
                <div className="max-h-24 overflow-y-auto space-y-1 text-slate-300 font-mono text-[11px]">
                  {stats.errors.map((e, idx) => (
                    <div key={idx}>Row {e.row}: {e.errors.join(', ')}</div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={handleReset}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition"
              >
                Upload Another File
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition shadow-lg shadow-blue-600/30"
              >
                Explore Dashboard
              </button>
            </div>
          </div>
        ) : (
          /* Dropzone View */
          <div className="space-y-4">
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition flex flex-col items-center justify-center gap-3 ${
                isDragging
                  ? 'border-blue-500 bg-blue-500/10'
                  : file
                  ? 'border-emerald-500/50 bg-emerald-500/5'
                  : 'border-slate-800 hover:border-slate-700 bg-slate-900/40'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt"
                onChange={handleFileSelect}
                className="hidden"
              />

              {file ? (
                <>
                  <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white font-mono">{file.name}</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {(file.size / 1024).toFixed(1)} KB — Ready to ingest
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-12 h-12 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center">
                    <Upload className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-white">
                      Drop your CSV log file here, or <span className="text-blue-400 underline">browse</span>
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Expected columns: timestamp, source_ip, endpoint, status_code, severity, response_time_ms
                    </p>
                  </div>
                </>
              )}
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-900/20 border border-red-800 text-xs text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={onClose}
                disabled={isUploading}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition"
              >
                Cancel
              </button>
              <button
                onClick={handleUpload}
                disabled={!file || isUploading}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-medium flex items-center gap-2 transition shadow-lg shadow-blue-600/30"
              >
                {isUploading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Analyzing Logs...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />
                    <span>Process & Detect</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
