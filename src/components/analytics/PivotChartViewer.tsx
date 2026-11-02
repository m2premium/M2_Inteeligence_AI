/**
 * M2 Intelligence AI - Pivot Chart Viewer
 * Directly visualizes the calculated Pivot Matrix Result into vector charts.
 * Supports: Bar, Line, Area, Pie, Radar, Scatter.
 * 100% data-driven from the real pivot result — zero fake chart data.
 */

import React, { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { BarChart3, TrendingUp, PieChart as PieIcon, Activity, Sparkles } from 'lucide-react';
import type { PivotMatrixResult, AggregationType } from '../../core/visualization/PivotEngine.js';

export type PivotChartType = 'bar' | 'line' | 'area' | 'pie' | 'radar' | 'scatter';

interface PivotChartViewerProps {
  matrix: PivotMatrixResult;
  rowDimension: string;
  colDimension?: string;
  valueMetric: string;
  aggregation: AggregationType;
}

const PALETTE = [
  '#06b6d4', // Cyan
  '#6366f1', // Indigo
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#ec4899', // Pink
  '#8b5cf6', // Violet
  '#14b8a6', // Teal
  '#f97316', // Orange
];

export const PivotChartViewer: React.FC<PivotChartViewerProps> = ({
  matrix,
  rowDimension,
  colDimension,
  valueMetric,
  aggregation,
}) => {
  const [chartType, setChartType] = useState<PivotChartType>('bar');

  // Transform PivotMatrix into Recharts series data
  // Each item in chartData corresponds to a rowKey
  const chartData = React.useMemo(() => {
    return matrix.rowKeys.map((rKey) => {
      const item: Record<string, unknown> = {
        [rowDimension]: rKey,
        records: matrix.rowCounts[rKey] || 0,
        total: matrix.rowTotals[rKey]?.value ?? 0,
      };

      for (const cKey of matrix.colKeys) {
        item[cKey] = matrix.cells[rKey]?.[cKey]?.value ?? 0;
      }

      return item;
    });
  }, [matrix, rowDimension]);

  // Pie chart formatted data
  const pieData = React.useMemo(() => {
    return matrix.rowKeys
      .map((rKey, idx) => ({
        name: rKey,
        value: matrix.rowTotals[rKey]?.value ?? 0,
        color: PALETTE[idx % PALETTE.length],
      }))
      .filter((d) => d.value !== null && d.value > 0);
  }, [matrix]);

  if (matrix.rowKeys.length === 0) {
    return (
      <div className="p-8 text-center bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl">
        <BarChart3 className="w-8 h-8 text-stone-400 mx-auto mb-2" />
        <h4 className="text-sm font-semibold text-stone-800 dark:text-stone-200">
          No Data to Chart
        </h4>
        <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
          Adjust filters to produce chart points.
        </p>
      </div>
    );
  }

  const seriesKeys = matrix.colKeys;

  return (
    <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 shadow-xs space-y-4">
      {/* Chart Type Selector Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-stone-100 dark:border-stone-800">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100">
              Pivot Chart Projection
            </h3>
            <p className="text-[11px] text-stone-500 dark:text-stone-400">
              Visualizing {aggregation} of {valueMetric} grouped by {rowDimension}
            </p>
          </div>
        </div>

        {/* Chart Type Toggle Pills */}
        <div className="flex items-center space-x-1 p-1 bg-stone-100 dark:bg-stone-800 rounded-xl">
          {(['bar', 'line', 'area', 'pie', 'radar', 'scatter'] as PivotChartType[]).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setChartType(type)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg uppercase tracking-wider transition cursor-pointer ${
                chartType === type
                  ? 'bg-white dark:bg-stone-900 text-cyan-600 dark:text-cyan-400 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="w-full h-80 sm:h-96">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === 'bar' ? (
            <BarChart data={chartData} margin={{ top: 20, right: 30, left: 10, bottom: 25 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey={rowDimension} tick={{ fontSize: 11 }} angle={-25} textAnchor="end" height={50} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(23, 23, 23, 0.9)',
                  borderColor: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              {seriesKeys.map((cKey, idx) => (
                <Bar
                  key={cKey}
                  dataKey={cKey}
                  fill={PALETTE[idx % PALETTE.length]}
                  radius={[4, 4, 0, 0]}
                />
              ))}
            </BarChart>
          ) : chartType === 'line' ? (
            <LineChart data={chartData} margin={{ top: 20, right: 30, left: 10, bottom: 25 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey={rowDimension} tick={{ fontSize: 11 }} angle={-25} textAnchor="end" height={50} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(23, 23, 23, 0.9)',
                  borderColor: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              {seriesKeys.map((cKey, idx) => (
                <Line
                  key={cKey}
                  type="monotone"
                  dataKey={cKey}
                  stroke={PALETTE[idx % PALETTE.length]}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              ))}
            </LineChart>
          ) : chartType === 'area' ? (
            <AreaChart data={chartData} margin={{ top: 20, right: 30, left: 10, bottom: 25 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey={rowDimension} tick={{ fontSize: 11 }} angle={-25} textAnchor="end" height={50} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(23, 23, 23, 0.9)',
                  borderColor: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              {seriesKeys.map((cKey, idx) => (
                <Area
                  key={cKey}
                  type="monotone"
                  dataKey={cKey}
                  fill={PALETTE[idx % PALETTE.length]}
                  stroke={PALETTE[idx % PALETTE.length]}
                  fillOpacity={0.25}
                />
              ))}
            </AreaChart>
          ) : chartType === 'pie' ? (
            <PieChart>
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(23, 23, 23, 0.9)',
                  borderColor: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Pie
                data={pieData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={110}
                innerRadius={50}
                paddingAngle={3}
                label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          ) : chartType === 'radar' ? (
            <RadarChart outerRadius={90} data={chartData}>
              <PolarGrid opacity={0.3} />
              <PolarAngleAxis dataKey={rowDimension} tick={{ fontSize: 11 }} />
              <PolarRadiusAxis tick={{ fontSize: 10 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(23, 23, 23, 0.9)',
                  borderColor: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '12px',
                }}
              />
              {seriesKeys.map((cKey, idx) => (
                <Radar
                  key={cKey}
                  name={cKey}
                  dataKey={cKey}
                  stroke={PALETTE[idx % PALETTE.length]}
                  fill={PALETTE[idx % PALETTE.length]}
                  fillOpacity={0.35}
                />
              ))}
              <Legend wrapperStyle={{ fontSize: '11px' }} />
            </RadarChart>
          ) : (
            /* Scatter chart */
            <ScatterChart margin={{ top: 20, right: 30, left: 10, bottom: 25 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey={rowDimension} tick={{ fontSize: 11 }} height={50} />
              <YAxis dataKey="total" tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(23, 23, 23, 0.9)',
                  borderColor: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '12px',
                }}
              />
              <Scatter name={valueMetric} data={chartData} fill="#06b6d4" />
            </ScatterChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
};
