/**
 * Ending Controller (T163)
 * 
 * Manages the two-stage ending flow with user feedback integration.
 */

import type { AIProvider } from '../providers/types';
import type {
  EndingState,
  EndingPreferences,
  EndingPlan,
  EndingStage,
  EndingStageFeedback,
  EndingFlowStatus,
  EndingCallbacks,
} from './types';
import { createInitialEndingState, DEFAULT_PREFERENCES } from './types';
import { createEndingPlan } from './ending-planner';
import { generateStage1, generateStage2, generateEpilogue } from './stage-generator';

export interface EndingControllerOptions {
  provider: AIProvider;
  storyText: string;
  title?: string;
  preferences?: Partial<EndingPreferences>;
  callbacks?: EndingCallbacks;
}

export interface EndingController {
  /** Get current state */
  getState: () => EndingState;
  /** Update preferences */
  updatePreferences: (preferences: Partial<EndingPreferences>) => void;
  /** Create the ending plan */
  createPlan: () => Promise<EndingPlan>;
  /** Generate Stage 1 content */
  generateStage1: () => Promise<EndingStage>;
  /** Submit feedback for Stage 1 */
  submitStage1Feedback: (feedback: EndingStageFeedback) => void;
  /** Generate Stage 2 content */
  generateStage2: () => Promise<EndingStage>;
  /** Submit feedback for Stage 2 */
  submitStage2Feedback: (feedback: EndingStageFeedback) => void;
  /** Generate epilogue (if configured) */
  generateEpilogue: () => Promise<EndingStage>;
  /** Submit feedback for epilogue */
  submitEpilogueFeedback: (feedback: EndingStageFeedback) => void;
  /** Regenerate a specific stage with feedback */
  regenerateStage: (stageNumber: 1 | 2 | 'epilogue') => Promise<EndingStage>;
  /** Get combined ending text */
  getCombinedText: () => string;
  /** Accept the current ending */
  accept: () => void;
  /** Reset to initial state */
  reset: () => void;
}

/**
 * Create an ending controller
 */
