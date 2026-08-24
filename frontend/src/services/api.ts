import {
  DashboardData,
  PaginatedLogs,
  Log,
  UploadStats,
  AIExplanationResult,
  LogFilters
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export const api = {
  async getHealth(): Promise<{ status: string; service: string; ai_configured: boolean }> {
    const res = await fetch(`${API_BASE}/health`);
    if (!res.ok) throw new Error(`Health check failed: ${res.statusText}`);
    return res.json();
  },

  async getDashboardData(): Promise<DashboardData> {
    const res = await fetch(`${API_BASE}/dashboard/stats`);
    if (!res.ok) throw new Error(`Failed to fetch dashboard data: ${res.statusText}`);
    return res.json();
  },

  async getLogs(filters: LogFilters): Promise<PaginatedLogs> {
    const params = new URLSearchParams();
    params.append('page', filters.page.toString());
    params.append('page_size', filters.pageSize.toString());

    if (filters.severity) params.append('severity', filters.severity);
    if (filters.anomaly !== undefined) params.append('anomaly', filters.anomaly.toString());
    if (filters.sourceIp) params.append('source_ip', filters.sourceIp);
    if (filters.statusCode) params.append('status_code', filters.statusCode.toString());
    if (filters.endpoint) params.append('endpoint', filters.endpoint);
    if (filters.search) params.append('search', filters.search);

    const res = await fetch(`${API_BASE}/logs?${params.toString()}`);
    if (!res.ok) throw new Error(`Failed to fetch logs: ${res.statusText}`);
    return res.json();
  },

  async getLogById(id: number): Promise<Log> {
    const res = await fetch(`${API_BASE}/logs/${id}`);
    if (!res.ok) throw new Error(`Failed to fetch log #${id}: ${res.statusText}`);
    return res.json();
  },

  async uploadCSV(file: File): Promise<UploadStats> {
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch(`${API_BASE}/logs/upload`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || 'Failed to upload CSV');
    }
    return res.json();
  },

  async loadDemoDataset(): Promise<UploadStats> {
    const res = await fetch(`${API_BASE}/logs/demo`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Failed to load demo dataset');
    return res.json();
  },

  async clearDatabase(): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/logs/clear`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to clear database');
    return res.json();
  },

  async explainAnomaly(anomalyId: number, forceRefresh: boolean = false): Promise<AIExplanationResult> {
    const url = `${API_BASE}/anomalies/${anomalyId}/explain${forceRefresh ? '?force_refresh=true' : ''}`;
    const res = await fetch(url, {
      method: 'POST',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || 'Failed to generate AI explanation');
    }
    return res.json();
  }
};
