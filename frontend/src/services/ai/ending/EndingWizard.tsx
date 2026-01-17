/**
 * Ending Wizard (T165)
 * 
 * Multi-step UI wizard for the two-stage ending flow.
 */

import React, { useState } from 'react';
import type { EndingState, EndingPreferences, EndingTone, EndingStyle, EndingStageFeedback } from './types';
import { TONE_DESCRIPTIONS, STYLE_DESCRIPTIONS } from './types';

interface EndingWizardProps {
  state: EndingState;
  preferences: EndingPreferences;
  onPreferencesChange: (updates: Partial<EndingPreferences>) => void;
  onCreatePlan: () => Promise<void>;
  onGenerateStage1: () => Promise<void>;
  onApproveStage1: () => void;
  onFeedbackStage1: (feedback: EndingStageFeedback) => void;
  onGenerateStage2: () => Promise<void>;
  onApproveStage2: () => void;
  onFeedbackStage2: (feedback: EndingStageFeedback) => void;
  onGenerateEpilogue?: () => Promise<void>;
  onFeedbackEpilogue?: (feedback: EndingStageFeedback) => void;
  onAccept: () => void;
  onCancel: () => void;
  isLoading: boolean;
  error: Error | null;
  progress: number;
  wordCount: number;
}

type WizardStep = 'preferences' | 'plan' | 'stage1' | 'stage2' | 'epilogue' | 'complete';

export const EndingWizard: React.FC<EndingWizardProps> = ({
  state,
  preferences,
  onPreferencesChange,
  onCreatePlan,
  onGenerateStage1,
  onApproveStage1,
  onFeedbackStage1,
  onGenerateStage2,
  onApproveStage2,
  onFeedbackStage2,
  onGenerateEpilogue,
  onFeedbackEpilogue,
  onAccept,
  onCancel,
  isLoading,
  error,
  progress,
  wordCount,
}) => {
  const currentStep = determineStep(state);
  
  return (
    <div className="ending-wizard bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
          ✨ Create Your Ending
        </h2>
        <button
          onClick={onCancel}
          className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
        >
          ✕
        </button>
      </div>
      
      {/* Progress Bar */}
      <div className="px-4 py-2 bg-gray-50 dark:bg-gray-900">
        <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
          <span>Progress</span>
          <span>{Math.round(progress)}% • {wordCount} words</span>
        </div>
        <div className="h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-500 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <StepIndicator currentStep={currentStep} includeEpilogue={preferences.includeEpilogue} />
      </div>
      
      {/* Error Display */}
      {error && (
        <div className="mx-4 mt-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <p className="text-sm text-red-700 dark:text-red-300">
            Error: {error.message}
          </p>
        </div>
      )}
      
      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {currentStep === 'preferences' && (
          <PreferencesStep
            preferences={preferences}
            onChange={onPreferencesChange}
            onNext={onCreatePlan}
            isLoading={isLoading}
          />
        )}
        
        {currentStep === 'plan' && state.plan && (
          <PlanStep
            plan={state.plan}
            onNext={onGenerateStage1}
            onBack={() => {}}
            isLoading={isLoading}
          />
        )}
        
        {currentStep === 'stage1' && (
          <StageStep
            stage={state.stage1}
            stageNumber={1}
            onApprove={onApproveStage1}
            onFeedback={onFeedbackStage1}
            onRegenerate={onGenerateStage1}
            onNext={onGenerateStage2}
            isLoading={isLoading}
          />
        )}
        
        {currentStep === 'stage2' && (
          <StageStep
            stage={state.stage2}
            stageNumber={2}
            onApprove={onApproveStage2}
            onFeedback={onFeedbackStage2}
            onRegenerate={onGenerateStage2}
            onNext={preferences.includeEpilogue ? onGenerateEpilogue : onAccept}
            isLoading={isLoading}
            isFinal={!preferences.includeEpilogue}
          />
        )}
        
        {currentStep === 'epilogue' && state.epilogue && onFeedbackEpilogue && (
          <StageStep
            stage={state.epilogue}
            stageNumber="epilogue"
            onApprove={onAccept}
            onFeedback={onFeedbackEpilogue}
            onRegenerate={onGenerateEpilogue!}
            onNext={onAccept}
            isLoading={isLoading}
            isFinal
          />
        )}
        
        {currentStep === 'complete' && (
          <CompleteStep
            state={state}
            onAccept={onAccept}
            wordCount={wordCount}
          />
        )}
      </div>
    </div>
  );
};

