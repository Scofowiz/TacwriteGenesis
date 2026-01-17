/**
 * useEnding Hook (T164)
 * 
 * React hook for the two-stage ending flow.
 */

import { useState, useCallback, useRef, useMemo } from 'react';
import { useAIProvider } from '../../../hooks/useAIProvider';
import type {
  EndingState,
  EndingPreferences,
  EndingPlan,
  EndingStage,
  EndingStageFeedback,
  EndingFlowStatus,
} from './types';
import { createInitialEndingState, DEFAULT_PREFERENCES } from './types';
import { createEndingController, calculateEndingQuality, getEndingWordCount, type EndingController } from './ending-controller';

export interface UseEndingOptions {
  /** Story text */
  storyText: string;
  /** Document title */
  title?: string;
  /** Initial preferences */
  preferences?: Partial<EndingPreferences>;
  /** Callback when ending is complete */
  onComplete?: (combinedText: string) => void;
  /** Callback to insert ending into document */
  onInsert?: (text: string) => void;
}

export interface UseEndingReturn {
  /** Current state */
  state: EndingState;
  /** Current preferences */
  preferences: EndingPreferences;
  /** Update preferences */
  updatePreferences: (updates: Partial<EndingPreferences>) => void;
  /** Create ending plan */
  createPlan: () => Promise<void>;
  /** Generate stage 1 */
  generateStage1: () => Promise<void>;
  /** Submit stage 1 feedback */
  submitStage1Feedback: (feedback: EndingStageFeedback) => void;
  /** Approve stage 1 and continue */
  approveStage1: () => void;
  /** Generate stage 2 */
  generateStage2: () => Promise<void>;
  /** Submit stage 2 feedback */
  submitStage2Feedback: (feedback: EndingStageFeedback) => void;
  /** Approve stage 2 */
  approveStage2: () => void;
  /** Generate epilogue */
  generateEpilogue: () => Promise<void>;
  /** Submit epilogue feedback */
  submitEpilogueFeedback: (feedback: EndingStageFeedback) => void;
  /** Regenerate a stage */
  regenerateStage: (stage: 1 | 2 | 'epilogue') => Promise<void>;
  /** Get combined text */
  getCombinedText: () => string;
  /** Accept and insert ending */
  acceptEnding: () => void;
  /** Reset the flow */
  reset: () => void;
  /** Loading state */
  isLoading: boolean;
  /** Error state */
  error: Error | null;
  /** Quality score */
  qualityScore: number;
  /** Total word count */
  wordCount: number;
  /** Flow progress (0-100) */
  progress: number;
}

