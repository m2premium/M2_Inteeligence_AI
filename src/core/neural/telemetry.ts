/**
 * M2 Intelligence AI - Neural Execution Telemetry & Diagnostics
 * Stable implementation of INeuralTelemetryDiagnostics.
 * Records stage-by-stage timings, execution counters, confidence aggregates,
 * and produces health diagnostic reports.
 */

import type {
  INeuralTelemetryDiagnostics,
  InferenceResult,
  NeuralDiagnosticsReport,
  StageLatencyStats,
} from '../contracts/neural.js';

interface RawStageData {
  callCount: number;
  totalDurationMs: number;
  minDurationMs: number;
  maxDurationMs: number;
}

export class NeuralTelemetryDiagnostics implements INeuralTelemetryDiagnostics {
  private totalInferences: number = 0;
  private totalTokensProcessed: number = 0;
  private offlineInferences: number = 0;
  private remoteInferences: number = 0;
  private totalLatencyAccumulator: number = 0;
  private confidenceAccumulator: number = 0;
  private lastInferenceTimestamp: number | null = null;
  private readonly stageData: Map<string, RawStageData> = new Map();
  private activeLayerCount: number = 4;

  public setActiveLayerCount(count: number): void {
    this.activeLayerCount = count;
  }

  public recordStageTiming(stageName: string, durationMs: number): void {
    const existing = this.stageData.get(stageName) || {
      callCount: 0,
      totalDurationMs: 0,
      minDurationMs: Infinity,
      maxDurationMs: 0,
    };

    existing.callCount += 1;
    existing.totalDurationMs += durationMs;
    existing.minDurationMs = Math.min(existing.minDurationMs, durationMs);
    existing.maxDurationMs = Math.max(existing.maxDurationMs, durationMs);

    this.stageData.set(stageName, existing);
  }

  public recordInference(result: InferenceResult): void {
    this.totalInferences += 1;
    this.totalTokensProcessed += result.totalTokens;
    this.totalLatencyAccumulator += result.totalLatencyMs;
    this.confidenceAccumulator += result.confidence.calibratedConfidence;
    this.lastInferenceTimestamp = Date.now();

    if (result.executedOffline) {
      this.offlineInferences += 1;
    } else {
      this.remoteInferences += 1;
    }

    for (const stage of result.stageTimings) {
      this.recordStageTiming(stage.stageName, stage.durationMs);
    }
  }

  public getDiagnostics(): NeuralDiagnosticsReport {
    const stageBreakdown: StageLatencyStats[] = [];
    for (const [stageName, data] of this.stageData.entries()) {
      const mean =
        data.callCount > 0 ? Number((data.totalDurationMs / data.callCount).toFixed(2)) : 0;
      stageBreakdown.push({
        stageName,
        callCount: data.callCount,
        totalDurationMs: Number(data.totalDurationMs.toFixed(2)),
        meanDurationMs: mean,
        minDurationMs: data.minDurationMs === Infinity ? 0 : Number(data.minDurationMs.toFixed(2)),
        maxDurationMs: Number(data.maxDurationMs.toFixed(2)),
      });
    }

    const avgLatency =
      this.totalInferences > 0
        ? Number((this.totalLatencyAccumulator / this.totalInferences).toFixed(2))
        : 0;

    const avgConfidence =
      this.totalInferences > 0
        ? Number((this.confidenceAccumulator / this.totalInferences).toFixed(4))
        : 0;

    return {
      totalInferences: this.totalInferences,
      totalTokensProcessed: this.totalTokensProcessed,
      offlineInferences: this.offlineInferences,
      remoteInferences: this.remoteInferences,
      averageLatencyMs: avgLatency,
      averageConfidence: avgConfidence,
      stageLatencyBreakdown: stageBreakdown,
      activeLayerCount: this.activeLayerCount,
      lastInferenceTimestamp: this.lastInferenceTimestamp,
      systemHealth: 'healthy',
    };
  }

  public resetDiagnostics(): void {
    this.totalInferences = 0;
    this.totalTokensProcessed = 0;
    this.offlineInferences = 0;
    this.remoteInferences = 0;
    this.totalLatencyAccumulator = 0;
    this.confidenceAccumulator = 0;
    this.lastInferenceTimestamp = null;
    this.stageData.clear();
  }
}
