import React from "react";

interface BarItem {
  label: string;
  value: number;
  colorClass?: string;
}

export const HorizontalBarChart: React.FC<{ items: BarItem[]; emptyLabel: string }> = ({
  items,
  emptyLabel,
}) => {
  if (items.length === 0) {
    return <p className="text-sm text-gray-500">{emptyLabel}</p>;
  }

  const max = Math.max(...items.map((i) => i.value), 1);

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const pct = Math.round((item.value / max) * 100);
        return (
          <div key={item.label}>
            <div className="mb-1 flex items-center justify-between text-sm font-medium text-gray-700">
              <span className="truncate pr-2">{item.label}</span>
              <span className="font-bold text-forest-900">{item.value}</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-forest-50">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  item.colorClass || "bg-forest-700"
                }`}
                style={{ width: `${Math.max(pct, 6)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const HealthDonutSummary: React.FC<{
  healthy: number;
  diseased: number;
  uncertain: number;
  labels: { healthy: string; diseased: string; uncertain: string };
}> = ({ healthy, diseased, uncertain, labels }) => {
  const total = Math.max(healthy + diseased + uncertain, 1);
  const healthyPct = (healthy / total) * 100;
  const diseasedPct = (diseased / total) * 100;
  const uncertainPct = (uncertain / total) * 100;

  return (
    <div className="space-y-4">
      <div className="flex h-5 w-full overflow-hidden rounded-full bg-gray-100">
        {healthy > 0 && (
          <div
            className="bg-emerald-600 transition-all"
            style={{ width: `${healthyPct}%` }}
            title={`${labels.healthy}: ${healthy}`}
          />
        )}
        {diseased > 0 && (
          <div
            className="bg-amber-500 transition-all"
            style={{ width: `${diseasedPct}%` }}
            title={`${labels.diseased}: ${diseased}`}
          />
        )}
        {uncertain > 0 && (
          <div
            className="bg-gray-400 transition-all"
            style={{ width: `${uncertainPct}%` }}
            title={`${labels.uncertain}: ${uncertain}`}
          />
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 text-center text-xs sm:text-sm">
        <div className="rounded-xl bg-emerald-50 p-2.5">
          <div className="font-bold text-emerald-800">{healthy}</div>
          <div className="text-gray-600">{labels.healthy}</div>
        </div>
        <div className="rounded-xl bg-amber-50 p-2.5">
          <div className="font-bold text-amber-800">{diseased}</div>
          <div className="text-gray-600">{labels.diseased}</div>
        </div>
        <div className="rounded-xl bg-gray-100 p-2.5">
          <div className="font-bold text-gray-800">{uncertain}</div>
          <div className="text-gray-600">{labels.uncertain}</div>
        </div>
      </div>
    </div>
  );
};
