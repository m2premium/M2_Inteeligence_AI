/**
 * M2 Intelligence AI - Phase 17: Chart Result Store
 * Centralized store for the active/latest generated visualization chart and its AI response.
 * Bridges Chart generation from both Chat Orchestration and Visualization Studio.
 */

import type { VisualizationSpec } from '../contracts/visualization.js';

export interface ChartResult {
  readonly id: string;
  readonly spec: VisualizationSpec;
  readonly responseText?: string;
  readonly prompt?: string;
  readonly timestamp: number;
}

export class ChartResultStore {
  private static instance: ChartResultStore;
  private currentChart: ChartResult | null = null;
  private subscribers: Set<(chart: ChartResult | null) => void> = new Set();

  private constructor() {}

  public static getInstance(): ChartResultStore {
    if (!ChartResultStore.instance) {
      ChartResultStore.instance = new ChartResultStore();
    }
    return ChartResultStore.instance;
  }

  public getLatestChart(): ChartResult | null {
    return this.currentChart;
  }

  public setLatestChart(chart: Omit<ChartResult, 'id' | 'timestamp'> & { id?: string; timestamp?: number }): void {
    this.currentChart = {
      id: chart.id || `chart-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      spec: chart.spec,
      responseText: chart.responseText,
      prompt: chart.prompt,
      timestamp: chart.timestamp || Date.now(),
    };
    this.notifySubscribers();
  }

  public clearChart(): void {
    this.currentChart = null;
    this.notifySubscribers();
  }

  public subscribe(callback: (chart: ChartResult | null) => void): () => void {
    this.subscribers.add(callback);
    return () => {
      this.subscribers.delete(callback);
    };
  }

  private notifySubscribers(): void {
    for (const sub of this.subscribers) {
      try {
        sub(this.currentChart);
      } catch (err) {
        console.error('[ChartResultStore] Subscriber error:', err);
      }
    }
  }
}