export function useEnding(options: UseEndingOptions): UseEndingReturn {
  const { storyText, title, preferences: initialPrefs, onComplete, onInsert } = options;
  
  const { provider } = useAIProvider();
  const [state, setState] = useState<EndingState>(createInitialEndingState);
  const [preferences, setPreferences] = useState<EndingPreferences>({
    ...DEFAULT_PREFERENCES,
    ...initialPrefs,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  
  const controllerRef = useRef<EndingController | null>(null);
  
  // Initialize controller when provider is available
  const getController = useCallback((): EndingController => {
    if (!provider) {
      throw new Error('AI provider not available');
    }
    
    if (!controllerRef.current) {
      controllerRef.current = createEndingController({
        provider,
        storyText,
        title,
        preferences,
        callbacks: {
          onPlanCreated: (plan) => setState(s => ({ ...s, plan })),
          onStageGenerated: (stage) => {
            setState(s => {
              if (stage.number === 1 && stage.name !== 'Epilogue') {
                return { ...s, stage1: stage };
              } else if (stage.name === 'Epilogue') {
                return { ...s, epilogue: stage };
              } else {
                return { ...s, stage2: stage };
              }
            });
          },
          onComplete: (finalState) => {
            setState(finalState);
            if (finalState.combinedText) {
              onComplete?.(finalState.combinedText);
            }
          },
          onError: (err) => setError(err),
        },
      });
    }
    
    return controllerRef.current;
  }, [provider, storyText, title, preferences, onComplete]);
  
  const updatePreferences = useCallback((updates: Partial<EndingPreferences>) => {
    setPreferences(prev => {
      const updated = { ...prev, ...updates };
      controllerRef.current?.updatePreferences(updates);
      return updated;
    });
  }, []);
  
  const createPlan = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const ctrl = getController();
      const plan = await ctrl.createPlan();
      setState(ctrl.getState());
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsLoading(false);
    }
  }, [getController]);
  
  const generateStage1 = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const ctrl = getController();
      await ctrl.generateStage1();
      setState(ctrl.getState());
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsLoading(false);
    }
  }, [getController]);
  
  const submitStage1Feedback = useCallback((feedback: EndingStageFeedback) => {
    const ctrl = getController();
    ctrl.submitStage1Feedback(feedback);
    setState(ctrl.getState());
  }, [getController]);
  
  const approveStage1 = useCallback(() => {
    submitStage1Feedback({
      keepElements: [],
      changeElements: [],
      requestRevision: false,
    });
  }, [submitStage1Feedback]);
  
  const generateStage2 = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const ctrl = getController();
      await ctrl.generateStage2();
      setState(ctrl.getState());
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsLoading(false);
    }
  }, [getController]);
  
  const submitStage2Feedback = useCallback((feedback: EndingStageFeedback) => {
    const ctrl = getController();
    ctrl.submitStage2Feedback(feedback);
    setState(ctrl.getState());
  }, [getController]);
  
  const approveStage2 = useCallback(() => {
    submitStage2Feedback({
      keepElements: [],
      changeElements: [],
      requestRevision: false,
    });
  }, [submitStage2Feedback]);
  
  const generateEpilogue = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const ctrl = getController();
      await ctrl.generateEpilogue();
      setState(ctrl.getState());
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsLoading(false);
    }
  }, [getController]);
  
  const submitEpilogueFeedback = useCallback((feedback: EndingStageFeedback) => {
    const ctrl = getController();
    ctrl.submitEpilogueFeedback(feedback);
    setState(ctrl.getState());
  }, [getController]);
  
  const regenerateStage = useCallback(async (stage: 1 | 2 | 'epilogue') => {
    setIsLoading(true);
    setError(null);
    
    try {
      const ctrl = getController();
      await ctrl.regenerateStage(stage);
      setState(ctrl.getState());
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsLoading(false);
    }
  }, [getController]);
  
  const getCombinedText = useCallback(() => {
    return controllerRef.current?.getCombinedText() || '';
  }, []);
  
  const acceptEnding = useCallback(() => {
    const ctrl = getController();
    ctrl.accept();
    setState(ctrl.getState());
    
    const text = ctrl.getCombinedText();
    onInsert?.(text);
  }, [getController, onInsert]);
  
  const reset = useCallback(() => {
    controllerRef.current?.reset();
    controllerRef.current = null;
    setState(createInitialEndingState());
    setError(null);
  }, []);
  
  const qualityScore = useMemo(() => calculateEndingQuality(state), [state]);
  const wordCount = useMemo(() => getEndingWordCount(state), [state]);
  
  const progress = useMemo(() => {
    const steps: EndingFlowStatus[] = preferences.includeEpilogue
      ? ['not-started', 'planning', 'stage1-generating', 'stage1-review', 'stage2-generating', 'stage2-review', 'epilogue-generating', 'epilogue-review', 'complete']
      : ['not-started', 'planning', 'stage1-generating', 'stage1-review', 'stage2-generating', 'stage2-review', 'complete'];
    
    const currentIndex = steps.indexOf(state.status);
    return currentIndex >= 0 ? (currentIndex / (steps.length - 1)) * 100 : 0;
  }, [state.status, preferences.includeEpilogue]);
  
  return {
    state,
    preferences,
    updatePreferences,
    createPlan,
    generateStage1,
    submitStage1Feedback,
    approveStage1,
    generateStage2,
    submitStage2Feedback,
    approveStage2,
    generateEpilogue,
    submitEpilogueFeedback,
    regenerateStage,
    getCombinedText,
    acceptEnding,
    reset,
    isLoading,
    error,
    qualityScore,
    wordCount,
    progress,
  };
}

export default useEnding;
