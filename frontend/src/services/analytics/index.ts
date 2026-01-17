/**
 * Analytics Index (T183)
 * 
 * Exports all analytics components and utilities.
 */

// Types
export * from './types';

// Tracker
export {
  createAnalyticsTracker,
  getAnalyticsTracker,
  getAnalyticsDB,
  type AnalyticsTracker,
} from './tracker';

// Aggregator
export {
  getDailyStatsRange,
  getDocumentStats,
  getAllDocumentStats,
  getStreakInfo,
  getGoalProgress,
  getAnalyticsSummary,
  getWritingPatterns,
} from './aggregator';

// React Hook
export { useAnalytics, type UseAnalyticsOptions, type UseAnalyticsReturn } from './useAnalytics';

// UI Components
export { AnalyticsDashboard } from './AnalyticsDashboard';
export { GoalSettings } from './GoalSettings';
export { WordCountWidget } from './WordCountWidget';
export { StreakDisplay } from './StreakDisplay';
