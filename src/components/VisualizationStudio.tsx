/**
 * M2 Intelligence AI - Phase 17: Interactive Pivot Analysis Studio
 * Replaces the sample-based chart screen with a real data-driven Interactive Pivot Table Analysis Engine.
 * Operates strictly on real uploaded/imported datasets — zero mock data, zero synthetic fallbacks.
 */

import React from 'react';
import type { IVisualizationEngine } from '../core/contracts/visualization.js';
import { PivotAnalysisWorkspace } from './analytics/PivotAnalysisWorkspace.js';

interface VisualizationStudioProps {
  visualizationEngine: IVisualizationEngine;
  onOpenNav?: () => void;
}

export const VisualizationStudio: React.FC<VisualizationStudioProps> = () => {
  return (
    <div className="w-full h-full flex flex-col min-h-0 overflow-y-auto bg-stone-200/40 dark:bg-[#0c0c0c]">
      <PivotAnalysisWorkspace />
    </div>
  );
};
