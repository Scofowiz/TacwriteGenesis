/**
 * Narrative Actions Index
 * 
 * Exports all narrative mode actions.
 */

// Types
export * from './types';

// Continue Mode Actions
export { default as continueStoryAction } from './continue-story';
export { default as autoCompleteAction, autoComplete } from './auto-complete';
export { default as beginEndingAction, getEndingToneDescriptions, getEndingStyleDescriptions } from './begin-ending';

// Branch Mode Actions
export { default as explorePathAction } from './explore-path';
export { default as altEndingAction } from './alt-ending';

// Deepen Mode Actions
export { default as addDepthAction } from './add-depth';
export { default as innerThoughtsAction } from './inner-thoughts';
export { default as sensoryDetailsAction } from './sensory-details';
export { default as worldBuildingAction } from './world-building';

// Transform Mode Actions
export { default as noirStyleAction } from './noir-style';
export { default as stagePlayAction } from './stage-play';
export { default as newsReportAction } from './news-report';
export { default as poetryAction } from './poetry';

// Analyze Mode Actions
export { default as themeAnalysisAction } from './theme-analysis';
export { default as pacingAnalysisAction } from './pacing-analysis';
export { default as characterAnalysisAction } from './character-analysis';
export { default as proseStyleAction } from './prose-style';

// Action registry
import { NarrativeAction, NarrativeMode } from './types';
import continueStoryAction from './continue-story';
import autoCompleteAction from './auto-complete';
import beginEndingAction from './begin-ending';
import explorePathAction from './explore-path';
import altEndingAction from './alt-ending';
import addDepthAction from './add-depth';
import innerThoughtsAction from './inner-thoughts';
import sensoryDetailsAction from './sensory-details';
import worldBuildingAction from './world-building';
import noirStyleAction from './noir-style';
import stagePlayAction from './stage-play';
import newsReportAction from './news-report';
import poetryAction from './poetry';
import themeAnalysisAction from './theme-analysis';
import pacingAnalysisAction from './pacing-analysis';
import characterAnalysisAction from './character-analysis';
import proseStyleAction from './prose-style';

export const ALL_ACTIONS: NarrativeAction[] = [
  // Continue
  continueStoryAction,
  autoCompleteAction,
  beginEndingAction,
  // Branch
  explorePathAction,
  altEndingAction,
  // Deepen
  addDepthAction,
  innerThoughtsAction,
  sensoryDetailsAction,
  worldBuildingAction,
  // Transform
  noirStyleAction,
  stagePlayAction,
  newsReportAction,
  poetryAction,
  // Analyze
  themeAnalysisAction,
  pacingAnalysisAction,
  characterAnalysisAction,
  proseStyleAction,
];

export const ACTIONS_BY_MODE: Record<NarrativeMode, NarrativeAction[]> = {
  continue: [continueStoryAction, autoCompleteAction, beginEndingAction],
  branch: [explorePathAction, altEndingAction],
  deepen: [addDepthAction, innerThoughtsAction, sensoryDetailsAction, worldBuildingAction],
  transform: [noirStyleAction, stagePlayAction, newsReportAction, poetryAction],
  analyze: [themeAnalysisAction, pacingAnalysisAction, characterAnalysisAction, proseStyleAction],
};

export function getAction(id: string): NarrativeAction | undefined {
  return ALL_ACTIONS.find(a => a.id === id);
}

export function getActionsForMode(mode: NarrativeMode): NarrativeAction[] {
  return ACTIONS_BY_MODE[mode] || [];
}
