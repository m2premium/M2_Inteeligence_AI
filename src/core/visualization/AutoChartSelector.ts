/**
 * M2 Intelligence AI - Phase 17: Auto Chart Selector
 * Intelligently recommends the most appropriate visualization type based on data characteristics,
 * cardinality, statistical distributions, and user intent.
 */

import type {
  ChartType,
  DataValidationReport,
  AutoChartRecommendation,
} from '../contracts/visualization.js';
import type { IDeepNeuralIntelligenceEngine } from '../contracts/layers.js';

export class AutoChartSelector {
  constructor(private readonly neuralEngine?: IDeepNeuralIntelligenceEngine) {}

  public async recommend(
    report: DataValidationReport,
    userIntent?: string
  ): Promise<AutoChartRecommendation> {
    if (!report.isValid || report.columns.length === 0) {
      return {
        recommendedType: 'table',
        confidence: 0.95,
        rationale: 'Fallback to data table view due to incomplete or unstructured schema.',
        alternativeTypes: ['metric_kpi'],
        suggestedSeries: [],
        intentDetected: 'tabular',
      };
    }

    const numericCols = report.columns.filter((c) => c.inferredType === 'number');
    const dateCols = report.columns.filter((c) => c.inferredType === 'date');
    const categoricalCols = report.columns.filter((c) => c.inferredType === 'string' || c.inferredType === 'boolean');

    const intentLower = (userIntent || '').toLowerCase();

    // 1. Explicit Intent Parsing
    if (intentLower.includes('flow') || intentLower.includes('pipeline') || intentLower.includes('topology') || intentLower.includes('diagram') || intentLower.includes('architecture')) {
      return {
        recommendedType: 'diagram_flow',
        confidence: 0.92,
        rationale: 'User requested architectural topology, entity relationship, or pipeline flow visualization.',
        alternativeTypes: ['diagram_node', 'table'],
        suggestedSeries: [],
        intentDetected: 'topology',
      };
    }

    if (intentLower.includes('pie') || intentLower.includes('donut') || intentLower.includes('proportion') || intentLower.includes('share')) {
      const sliceCol = categoricalCols[0]?.name || report.columns[0]?.name || 'category';
      const metricCol = numericCols[0]?.name || 'value';
      return {
        recommendedType: intentLower.includes('donut') ? 'donut' : 'pie',
        confidence: 0.88,
        rationale: `Proportional composition requested: segmented by '${sliceCol}' measuring '${metricCol}'.`,
        alternativeTypes: ['bar', 'table'],
        suggestedXAxis: sliceCol,
        suggestedSeries: [metricCol],
        intentDetected: 'composition',
      };
    }

    if (intentLower.includes('radar') || intentLower.includes('spider') || intentLower.includes('skills') || intentLower.includes('multi-dimensional')) {
      return {
        recommendedType: 'radar',
        confidence: 0.9,
        rationale: 'Multi-attribute radar comparison detected for evaluating dimensions across categories.',
        alternativeTypes: ['bar', 'table'],
        suggestedXAxis: categoricalCols[0]?.name,
        suggestedSeries: numericCols.map((c) => c.name),
        intentDetected: 'comparison',
      };
    }

    if (intentLower.includes('scatter') || intentLower.includes('correlation') || intentLower.includes('cluster')) {
      return {
        recommendedType: 'scatter',
        confidence: 0.89,
        rationale: 'Correlation or cluster analysis requested between numeric axes.',
        alternativeTypes: ['line', 'table'],
        suggestedXAxis: numericCols[0]?.name,
        suggestedSeries: numericCols.slice(1).map((c) => c.name),
        intentDetected: 'relationship',
      };
    }

    if (intentLower.includes('dashboard') || intentLower.includes('executive') || intentLower.includes('kpi') || intentLower.includes('overview')) {
      return {
        recommendedType: 'dashboard',
        confidence: 0.94,
        rationale: 'High-level multi-panel dashboard requested combining aggregate KPIs, trends, and breakdowns.',
        alternativeTypes: ['bar', 'line', 'table'],
        suggestedSeries: numericCols.map((c) => c.name),
        intentDetected: 'tabular',
      };
    }

    // 2. Data Shape-Driven Heuristics

    // Heuristic A: Single row with multiple metrics -> KPI metrics card or dashboard
    if (report.rowCount === 1 && numericCols.length >= 1) {
      return {
        recommendedType: 'metric_kpi',
        confidence: 0.92,
        rationale: `Single record containing ${numericCols.length} key performance indicators.`,
        alternativeTypes: ['table', 'bar'],
        suggestedSeries: numericCols.map((c) => c.name),
        intentDetected: 'tabular',
      };
    }

    // Heuristic B: Time Series -> Line or Area Chart
    if (dateCols.length >= 1 && numericCols.length >= 1) {
      const timeCol = dateCols[0];
      const isAreaAppropriate = numericCols.length === 1 || intentLower.includes('volume') || intentLower.includes('area') || intentLower.includes('cumulative');
      return {
        recommendedType: isAreaAppropriate ? 'area' : 'line',
        confidence: 0.91,
        rationale: `Temporal time-series detected with '${timeCol.name}' as the chronological axis tracking ${numericCols.length} metric(s).`,
        alternativeTypes: isAreaAppropriate ? ['line', 'bar', 'table'] : ['area', 'bar', 'table'],
        suggestedXAxis: timeCol.name,
        suggestedSeries: numericCols.map((c) => c.name),
        intentDetected: 'trend',
      };
    }

    // Heuristic C: Categorical + 1-3 Numerics
    if (categoricalCols.length >= 1 && numericCols.length >= 1) {
      const primaryCat = categoricalCols[0];

      // If low cardinality (3 to 6 unique values) and 1 numeric -> Pie or Donut could work, Bar is also great
      if (primaryCat.uniqueCount >= 2 && primaryCat.uniqueCount <= 6 && numericCols.length === 1) {
        return {
          recommendedType: 'bar',
          confidence: 0.87,
          rationale: `Comparison of ${primaryCat.uniqueCount} distinct '${primaryCat.name}' categories measuring '${numericCols[0].name}'.`,
          alternativeTypes: ['pie', 'donut', 'table'],
          suggestedXAxis: primaryCat.name,
          suggestedSeries: [numericCols[0].name],
          intentDetected: 'comparison',
        };
      }

      // Standard Bar Chart for comparing categories
      return {
        recommendedType: 'bar',
        confidence: 0.89,
        rationale: `Comparative distribution of '${primaryCat.name}' across ${numericCols.length} numeric series.`,
        alternativeTypes: ['line', 'table', 'radar'],
        suggestedXAxis: primaryCat.name,
        suggestedSeries: numericCols.map((c) => c.name),
        intentDetected: 'comparison',
      };
    }

    // Heuristic D: 2+ Numeric columns without categorical -> Scatter plot or Line trend
    if (numericCols.length >= 2 && categoricalCols.length === 0) {
      return {
        recommendedType: 'line',
        confidence: 0.82,
        rationale: `Multiple numeric series without explicit categories; plotting progression across '${numericCols[0].name}'.`,
        alternativeTypes: ['scatter', 'bar', 'table'],
        suggestedXAxis: numericCols[0].name,
        suggestedSeries: numericCols.slice(1).map((c) => c.name),
        intentDetected: 'trend',
      };
    }

    // Default Fallback: Clean Data Table
    return {
      recommendedType: 'table',
      confidence: 0.85,
      rationale: 'High-density multi-type tabular data best inspected via structured data table.',
      alternativeTypes: ['bar', 'metric_kpi'],
      suggestedSeries: numericCols.map((c) => c.name),
      intentDetected: 'tabular',
    };
  }
}
