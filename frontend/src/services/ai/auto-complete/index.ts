/**
 * Auto-Complete Index (T159)
 * 
 * Exports all auto-complete components and utilities.
 */

// Types
export * from './types';

// Core utilities
export {
  generateChunk,
  getRecentTextWindow,
  analyzeDocumentContext,
  type ChunkGeneratorContext,
  type GenerateChunkOptions,
} from './chunk-generator';

// Controller
export {
  createAutoCompleteController,
  getCombinedChunkText,
  calculateQualityMetrics,
  type CreateControllerOptions,
} from './auto-complete-controller';

// React hook
export { useAutoComplete, type UseAutoCompleteOptions, type UseAutoCompleteReturn } from './useAutoComplete';

// UI Components
export { AutoCompletePanel } from './AutoCompletePanel';
export { default as AutoCompletePanelDefault } from './AutoCompletePanel';
