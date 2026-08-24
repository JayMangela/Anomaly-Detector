import React from 'react';
import { AnomalyDistributionItem } from '../types';
import { PieChart, AlertCircle } from 'lucide-react';

interface AnomalyDistributionProps {
  distribution: AnomalyDistributionItem[];
  selectedCategory?: string;
  onSelectCategory?: (category: string | undefined) => void;
}

export const AnomalyDistribution: React.FC<AnomalyDistributionProps> = ({
  distribution,
  selectedCategory,
  onSelectCategory,
}) => {
  if (!distribution || distribution.length === 0) {
    return (
      <div className="glass-card p-6 rounded-xl border border-slate-800/80 flex flex-col items-center justify-center h-full text-slate-500 text-sm">
        <AlertCircle className="w-8 h-8 text-slate-600 mb-2" />
        No anomaly distribution data.
      </div>
    );
  }

  const totalFlagged = distribution.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="glass-card p-5 rounded-xl border border-slate-800/80 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <PieChart className="w-4 h-4 text-purple-400" />
            <h2 className="text-sm font-semibold text-white tracking-wide">Anomaly Distribution</h2>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            {totalFlagged.toLocaleString()} total flags
          </span>
        </div>
        <p className="text-xs text-slate-400 mb-4">
          Breakdown of detected anomaly clusters by algorithmic signal type
        </p>

        <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
          {distribution.map((item) => {
            const isSelected = selectedCategory === item.name;
            return (
              <div
                key={item.name}
                onClick={() => onSelectCategory && onSelectCategory(isSelected ? undefined : item.name)}
                className={`p-2.5 rounded-lg border transition cursor-pointer ${
                  isSelected
                    ? 'bg-slate-800 border-blue-500/50 shadow-sm'
                    : 'bg-slate-900/40 border-slate-800/60 hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-200 flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.name}
                  </span>
                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    <span className="text-slate-400">{item.count}</span>
                    <span className="font-semibold text-slate-200">{item.percentage}%</span>
                  </div>
                </div>
                {/* Progress bar */}
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${item.percentage}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selectedCategory && (
        <div className="mt-3 pt-3 border-t border-slate-800 flex justify-between items-center text-xs">
          <span className="text-blue-400">Filtering: {selectedCategory}</span>
          <button
            onClick={() => onSelectCategory && onSelectCategory(undefined)}
            className="text-slate-400 hover:text-white underline text-[11px]"
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
};