function determineStep(state: EndingState): WizardStep {
  switch (state.status) {
    case 'not-started':
    case 'planning':
      return state.plan ? 'plan' : 'preferences';
    case 'stage1-generating':
    case 'stage1-review':
      return 'stage1';
    case 'stage2-generating':
    case 'stage2-review':
      return 'stage2';
    case 'epilogue-generating':
    case 'epilogue-review':
      return 'epilogue';
    case 'complete':
      return 'complete';
    default:
      return 'preferences';
  }
}

const StepIndicator: React.FC<{ currentStep: WizardStep; includeEpilogue: boolean }> = ({
  currentStep,
  includeEpilogue,
}) => {
  const steps = [
    { id: 'preferences', label: 'Setup' },
    { id: 'plan', label: 'Plan' },
    { id: 'stage1', label: 'Stage 1' },
    { id: 'stage2', label: 'Stage 2' },
    ...(includeEpilogue ? [{ id: 'epilogue', label: 'Epilogue' }] : []),
    { id: 'complete', label: 'Done' },
  ];
  
  const currentIndex = steps.findIndex(s => s.id === currentStep);
  
  return (
    <div className="flex items-center justify-between mt-2 text-xs">
      {steps.map((step, i) => (
        <div
          key={step.id}
          className={`flex items-center ${i === currentIndex ? 'text-blue-600 dark:text-blue-400 font-medium' : i < currentIndex ? 'text-green-600 dark:text-green-400' : 'text-gray-400'}`}
        >
          <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs mr-1 ${i === currentIndex ? 'bg-blue-500 text-white' : i < currentIndex ? 'bg-green-500 text-white' : 'bg-gray-300 dark:bg-gray-600'}`}>
            {i < currentIndex ? '✓' : i + 1}
          </span>
          <span className="hidden sm:inline">{step.label}</span>
        </div>
      ))}
    </div>
  );
};

// Sub-components for each step
interface PreferencesStepProps {
  preferences: EndingPreferences;
  onChange: (updates: Partial<EndingPreferences>) => void;
  onNext: () => Promise<void>;
  isLoading: boolean;
}

const PreferencesStep: React.FC<PreferencesStepProps> = ({
  preferences,
  onChange,
  onNext,
  isLoading,
}) => {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
          How would you like your story to end?
        </h3>
        
        {/* Tone Selection */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Emotional Tone
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(TONE_DESCRIPTIONS) as EndingTone[]).map(tone => (
              <button
                key={tone}
                onClick={() => onChange({ tone })}
                className={`p-2 text-left text-sm rounded-lg border transition-colors ${
                  preferences.tone === tone
                    ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-500'
                    : 'border-gray-200 dark:border-gray-700 hover:border-blue-400'
                }`}
              >
                <span className="font-medium capitalize">{tone}</span>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {TONE_DESCRIPTIONS[tone]}
                </p>
              </button>
            ))}
          </div>
        </div>
        
        {/* Style Selection */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Ending Style
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(STYLE_DESCRIPTIONS) as EndingStyle[]).slice(0, 6).map(style => (
              <button
                key={style}
                onClick={() => onChange({ style })}
                className={`p-2 text-left text-sm rounded-lg border transition-colors ${
                  preferences.style === style
                    ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-500'
                    : 'border-gray-200 dark:border-gray-700 hover:border-blue-400'
                }`}
              >
                <span className="font-medium capitalize">{style}</span>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {STYLE_DESCRIPTIONS[style]}
                </p>
              </button>
            ))}
          </div>
        </div>
        
        {/* Word Count */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Target Length: {preferences.targetWordCount.toLocaleString()} words
          </label>
          <input
            type="range"
            min={500}
            max={10000}
            step={500}
            value={preferences.targetWordCount}
            onChange={e => onChange({ targetWordCount: parseInt(e.target.value) })}
            className="w-full"
          />
        </div>
        
        {/* Epilogue Toggle */}
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="includeEpilogue"
            checked={preferences.includeEpilogue}
            onChange={e => onChange({ includeEpilogue: e.target.checked })}
            className="rounded"
          />
          <label htmlFor="includeEpilogue" className="text-sm text-gray-700 dark:text-gray-300">
            Include an epilogue
          </label>
        </div>
      </div>
      
      <button
        onClick={onNext}
        disabled={isLoading}
        className="w-full py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {isLoading ? (
          <>
            <span className="animate-spin">⟳</span>
            Creating Plan...
          </>
        ) : (
          'Create Ending Plan →'
        )}
      </button>
    </div>
  );
};

const PlanStep: React.FC<{
  plan: EndingState['plan'];
  onNext: () => Promise<void>;
  onBack: () => void;
  isLoading: boolean;
}> = ({ plan, onNext, isLoading }) => {
  if (!plan) return null;
  
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
        Your Ending Plan
      </h3>
      
      <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
        <h4 className="font-medium text-gray-800 dark:text-gray-200 mb-2">Analysis</h4>
        <p className="text-sm text-gray-600 dark:text-gray-400">{plan.analysisNotes}</p>
      </div>
      
      <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
        <h4 className="font-medium text-gray-800 dark:text-gray-200 mb-2">Approach</h4>
        <p className="text-sm text-gray-600 dark:text-gray-400">{plan.approachSummary}</p>
      </div>
      
      <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
        <h4 className="font-medium text-gray-800 dark:text-gray-200 mb-2">Key Beats</h4>
        <ol className="list-decimal list-inside text-sm text-gray-600 dark:text-gray-400 space-y-1">
          {plan.keyBeats.map((beat, i) => (
            <li key={i}>{beat}</li>
          ))}
        </ol>
      </div>
      
      <button
        onClick={onNext}
        disabled={isLoading}
        className="w-full py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {isLoading ? 'Generating Stage 1...' : 'Generate Stage 1 →'}
      </button>
    </div>
  );
};

const StageStep: React.FC<{
  stage: EndingState['stage1'];
  stageNumber: 1 | 2 | 'epilogue';
  onApprove: () => void;
  onFeedback: (feedback: EndingStageFeedback) => void;
  onRegenerate: () => Promise<void>;
  onNext: (() => void) | (() => Promise<void>) | undefined;
  isLoading: boolean;
  isFinal?: boolean;
}> = ({ stage, stageNumber, onApprove, onRegenerate, onNext, isLoading, isFinal }) => {
  const [showFeedback, setShowFeedback] = useState(false);
  
  const stageName = stageNumber === 1 ? 'Stage 1: Beginning of the End'
    : stageNumber === 2 ? 'Stage 2: Final Resolution'
    : 'Epilogue';
  
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
        {stageName}
      </h3>
      
      {stage.status === 'generating' && (
        <div className="flex items-center justify-center py-12">
          <span className="text-4xl animate-pulse">✍️</span>
        </div>
      )}
      
      {stage.content && (
        <>
          <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg max-h-64 overflow-y-auto">
            <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
              {stage.content}
            </p>
          </div>
          
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>{stage.wordCount} words</span>
            {stage.qualityScore && (
              <span>Quality: {Math.round(stage.qualityScore * 100)}%</span>
            )}
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={onApprove}
              disabled={isLoading}
              className="flex-1 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50"
            >
              {isFinal ? '✓ Accept Ending' : '✓ Approve & Continue'}
            </button>
            <button
              onClick={() => onRegenerate()}
              disabled={isLoading}
              className="px-4 py-2 bg-gray-200 dark:bg-gray-700 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600"
            >
              ↻ Regenerate
            </button>
          </div>
        </>
      )}
    </div>
  );
};

const CompleteStep: React.FC<{
  state: EndingState;
  onAccept: () => void;
  wordCount: number;
}> = ({ state, onAccept, wordCount }) => {
  return (
    <div className="text-center space-y-4">
      <div className="text-6xl">🎉</div>
      <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
        Your Ending is Complete!
      </h3>
      <p className="text-gray-600 dark:text-gray-400">
        Total: {wordCount} words
      </p>
      
      <button
        onClick={onAccept}
        className="w-full py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
      >
        Insert Into Document
      </button>
    </div>
  );
};

export default EndingWizard;
