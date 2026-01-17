/**
 * Auto-Complete Types (T154)
 * 
 * Type definitions for chunked auto-complete system.
 */

export interface AutoCompleteConfig {
  /** Maximum tokens per chunk */
  chunkSize: number;
  /** Target total word count */
  targetWordCount: number;
  /** Delay between chunks in ms */
  chunkDelay: number;
  /** Continue until explicit stop or target reached */
  continuous: boolean;
  /** Writing style to maintain */
  style?: WritingStyle;
  /** Tone preferences */
  tone?: WritingTone;
  /** Genre context */
  genre?: string;
  /** POV to maintain */
  pointOfView?: PointOfView;
}

export type WritingStyle = 
  | 'literary'
  | 'commercial'
  | 'minimalist'
  | 'descriptive'
  | 'conversational'
  | 'formal'
  | 'poetic';

export type WritingTone = 
  | 'serious'
  | 'humorous'
  | 'dark'
  | 'light'
  | 'suspenseful'
  | 'romantic'
  | 'melancholic'
  | 'hopeful';

export type PointOfView = 
  | 'first-person'
  | 'second-person'
  | 'third-person-limited'
  | 'third-person-omniscient';

export interface AutoCompleteChunk {
  /** Unique chunk ID */
  id: string;
  /** Generated text for this chunk */
  text: string;
  /** Chunk sequence number */
  sequenceNumber: number;
  /** Word count of this chunk */
  wordCount: number;
  /** Timestamp of generation */
  timestamp: number;
  /** Whether this is the final chunk */
  isFinal: boolean;
  /** Quality score (0-1) */
  qualityScore?: number;
  /** Continuation hints for next chunk */
  continuationHints?: string[];
}

export interface AutoCompleteProgress {
  /** Current total word count */
  currentWordCount: number;
  /** Target word count */
  targetWordCount: number;
  /** Percentage complete */
  percentage: number;
  /** Number of chunks generated */
  chunksGenerated: number;
  /** Estimated chunks remaining */
  estimatedChunksRemaining: number;
  /** Average words per chunk */
  averageWordsPerChunk: number;
  /** Elapsed time in ms */
  elapsedTime: number;
  /** Estimated time remaining in ms */
  estimatedTimeRemaining: number;
}

export interface AutoCompleteState {
  /** Current status */
  status: AutoCompleteStatus;
  /** All generated chunks */
  chunks: AutoCompleteChunk[];
  /** Progress information */
  progress: AutoCompleteProgress;
  /** Configuration used */
  config: AutoCompleteConfig;
  /** Error if any */
  error?: Error;
  /** Start timestamp */
  startedAt?: number;
  /** Pause timestamp */
  pausedAt?: number;
  /** Completion timestamp */
  completedAt?: number;
}

export type AutoCompleteStatus = 
  | 'idle'
  | 'running'
  | 'paused'
  | 'completed'
  | 'error'
  | 'cancelled';

export interface AutoCompleteCallbacks {
  /** Called when a new chunk is generated */
  onChunk?: (chunk: AutoCompleteChunk) => void;
  /** Called on progress updates */
  onProgress?: (progress: AutoCompleteProgress) => void;
  /** Called when status changes */
  onStatusChange?: (status: AutoCompleteStatus) => void;
  /** Called on completion */
  onComplete?: (state: AutoCompleteState) => void;
  /** Called on error */
  onError?: (error: Error) => void;
}

export interface AutoCompleteController {
  /** Start or resume generation */
  start: () => Promise<void>;
  /** Pause generation */
  pause: () => void;
  /** Resume from pause */
  resume: () => Promise<void>;
  /** Stop and cancel generation */
  cancel: () => void;
  /** Get current state */
  getState: () => AutoCompleteState;
  /** Reset to initial state */
  reset: () => void;
  /** Check if running */
  isRunning: () => boolean;
  /** Check if paused */
  isPaused: () => boolean;
}

export const DEFAULT_CONFIG: AutoCompleteConfig = {
  chunkSize: 500,
  targetWordCount: 2000,
  chunkDelay: 100,
  continuous: false,
};

export function createInitialState(config: Partial<AutoCompleteConfig> = {}): AutoCompleteState {
  return {
    status: 'idle',
    chunks: [],
    progress: {
      currentWordCount: 0,
      targetWordCount: config.targetWordCount || DEFAULT_CONFIG.targetWordCount,
      percentage: 0,
      chunksGenerated: 0,
      estimatedChunksRemaining: 0,
      averageWordsPerChunk: 0,
      elapsedTime: 0,
      estimatedTimeRemaining: 0,
    },
    config: { ...DEFAULT_CONFIG, ...config },
  };
}
