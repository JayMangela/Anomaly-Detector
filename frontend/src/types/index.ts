export interface AnomalyBrief {
  id: number;
  anomaly_score: number;
  anomaly_category: string;
  detection_signals: string[];
  has_ai_explanation: boolean;
  ai_explanation?: string | null;
  likely_root_cause?: string | null;
  recommended_action?: string | null;
}

export interface Log {
  id: number;
  timestamp: string;
  source_ip: string;
  event_type: string;
  endpoint: string;
  method: string;
  status_code: number;
  severity: 'DEBUG' | 'INFO' | 'WARN' | 'WARNING' | 'ERROR' | 'CRITICAL' | 'FATAL';
  response_time_ms: number;
  message?: string | null;
  created_at: string;
  is_anomaly: boolean;
  anomaly?: AnomalyBrief | null;
}

export interface PaginatedLogs {
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  items: Log[];
}

export interface DashboardStats {
  total_logs: number;
  total_anomalies: number;
  anomaly_rate: number;
  critical_events: number;
  avg_response_time_ms: number;
  error_rate: number;
}

export interface TimelinePoint {
  timestamp: string;
  total_logs: number;
  anomalies: number;
  errors: number;
  avg_response_time: number;
}

export interface AnomalyDistributionItem {
  name: string;
  count: number;
  percentage: number;
  color: string;
}

export interface DashboardData {
  stats: DashboardStats;
  timeline: TimelinePoint[];
  distribution: AnomalyDistributionItem[];
  recent_anomalies: any[];
}

export interface UploadStats {
  total_rows: number;
  valid_rows: number;
  invalid_rows: number;
  anomalies_detected: number;
  errors: Array<{
    row: number;
    errors: string[];
    raw_data?: any;
  }>;
}

export interface AIExplanationResult {
  anomaly_id: number;
  log_id: number;
  ai_explanation: string;
  likely_root_cause: string;
  recommended_action: string;
  ai_generated_at: string;
  provider: string;
  model: string;
  cached: boolean;
}

export interface LogFilters {
  page: number;
  pageSize: number;
  severity?: string;
  anomaly?: boolean;
  sourceIp?: string;
  statusCode?: number;
  endpoint?: string;
  search?: string;
}
