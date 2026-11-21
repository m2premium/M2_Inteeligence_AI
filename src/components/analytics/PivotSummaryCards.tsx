/**
 * M2 Intelligence AI - Pivot Dynamic Summary Metric Cards
 * Real-time calculation cards calculated strictly from real uploaded data:
 * TOTAL RECORDS, DATASETS, DATE MATCHES, GROUPS, METRIC TOTAL, AVERAGE.
 */

import React from 'react';
import {
  FileText,
  Database,
  CalendarCheck,
  Grid,
  Calculator,
  TrendingUp,
  Percent,
} from 'lucide-react';
import type { PivotSummaryMetrics, AggregationType } from '../../core/visualization/PivotEngine.js';

interface PivotSummaryCardsProps {
  summary: PivotSummaryMetrics;
  metricName: string;
  aggregation: AggregationType;
}

export const PivotSummaryCards: React.FC<PivotSummaryCardsProps> = ({
  summary,
  metricName,
  aggregation,
}) => {
  const cards = [
    {
      id: 'total_records',
      label: 'Filtered Records',
      value: summary.filteredRecordCount.toLocaleString(),
      subtext: `out of ${summary.totalRecordsLoaded.toLocaleString()} loaded`,
      icon: FileText,
      color: 'text-cyan-600 dark:text-cyan-400',
      bg: 'bg-cyan-500/10 border-cyan-500/20',
    },
    {
      id: 'datasets_count',
      label: 'Selected Datasets',
      value: summary.selectedDatasetsCount.toString(),
      subtext: summary.selectedDatasetsCount > 1 ? 'Combined / Compared' : 'Single source',
      icon: Database,
      color: 'text-indigo-600 dark:text-indigo-400',
      bg: 'bg-indigo-500/10 border-indigo-500/20',
    },
    {
      id: 'date_matches',
      label: 'Date Period Matches',
      value: summary.dateMatchesCount.toLocaleString(),
      subtext: 'records in active temporal window',
      icon: CalendarCheck,
      color: 'text-emerald-600 dark:text-emerald-400',
      bg: 'bg-emerald-500/10 border-emerald-500/20',
    },
    {
      id: 'groups_count',
      label: 'Pivot Matrix Groups',
      value: summary.groupsCount.toLocaleString(),
      subtext: 'unique dimension cells',
      icon: Grid,
      color: 'text-amber-600 dark:text-amber-400',
      bg: 'bg-amber-500/10 border-amber-500/20',
    },
  ];

  // Only display metric total if available
  if (summary.metricTotal !== null && aggregation !== 'COUNT' && aggregation !== 'DISTINCT_COUNT') {
    cards.push({
      id: 'metric_total',
      label: `${aggregation} (${metricName})`,
      value: summary.metricTotal.toLocaleString(undefined, { maximumFractionDigits: 2 }),
      subtext: `aggregated across filtered rows`,
      icon: Calculator,
      color: 'text-sky-600 dark:text-sky-400',
      bg: 'bg-sky-500/10 border-sky-500/20',
    });
  }

  // Only display average if available
  if (summary.metricAverage !== null && aggregation !== 'COUNT' && aggregation !== 'DISTINCT_COUNT') {
    cards.push({
      id: 'metric_avg',
      label: `Average (${metricName})`,
      value: summary.metricAverage.toLocaleString(undefined, { maximumFractionDigits: 2 }),
      subtext: `mean per non-null record`,
      icon: TrendingUp,
      color: 'text-teal-600 dark:text-teal-400',
      bg: 'bg-teal-500/10 border-teal-500/20',
    });
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.id}
            className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-2xl p-3 shadow-xs space-y-1"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-stone-600 dark:text-stone-400 truncate">
                {card.label}
              </span>
              <div className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${card.bg} ${card.color}`}>
                <Icon className="w-3 h-3" />
              </div>
            </div>
            <div className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 truncate">
              {card.value}
            </div>
            <p className="text-[10px] text-stone-600 dark:text-stone-400 truncate">
              {card.subtext}
            </p>
          </div>
        );
      })}
    </div>
  );
};