export function createEndingController(options: EndingControllerOptions): EndingController {
  const { provider, storyText, title, callbacks = {} } = options;
  
  let state = createInitialEndingState();
  let preferences: EndingPreferences = { ...DEFAULT_PREFERENCES, ...options.preferences };
  
  function updateState(updates: Partial<EndingState>): void {
    state = { ...state, ...updates };
  }
  
  function updateStatus(status: EndingFlowStatus): void {
    state.status = status;
  }
  
  const controller: EndingController = {
    getState() {
      return { ...state };
    },
    
    updatePreferences(newPreferences) {
      preferences = { ...preferences, ...newPreferences };
      if (state.plan) {
        state.plan.preferences = preferences;
        state.plan.updatedAt = Date.now();
      }
    },
    
    async createPlan() {
      updateStatus('planning');
      
      try {
        const plan = await createEndingPlan(provider, {
          storyText,
          title,
          preferences,
          currentWordCount: storyText.split(/\s+/).length,
        });
        
        updateState({ plan });
        callbacks.onPlanCreated?.(plan);
        
        return plan;
      } catch (error) {
        const err = error instanceof Error ? error : new Error(String(error));
        callbacks.onError?.(err);
        throw err;
      }
    },
    
    async generateStage1() {
      if (!state.plan) {
        throw new Error('Must create plan before generating stages');
      }
      
      updateStatus('stage1-generating');
      state.stage1.status = 'generating';
      
      try {
        const stage = await generateStage1(provider, {
          storyText,
          plan: state.plan,
          feedback: state.stage1.userFeedback,
        });
        
        state.stage1 = stage;
        updateStatus('stage1-review');
        callbacks.onStageGenerated?.(stage);
        
        return stage;
      } catch (error) {
        state.stage1.status = 'pending';
        const err = error instanceof Error ? error : new Error(String(error));
        callbacks.onError?.(err, state.stage1);
        throw err;
      }
    },
    
    submitStage1Feedback(feedback) {
      state.stage1.userFeedback = feedback;
      
      if (feedback.requestRevision) {
        state.stage1.status = 'needs-revision';
      } else {
        state.stage1.status = 'approved';
      }
      
      callbacks.onFeedbackReceived?.(state.stage1, feedback);
    },
    
    async generateStage2() {
      if (!state.plan || !state.stage1.content) {
        throw new Error('Stage 1 must be completed before generating Stage 2');
      }
      
      updateStatus('stage2-generating');
      state.stage2.status = 'generating';
      
      try {
        const stage = await generateStage2(provider, {
          storyText,
          plan: state.plan,
          previousStageContent: state.stage1.content,
          feedback: state.stage2.userFeedback,
        });
        
        state.stage2 = stage;
        updateStatus('stage2-review');
        callbacks.onStageGenerated?.(stage);
        
        return stage;
      } catch (error) {
        state.stage2.status = 'pending';
        const err = error instanceof Error ? error : new Error(String(error));
        callbacks.onError?.(err, state.stage2);
        throw err;
      }
    },
    
    submitStage2Feedback(feedback) {
      state.stage2.userFeedback = feedback;
      
      if (feedback.requestRevision) {
        state.stage2.status = 'needs-revision';
      } else {
        state.stage2.status = 'approved';
      }
      
      callbacks.onFeedbackReceived?.(state.stage2, feedback);
    },
    
    async generateEpilogue() {
      if (!state.plan || !state.stage1.content || !state.stage2.content) {
        throw new Error('Stages 1 and 2 must be completed before generating epilogue');
      }
      
      if (!preferences.includeEpilogue) {
        throw new Error('Epilogue not configured in preferences');
      }
      
      updateStatus('epilogue-generating');
      
      try {
        const epilogue = await generateEpilogue(
          provider,
          {
            storyText,
            plan: state.plan,
            previousStageContent: state.stage1.content,
            feedback: state.epilogue?.userFeedback,
          },
          state.stage2.content
        );
        
        state.epilogue = epilogue;
        updateStatus('epilogue-review');
        callbacks.onStageGenerated?.(epilogue);
        
        return epilogue;
      } catch (error) {
        const err = error instanceof Error ? error : new Error(String(error));
        callbacks.onError?.(err);
        throw err;
      }
    },
    
    submitEpilogueFeedback(feedback) {
      if (!state.epilogue) return;
      
      state.epilogue.userFeedback = feedback;
      
      if (feedback.requestRevision) {
        state.epilogue.status = 'needs-revision';
      } else {
        state.epilogue.status = 'approved';
      }
      
      callbacks.onFeedbackReceived?.(state.epilogue, feedback);
    },
    
    async regenerateStage(stageNumber) {
      if (stageNumber === 1) {
        return controller.generateStage1();
      } else if (stageNumber === 2) {
        return controller.generateStage2();
      } else {
        return controller.generateEpilogue();
      }
    },
    
    getCombinedText() {
      const parts: string[] = [];
      
      if (state.stage1.content) {
        parts.push(state.stage1.content);
      }
      
      if (state.stage2.content) {
        parts.push(state.stage2.content);
      }
      
      if (state.epilogue?.content) {
        parts.push(state.epilogue.content);
      }
      
      return parts.join('\n\n');
    },
    
    accept() {
      state.combinedText = controller.getCombinedText();
      updateStatus('complete');
      callbacks.onComplete?.(state);
    },
    
    reset() {
      state = createInitialEndingState();
      preferences = { ...DEFAULT_PREFERENCES, ...options.preferences };
    },
  };
  
  return controller;
}

/**
 * Calculate ending quality score
 */
export function calculateEndingQuality(state: EndingState): number {
  let totalScore = 0;
  let count = 0;
  
  if (state.stage1.qualityScore) {
    totalScore += state.stage1.qualityScore;
    count++;
  }
  
  if (state.stage2.qualityScore) {
    totalScore += state.stage2.qualityScore;
    count++;
  }
  
  if (state.epilogue?.qualityScore) {
    totalScore += state.epilogue.qualityScore;
    count++;
  }
  
  return count > 0 ? totalScore / count : 0;
}

/**
 * Get total ending word count
 */
export function getEndingWordCount(state: EndingState): number {
  let total = 0;
  
  if (state.stage1.wordCount) total += state.stage1.wordCount;
  if (state.stage2.wordCount) total += state.stage2.wordCount;
  if (state.epilogue?.wordCount) total += state.epilogue.wordCount;
  
  return total;
}
