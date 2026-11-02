/**
 * M2 Intelligence AI - Phase 17: Visualization & Chart Engine Contracts
 * Standardized data intake, validation, auto-recommendation, layout, rendering & export specs.
 */

import type { IEngine } from './engine.js';

export type ChartType =
  | 'bar'
  | 'line'
  | 'area'
  | 'scatter'
  | 'pie'
  | 'donut'
  | 'radar'
  | 'heatmap'
  | 'table'
  | 'dashboard'
  | 'diagram_flow'
  | 'diagram_node'
  | 'metric_kpi';

export type DataSourceType =
  | 'user_input'
  | 'file_upload'
  | 'database'
  | 'knowledge_engine'
  | 'authorized_api';

export type ExportFormat = 'json' | 'csv' | 'svg' | 'png' | 'html';

export interface DataSeriesSpec {
  readonly key: string;
  readonly name: string;
  readonly color?: string;
  readonly yAxisIndex?: number;
  readonly type?: 'monotone' | 'linear' | 'step';
}

export interface AxisConfig {
  readonly dataKey?: string;
  readonly label?: string;
  readonly unit?: string;
  readonly domain?: [number | string, number | string];
  readonly tickCount?: number;
}

export interface DiagramNode {
  readonly id: string;
  readonly label: string;
  readonly category?: string;
  readonly status?: 'active' | 'healthy' | 'warning' | 'error';
  readonly x?: number;
  readonly y?: number;
}

export interface DiagramEdge {
  readonly id: string;
  readonly source: string;
  readonly target: string;
  readonly label?: string;
  readonly bidirectional?: boolean;
}

export interface RawVisualizationData {
  readonly source: DataSourceType;
  readonly rawContent: string | Record<string, unknown>[] | Record<string, unknown>;
  readonly mimeType?: string;
  readonly label?: string;
}

export interface ValidatedDataColumn {
  readonly name: string;
  readonly inferredType: 'number' | 'string' | 'date' | 'boolean' | 'unknown';
  readonly nullCount: number;
  readonly uniqueCount: number;
  readonly sampleValues: readonly unknown[];
  readonly min?: number;
  readonly max?: number;
}

export interface DataValidationReport {
  readonly isValid: boolean;
  readonly rowCount: number;
  readonly columnCount: number;
  readonly columns: readonly ValidatedDataColumn[];
  readonly missingValuesCount: number;
  readonly conflictingValuesCount: number;
  readonly warnings: readonly string[];
  readonly cleansedRows: readonly Record<string, unknown>[];
}

export interface AutoChartRecommendation {
  readonly recommendedType: ChartType;
  readonly confidence: number;
  readonly rationale: string;
  readonly alternativeTypes: readonly ChartType[];
  readonly suggestedXAxis?: string;
  readonly suggestedSeries: readonly string[];
  readonly intentDetected: 'comparison' | 'distribution' | 'trend' | 'relationship' | 'composition' | 'topology' | 'tabular';
}

export interface VisualizationConfig {
  readonly xAxis?: AxisConfig;
  readonly yAxis?: AxisConfig;
  readonly series?: readonly DataSeriesSpec[];
  readonly colorPalette?: readonly string[];
  readonly title?: string;
  readonly subtitle?: string;
  readonly showLegend?: boolean;
  readonly showGrid?: boolean;
  readonly showTooltip?: boolean;
  readonly isResponsive?: boolean;
  readonly height?: number;
  readonly width?: number;
}

export interface VisualizationSpec {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
  readonly type: ChartType;
  readonly data: readonly Record<string, unknown>[];
  readonly config: VisualizationConfig;
  readonly diagramNodes?: readonly DiagramNode[];
  readonly diagramEdges?: readonly DiagramEdge[];
  readonly provenance: {
    readonly source: DataSourceType;
    readonly timestamp: number;
    readonly validated: boolean;
    readonly engineSource: string;
    readonly apiProviderId?: string;
  };
}

export interface DashboardMetricKPI {
  readonly id: string;
  readonly label: string;
  readonly value: number | string;
  readonly changePercent?: number;
  readonly trend?: 'up' | 'down' | 'neutral';
  readonly unit?: string;
}

export interface DashboardPanelSpec {
  readonly id: string;
  readonly title: string;
  readonly colSpan: 1 | 2 | 3 | 4;
  readonly visualization: VisualizationSpec;
}

export interface DashboardSpec {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
  readonly metrics: readonly DashboardMetricKPI[];
  readonly panels: readonly DashboardPanelSpec[];
  readonly updatedAt: number;
}

export interface GenerateVisualizationRequest {
  readonly title?: string;
  readonly rawData: RawVisualizationData;
  readonly targetType?: ChartType;
  readonly userIntent?: string;
  readonly configOverrides?: Partial<VisualizationConfig>;
}

export interface ExportVisualizationResult {
  readonly id: string;
  readonly format: ExportFormat;
  readonly filename: string;
  readonly mimeType: string;
  readonly dataContent: string; // Base64, raw SVG string, or formatted text
  readonly byteSize: number;
}

export interface DataSourceDescriptor {
  readonly id: string;
  readonly name: string;
  readonly type: DataSourceType;
  readonly isAvailable: boolean;
  readonly description: string;
  readonly sampleAvailable?: boolean;
}

export interface IVisualizationEngine extends IEngine {
  validateAndCleanseData(input: RawVisualizationData): Promise<DataValidationReport>;
  recommendChartType(report: DataValidationReport, userIntent?: string): Promise<AutoChartRecommendation>;
  generateVisualization(request: GenerateVisualizationRequest): Promise<VisualizationSpec>;
  generateDashboard(title: string, dataSpecs: readonly GenerateVisualizationRequest[], metrics?: readonly DashboardMetricKPI[]): Promise<DashboardSpec>;
  exportVisualization(spec: VisualizationSpec, format: ExportFormat): Promise<ExportVisualizationResult>;
  listRegisteredDataSources(): readonly DataSourceDescriptor[];
  ingestFromKnowledgeEngine(query: string): Promise<RawVisualizationData>;
}
