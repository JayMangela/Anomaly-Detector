import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { TimelinePoint } from '../types';
import { Activity } from 'lucide-react';

interface TimelineChartProps {
  timeline: TimelinePoint[];
}

export const TimelineChart: React.FC<TimelineChartProps> = ({ timeline }) => {
  if (!timeline || timeline.length === 0) {
    return (
      <div className="glass-card p-6 rounded-xl border border-slate-800/80 flex flex-col items-center justify-center h-72 text-slate-500 text-sm">
        <Activity className="w-8 h-8 text-slate-600 mb-2" />
        No timeline telemetry available.
      </div>
    );
  }

  // Format timestamp for x-axis display
  const formattedData = timeline.map((p) => {
    // timestamp is "YYYY-MM-DD HH:mm"
    const timeOnly = p.timestamp.includes(' ') ? p.timestamp.split(' ')[1] : p.timestamp;
    return {
      ...p,
      displayTime: timeOnly,
    };
  });

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload as TimelinePoint;
      return (
        <div className="bg-slate-900/95 backdrop-blur-md p-3 rounded-lg border border-slate-700 shadow-xl text-xs space-y-1.5 min-w-[180px]">
          <div className="font-semibold text-slate-200 border-b border-slate-800 pb-1 font-mono">
            {data.timestamp}
          </div>
          <div className="flex justify-between items-center text-slate-300">
            <span>Total Ingested:</span>
            <span className="font-bold text-blue-400 font-mono">{data.total_logs}</span>
          </div>
          <div className="flex justify-between items-center text-slate-300">
            <span>Anomalies Flagged:</span>
            <span className="font-bold text-red-400 font-mono">{data.anomalies}</span>
          </div>
          <div className="flex justify-between items-center text-slate-300">
            <span>HTTP Errors:</span>
            <span className="font-bold text-orange-400 font-mono">{data.errors}</span>
          </div>
          <div className="flex justify-between items-center text-slate-300">
            <span>Avg Response:</span>
            <span className="font-bold text-emerald-400 font-mono">{data.avg_response_time} ms</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="glass-card p-5 rounded-xl border border-slate-800/80">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-sm font-semibold text-white tracking-wide">Activity & Anomaly Timeline</h2>
          <p className="text-xs text-slate-400">Total volume vs. algorithmic anomaly detections over time</p>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-blue-500/80" />
            <span className="text-slate-400">Total Logs</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-red-500" />
            <span className="text-slate-400 font-medium text-red-400">Anomalies</span>
          </div>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={formattedData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="totalLogsGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
            <XAxis
              dataKey="displayTime"
              stroke="#6B7280"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: '#374151' }}
            />
            <YAxis
              stroke="#6B7280"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: '#374151' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="total_logs"
              name="Total Logs"
              stroke="#3B82F6"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#totalLogsGradient)"
            />
            <Bar
              dataKey="anomalies"
              name="Anomalies"
              fill="#EF4444"
              radius={[3, 3, 0, 0]}
              barSize={6}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
