import React, { useState, useEffect, useCallback } from 'react';
import { api } from './services/api';
import {
  DashboardData,
  PaginatedLogs,
  Log,
  LogFilters,
  AIExplanationResult,
  UploadStats,
} from './types';
import { Header } from './components/Header';
import { KPIStats } from './components/KPIStats';
import { TimelineChart } from './components/TimelineChart';
import { AnomalyDistribution } from './components/AnomalyDistribution';
import { FilterBar } from './components/FilterBar';
import { LogTable } from './components/LogTable';
import { AnomalyDetailPanel } from './components/AnomalyDetailPanel';
import { UploadModal } from './components/UploadModal';
import { EmptyState } from './components/EmptyState';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

export default function App() {
  // Application State
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [logsData, setLogsData] = useState<PaginatedLogs>({
    total: 0,
    page: 1,
    page_size: 50,
    total_pages: 0,
    items: [],
  });
  const [filters, setFilters] = useState<LogFilters>({
    page: 1,
    pageSize: 50,
  });
  const [selectedLog, setSelectedLog] = useState<Log | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const [aiConfigured, setAiConfigured] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Fetch Dashboard and Health
  const loadDashboard = useCallback(async () => {
    try {
      const [health, dash] = await Promise.all([api.getHealth(), api.getDashboardData()]);
      setAiConfigured(health.ai_configured);
      setDashboardData(dash);
    } catch (err: any) {
      console.error('Error loading dashboard data:', err);
    }
  }, []);

  // Fetch Logs with current filters
  const loadLogs = useCallback(async (currentFilters: LogFilters) => {
    setIsLoading(true);
    try {
      const data = await api.getLogs(currentFilters);
      setLogsData(data);
    } catch (err: any) {
      console.error('Error loading logs:', err);
      showToast('Failed to load logs from server', 'error');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial Load
  useEffect(() => {
    const init = async () => {
      await loadDashboard();
      await loadLogs(filters);
    };
    init();
  }, []);

  // Reload logs when filters change
  useEffect(() => {
    loadLogs(filters);
  }, [filters, loadLogs]);

  // Handlers
  const handleFilterChange = (updated: Partial<LogFilters>) => {
    setFilters((prev) => ({ ...prev, ...updated }));
  };

  const handleResetFilters = () => {
    setFilters({
      page: 1,
      pageSize: 50,
    });
  };

  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
  };

  const handleLoadDemo = async () => {
    setIsDemoLoading(true);
    try {
      const stats = await api.loadDemoDataset();
      showToast(`Demo loaded: ${stats.valid_rows.toLocaleString()} logs (${stats.anomalies_detected} anomalies)`);
      await loadDashboard();
      await loadLogs({ page: 1, pageSize: 50 });
    } catch (err: any) {
      showToast('Failed to load synthetic demo dataset', 'error');
    } finally {
      setIsDemoLoading(false);
    }
  };

  const handleClearDatabase = async () => {
    if (!window.confirm('Are you sure you want to reset all stored logs and anomalies?')) {
      return;
    }
    try {
      await api.clearDatabase();
      showToast('All logs and anomalies have been purged.');
      setSelectedLog(null);
      await loadDashboard();
      await loadLogs({ page: 1, pageSize: 50 });
    } catch (err: any) {
      showToast('Failed to clear database', 'error');
    }
  };

  const handleUploadSuccess = async (stats: UploadStats) => {
    showToast(`Uploaded ${stats.valid_rows.toLocaleString()} logs (${stats.anomalies_detected} anomalies flagged)`);
    await loadDashboard();
    await loadLogs({ page: 1, pageSize: 50 });
  };

  const handleExplanationGenerated = (logId: number, explanation: AIExplanationResult) => {
    // Update selected log state
    if (selectedLog && selectedLog.id === logId && selectedLog.anomaly) {
      setSelectedLog({
        ...selectedLog,
        anomaly: {
          ...selectedLog.anomaly,
          has_ai_explanation: true,
          ai_explanation: explanation.ai_explanation,
          likely_root_cause: explanation.likely_root_cause,
          recommended_action: explanation.recommended_action,
        },
      });
    }

    // Update in logs table array
    setLogsData((prev) => ({
      ...prev,
      items: prev.items.map((item) => {
        if (item.id === logId && item.anomaly) {
          return {
            ...item,
            anomaly: {
              ...item.anomaly,
              has_ai_explanation: true,
              ai_explanation: explanation.ai_explanation,
              likely_root_cause: explanation.likely_root_cause,
              recommended_action: explanation.recommended_action,
            },
          };
        }
        return item;
      }),
    }));

    showToast('AI root cause explanation generated.');
  };

  const totalLogsCount = dashboardData?.stats.total_logs || 0;

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col selection:bg-blue-600 selection:text-white">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-2xl border text-xs font-medium flex items-center gap-2.5 transition-all duration-300 ${
            toastMessage.type === 'success'
              ? 'bg-slate-900 border-emerald-500/50 text-emerald-300'
              : 'bg-slate-900 border-red-500/50 text-red-300'
          }`}
        >
          {toastMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400" />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Main Header */}
      <Header
        onUploadClick={() => setIsUploadOpen(true)}
        onLoadDemoClick={handleLoadDemo}
        onClearClick={handleClearDatabase}
        onRefreshClick={() => {
          loadDashboard();
          loadLogs(filters);
        }}
        isLoading={isLoading}
        isDemoLoading={isDemoLoading}
        aiConfigured={aiConfigured}
        totalLogs={totalLogsCount}
      />

      {/* Dashboard Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-6 space-y-6">
        {totalLogsCount === 0 && !isLoading ? (
          <EmptyState
            onLoadDemo={handleLoadDemo}
            onUpload={() => setIsUploadOpen(true)}
            isLoading={isDemoLoading}
          />
        ) : (
          <>
            {/* KPI Cards */}
            {dashboardData && <KPIStats stats={dashboardData.stats} />}

            {/* Charts Row: Timeline & Category Distribution */}
            {dashboardData && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                  <TimelineChart timeline={dashboardData.timeline} />
                </div>
                <div>
                  <AnomalyDistribution
                    distribution={dashboardData.distribution}
                    selectedCategory={filters.endpoint}
                    onSelectCategory={(cat) => handleFilterChange({ endpoint: cat, page: 1 })}
                  />
                </div>
              </div>
            )}

            {/* Filter Controls & Log Table */}
            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-white tracking-tight">System Logs & Detections</h2>
                  <p className="text-xs text-slate-400">
                    Click any entry to inspect raw attributes, algorithmic signals, and AI root cause analysis
                  </p>
                </div>
              </div>

              <FilterBar
                filters={filters}
                onFilterChange={handleFilterChange}
                onResetFilters={handleResetFilters}
                totalFiltered={logsData.total}
              />

              <LogTable
                logs={logsData.items}
                totalLogs={logsData.total}
                page={logsData.page}
                pageSize={logsData.page_size}
                totalPages={logsData.total_pages}
                onPageChange={handlePageChange}
                onSelectLog={(log) => setSelectedLog(log)}
                selectedLogId={selectedLog?.id}
                isLoading={isLoading}
              />
            </div>
          </>
        )}
      </main>

      {/* Anomaly / Log Detail Drawer */}
      <AnomalyDetailPanel
        log={selectedLog}
        onClose={() => setSelectedLog(null)}
        onExplanationGenerated={handleExplanationGenerated}
      />

      {/* CSV Upload Modal */}
      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onUploadSuccess={handleUploadSuccess}
      />
    </div>
  );
}
