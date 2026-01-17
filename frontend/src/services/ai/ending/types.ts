/**
 * Ending Types (T160)
 * 
 * Type definitions for the two-stage ending system.
 */

export type EndingTone = 
  | 'hopeful'
  | 'bittersweet'
  | 'tragic'
  | 'triumphant'
  | 'mysterious'
  | 'ambiguous'
  | 'romantic'
  | 'peaceful'
  | 'dark'
  | 'comedic';

export type EndingStyle = 
  | 'open'
  | 'closed'
  | 'circular'
  | 'twist'
  | 'epilogue'
  | 'cliffhanger'
  | 'philosophical'
  | 'action'
  | 'quiet';

export interface EndingPreferences {
  /** Desired emotional tone */
  tone: EndingTone;
  /** Structural style */
  style: EndingStyle;
  /** Target word count for ending */
  targetWordCount: number;
  /** Key plot points to resolve */
  plotPointsToResolve: string[];
  /** Character arcs to complete */
  characterArcs: string[];
  /** Themes to reinforce */
  themes: string[];
  /** Whether to include epilogue */
  includeEpilogue: boolean;
  /** Custom instructions */
  customInstructions?: string;
}

export interface EndingStage {
  /** Stage number (1 = beginning of end, 2 = final resolution) */
  number: 1 | 2;
  /** Stage name */
  name: string;
  /** Description of what this stage accomplishes */
  description: string;
  /** Generated content for this stage */
  content?: string;
  /** Word count of generated content */
  wordCount?: number;
  /** Quality score (0-1) */
  qualityScore?: number;
  /** Generation status */
  status: EndingStageStatus;
  /** Feedback from user */
  userFeedback?: EndingStageFeedback;
}

export type EndingStageStatus = 
  | 'pending'
  | 'generating'
  | 'completed'
  | 'needs-revision'
  | 'approved';

export interface EndingStageFeedback {
  /** User's rating 1-5 */
  rating?: number;
  /** What to keep */
  keepElements: string[];
  /** What to change */
  changeElements: string[];
  /** Additional notes */
  notes?: string;
  /** Iterate with changes */
  requestRevision: boolean;
}

export interface EndingPlan {
  /** Unique plan ID */
  id: string;
  /** Creation timestamp */
  createdAt: number;
  /** Last updated */
  updatedAt: number;
  /** User preferences */
  preferences: EndingPreferences;
  /** AI's analysis of what needs resolution */
  analysisNotes: string;
  /** Planned approach for ending */
  approachSummary: string;
  /** Key beats to hit */
  keyBeats: string[];
  /** Estimated word count breakdown */
  wordCountBreakdown: {
    stage1: number;
    stage2: number;
    epilogue?: number;
  };
}

export interface EndingState {
  /** Current ending plan */
  plan: EndingPlan | null;
  /** Stage 1: Beginning of the end */
  stage1: EndingStage;
  /** Stage 2: Final resolution */
  stage2: EndingStage;
  /** Optional epilogue */
  epilogue?: EndingStage;
  /** Overall status */
  status: EndingFlowStatus;
  /** Full combined ending text */
  combinedText?: string;
}

export type EndingFlowStatus = 
  | 'not-started'
  | 'planning'
  | 'stage1-generating'
  | 'stage1-review'
  | 'stage2-generating'
  | 'stage2-review'
  | 'epilogue-generating'
  | 'epilogue-review'
  | 'complete';

export interface EndingCallbacks {
  /** Called when plan is created */
  onPlanCreated?: (plan: EndingPlan) => void;
  /** Called when stage content is generated */
  onStageGenerated?: (stage: EndingStage) => void;
  /** Called when user provides feedback */
  onFeedbackReceived?: (stage: EndingStage, feedback: EndingStageFeedback) => void;
  /** Called when ending is complete */
  onComplete?: (state: EndingState) => void;
  /** Called on error */
  onError?: (error: Error, stage?: EndingStage) => void;
}

export const DEFAULT_PREFERENCES: EndingPreferences = {
  tone: 'hopeful',
  style: 'closed',
  targetWordCount: 3000,
  plotPointsToResolve: [],
  characterArcs: [],
  themes: [],
  includeEpilogue: false,
};

export const TONE_DESCRIPTIONS: Record<EndingTone, string> = {
  hopeful: 'Ends on an optimistic note with promise for the future',
  bittersweet: 'Mix of joy and sorrow, gains and losses acknowledged',
  tragic: 'Sorrowful conclusion with lasting impact',
  triumphant: 'Victory and achievement celebrated',
  mysterious: 'Questions remain, intrigue lingers',
  ambiguous: 'Multiple interpretations possible',
  romantic: 'Love and connection emphasized',
  peaceful: 'Calm, serene resolution',
  dark: 'Bleak, unsettling conclusion',
  comedic: 'Light-hearted, humorous finish',
};

export const STYLE_DESCRIPTIONS: Record<EndingStyle, string> = {
  open: 'Life continues, story is just one chapter',
  closed: 'All threads tied up, complete resolution',
  circular: 'Returns to beginning, completing the circle',
  twist: 'Surprising revelation changes perspective',
  epilogue: 'Jumps forward to show aftermath',
  cliffhanger: 'Ends at crucial moment, questions unanswered',
  philosophical: 'Explores deeper meaning, thematic resonance',
  action: 'Ends mid-action, high energy conclusion',
  quiet: 'Subtle, understated, emotionally resonant',
};

export function createInitialEndingState(): EndingState {
  return {
    plan: null,
    stage1: {
      number: 1,
      name: 'Beginning of the End',
      description: 'Initiates the ending sequence, building toward final resolution',
      status: 'pending',
    },
    stage2: {
      number: 2,
      name: 'Final Resolution',
      description: 'Completes the story with full resolution of plot and character arcs',
      status: 'pending',
    },
    status: 'not-started',
  };
}
