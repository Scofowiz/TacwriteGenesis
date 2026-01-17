/**
 * Narrative Action Grid (T153)
 * 
 * Displays action buttons for each narrative mode.
 */

import React from 'react';
import { NarrativeMode, NarrativeAction } from '../../services/ai/narrative/types';

// Import all actions
import continueStoryAction from '../../services/ai/narrative/continue-story';
import autoCompleteAction from '../../services/ai/narrative/auto-complete';
import beginEndingAction from '../../services/ai/narrative/begin-ending';
import explorePathAction from '../../services/ai/narrative/explore-path';
import altEndingAction from '../../services/ai/narrative/alt-ending';
import addDepthAction from '../../services/ai/narrative/add-depth';
import innerThoughtsAction from '../../services/ai/narrative/inner-thoughts';
import sensoryDetailsAction from '../../services/ai/narrative/sensory-details';
import worldBuildingAction from '../../services/ai/narrative/world-building';
import noirStyleAction from '../../services/ai/narrative/noir-style';
import stagePlayAction from '../../services/ai/narrative/stage-play';
import newsReportAction from '../../services/ai/narrative/news-report';
import poetryAction from '../../services/ai/narrative/poetry';
import themeAnalysisAction from '../../services/ai/narrative/theme-analysis';
import pacingAnalysisAction from '../../services/ai/narrative/pacing-analysis';
import characterAnalysisAction from '../../services/ai/narrative/character-analysis';
import proseStyleAction from '../../services/ai/narrative/prose-style';

// Group actions by mode
const ACTION_GROUPS: Record<NarrativeMode, NarrativeAction[]> = {
  continue: [continueStoryAction, autoCompleteAction, beginEndingAction],
  branch: [explorePathAction, altEndingAction],
  deepen: [addDepthAction, innerThoughtsAction, sensoryDetailsAction, worldBuildingAction],
  transform: [noirStyleAction, stagePlayAction, newsReportAction, poetryAction],
  analyze: [themeAnalysisAction, pacingAnalysisAction, characterAnalysisAction, proseStyleAction],
};

interface NarrativeActionGridProps {
  mode: NarrativeMode;
  onActionSelect: (action: NarrativeAction) => void;
  activeActionId?: string;
  disabled?: boolean;
  columns?: 1 | 2 | 3 | 4;
  showDescriptions?: boolean;
}

export const NarrativeActionGrid: React.FC<NarrativeActionGridProps> = ({
  mode,
  onActionSelect,
  activeActionId,
  disabled = false,
  columns = 2,
  showDescriptions = true,
}) => {
  const actions = ACTION_GROUPS[mode] || [];

  const gridCols = {
    1: 'grid-cols-1',
    2: 'grid-cols-2',
    3: 'grid-cols-3',
    4: 'grid-cols-4',
  };

  return (
    <div className={`narrative-action-grid grid ${gridCols[columns]} gap-2`}>
      {actions.map(action => (
        <ActionCard
          key={action.id}
          action={action}
          onClick={() => onActionSelect(action)}
          isActive={action.id === activeActionId}
          disabled={disabled}
          showDescription={showDescriptions}
        />
      ))}
    </div>
  );
};

interface ActionCardProps {
  action: NarrativeAction;
  onClick: () => void;
  isActive: boolean;
  disabled: boolean;
  showDescription: boolean;
}

const ActionCard: React.FC<ActionCardProps> = ({
  action,
  onClick,
  isActive,
  disabled,
  showDescription,
}) => {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        narrative-action-card
        flex flex-col items-start
        p-3 rounded-lg border
        text-left transition-all
        ${isActive
          ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-500'
          : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-blue-400 hover:shadow-sm'
        }
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
      `}
    >
      <div className="flex items-center gap-2 w-full">
        <span className="text-xl">{action.icon}</span>
        <span className="font-medium text-gray-900 dark:text-gray-100">
          {action.name}
        </span>
        {isActive && (
          <span className="ml-auto">
            <LoadingSpinner />
          </span>
        )}
      </div>
      
      {showDescription && (
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 line-clamp-2">
          {action.description}
        </p>
      )}
      
      {action.shortcut && (
        <kbd className="mt-2 text-xs px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 rounded">
          {action.shortcut}
        </kbd>
      )}
    </button>
  );
};

const LoadingSpinner: React.FC = () => (
  <svg
    className="animate-spin h-4 w-4 text-blue-500"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    />
  </svg>
);

// Export all actions for external use
export const ALL_NARRATIVE_ACTIONS: NarrativeAction[] = Object.values(ACTION_GROUPS).flat();

export function getActionById(id: string): NarrativeAction | undefined {
  return ALL_NARRATIVE_ACTIONS.find(a => a.id === id);
}

export function getActionsByMode(mode: NarrativeMode): NarrativeAction[] {
  return ACTION_GROUPS[mode] || [];
}

export default NarrativeActionGrid;
