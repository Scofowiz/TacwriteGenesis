/**
 * Ending Index (T167)
 * 
 * Exports all two-stage ending components and utilities.
 */

// Types
export * from './types';

// Planning
export {
  createEndingPlan,
  suggestPlotPoints,
  suggestCharacterArcs,
  suggestThemes,
  type EndingPlannerContext,
} from './ending-planner';

// Stage Generation
export {
  generateStage1,
  generateStage2,
  generateEpilogue,
  type StageGeneratorContext,
} from './stage-generator';

// Controller
export {
  createEndingController,
  calculateEndingQuality,
  getEndingWordCount,
  type EndingControllerOptions,
  type EndingController,
} from './ending-controller';

// React Hook
export { useEnding, type UseEndingOptions, type UseEndingReturn } from './useEnding';

// UI Components
export { EndingWizard } from './EndingWizard';
export { StageReviewCard } from './StageReviewCard';
