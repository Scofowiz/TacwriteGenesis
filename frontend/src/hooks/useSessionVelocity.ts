/**
 * Session velocity tracker hook.
 * T082c: Create session velocity tracker (FR-026)
 * Tracks writing speed, productivity, and session metrics.
 */

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Editor } from '@tiptap/react';

export interface SessionMetrics {
  /** Total words written this session */
  wordsWritten: number;
  /** Total words deleted this session */
  wordsDeleted: number;
  /** Net word change */
  netWords: number;
  /** Words per minute (rolling average) */
  wordsPerMinute: number;
  /** Session duration in milliseconds */
  sessionDuration: number;
  /** Time actively typing in milliseconds */
  activeTime: number;
  /** Number of typing bursts */
  typingBursts: number;
  /** Average burst length in words */
  avgBurstLength: number;
  /** Session start time */
  sessionStart: Date;
  /** Peak WPM achieved */
  peakWpm: number;
  /** Total keystrokes */
  totalKeystrokes: number;
}

export interface SessionVelocityOptions {
  /** Idle timeout before ending a burst (ms) */
  idleTimeout?: number;
  /** Minimum words for a valid burst */
  minBurstWords?: number;
  /** WPM calculation window (ms) */
  wpmWindow?: number;
  /** Update interval (ms) */
  updateInterval?: number;
}

const DEFAULT_OPTIONS: SessionVelocityOptions = {
  idleTimeout: 3000, // 3 seconds
  minBurstWords: 5,
  wpmWindow: 60000, // 1 minute
  updateInterval: 1000, // 1 second
};

interface WordEvent {
  timestamp: number;
  wordCount: number;
  delta: number;
}

/**
 * Hook to track writing velocity and session metrics.
 */
export function useSessionVelocity(
  editor: Editor | null,
  options: SessionVelocityOptions = {}
): {
  metrics: SessionMetrics;
  reset: () => void;
  pause: () => void;
  resume: () => void;
  isPaused: boolean;
} {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  
  // Session state
  const [metrics, setMetrics] = useState<SessionMetrics>(() => createInitialMetrics());
  const [isPaused, setIsPaused] = useState(false);
  
  // Refs for tracking
  const sessionStartRef = useRef(new Date());
  const lastWordCountRef = useRef(0);
  const lastActivityRef = useRef(Date.now());
  const wordEventsRef = useRef<WordEvent[]>([]);
  const keystrokesRef = useRef(0);
  const activeTimeRef = useRef(0);
  const lastUpdateRef = useRef(Date.now());
  const burstStartRef = useRef<number | null>(null);
  const burstWordsRef = useRef(0);
  const burstsRef = useRef<number[]>([]);
  const peakWpmRef = useRef(0);
  
  // Create initial metrics
  function createInitialMetrics(): SessionMetrics {
    return {
      wordsWritten: 0,
      wordsDeleted: 0,
      netWords: 0,
      wordsPerMinute: 0,
      sessionDuration: 0,
      activeTime: 0,
      typingBursts: 0,
      avgBurstLength: 0,
      sessionStart: new Date(),
      peakWpm: 0,
      totalKeystrokes: 0,
    };
  }
  
  // Calculate WPM from recent events
  const calculateWpm = useCallback(() => {
    const now = Date.now();
    const windowStart = now - opts.wpmWindow!;
    
    // Filter events within window
    const recentEvents = wordEventsRef.current.filter(
      (e) => e.timestamp >= windowStart
    );
    
    if (recentEvents.length < 2) return 0;
    
    // Sum positive deltas (words written)
    const wordsInWindow = recentEvents.reduce(
      (sum, e) => sum + (e.delta > 0 ? e.delta : 0),
      0
    );
    
    // Calculate time span
    const timeSpan = now - recentEvents[0].timestamp;
    if (timeSpan < 1000) return 0; // Need at least 1 second
    
    // Words per minute
    const wpm = (wordsInWindow / timeSpan) * 60000;
    
    // Update peak
    if (wpm > peakWpmRef.current) {
      peakWpmRef.current = wpm;
    }
    
    return Math.round(wpm);
  }, [opts.wpmWindow]);
  
  // Handle burst tracking
  const trackBurst = useCallback(
    (wordDelta: number) => {
      const now = Date.now();
      
      if (wordDelta > 0) {
        // Start or continue burst
        if (burstStartRef.current === null) {
          burstStartRef.current = now;
          burstWordsRef.current = wordDelta;
        } else {
          burstWordsRef.current += wordDelta;
        }
        lastActivityRef.current = now;
      }
    },
    []
  );
  
  // End current burst if idle
  const checkBurstEnd = useCallback(() => {
    const now = Date.now();
    
    if (
      burstStartRef.current !== null &&
      now - lastActivityRef.current > opts.idleTimeout!
    ) {
      // End burst if it meets minimum
      if (burstWordsRef.current >= opts.minBurstWords!) {
        burstsRef.current.push(burstWordsRef.current);
      }
      burstStartRef.current = null;
      burstWordsRef.current = 0;
    }
  }, [opts.idleTimeout, opts.minBurstWords]);
  
  // Track active time
  const updateActiveTime = useCallback(() => {
    if (isPaused) return;
    
    const now = Date.now();
    const elapsed = now - lastUpdateRef.current;
    
    // Only count as active if there was recent activity
    if (now - lastActivityRef.current < opts.idleTimeout!) {
      activeTimeRef.current += elapsed;
    }
    
    lastUpdateRef.current = now;
  }, [isPaused, opts.idleTimeout]);
  
  // Reset session
  const reset = useCallback(() => {
    sessionStartRef.current = new Date();
    lastWordCountRef.current = 0;
    lastActivityRef.current = Date.now();
    wordEventsRef.current = [];
    keystrokesRef.current = 0;
    activeTimeRef.current = 0;
    lastUpdateRef.current = Date.now();
    burstStartRef.current = null;
    burstWordsRef.current = 0;
    burstsRef.current = [];
    peakWpmRef.current = 0;
    setMetrics(createInitialMetrics());
  }, []);
  
  // Pause/resume
  const pause = useCallback(() => setIsPaused(true), []);
  const resume = useCallback(() => {
    setIsPaused(false);
    lastUpdateRef.current = Date.now();
  }, []);
  
  // Listen to editor changes
  useEffect(() => {
    if (!editor || isPaused) return;
    
    const handleUpdate = () => {
      const text = editor.getText();
      const currentWordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
      const delta = currentWordCount - lastWordCountRef.current;
      
      // Record event
      const event: WordEvent = {
        timestamp: Date.now(),
        wordCount: currentWordCount,
        delta,
      };
      wordEventsRef.current.push(event);
      
      // Limit event history
      const maxEvents = 1000;
      if (wordEventsRef.current.length > maxEvents) {
        wordEventsRef.current = wordEventsRef.current.slice(-maxEvents);
      }
      
      // Track burst
      trackBurst(delta);
      
      // Update last word count
      lastWordCountRef.current = currentWordCount;
      lastActivityRef.current = Date.now();
    };
    
    // Track keystrokes
    const handleKeydown = () => {
      keystrokesRef.current += 1;
      lastActivityRef.current = Date.now();
    };
    
    editor.on('update', handleUpdate);
    document.addEventListener('keydown', handleKeydown);
    
    // Initialize word count
    const text = editor.getText();
    lastWordCountRef.current = text.trim() ? text.trim().split(/\s+/).length : 0;
    
    return () => {
      editor.off('update', handleUpdate);
      document.removeEventListener('keydown', handleKeydown);
    };
  }, [editor, isPaused, trackBurst]);
  
  // Update metrics periodically
  useEffect(() => {
    if (isPaused) return;
    
    const interval = setInterval(() => {
      updateActiveTime();
      checkBurstEnd();
      
      const now = Date.now();
      const sessionDuration = now - sessionStartRef.current.getTime();
      
      // Calculate totals from events
      const wordsWritten = wordEventsRef.current.reduce(
        (sum, e) => sum + (e.delta > 0 ? e.delta : 0),
        0
      );
      const wordsDeleted = wordEventsRef.current.reduce(
        (sum, e) => sum + (e.delta < 0 ? Math.abs(e.delta) : 0),
        0
      );
      
      // Calculate burst stats
      const completedBursts = burstsRef.current;
      const avgBurstLength =
        completedBursts.length > 0
          ? completedBursts.reduce((a, b) => a + b, 0) / completedBursts.length
          : 0;
      
      setMetrics({
        wordsWritten,
        wordsDeleted,
        netWords: wordsWritten - wordsDeleted,
        wordsPerMinute: calculateWpm(),
        sessionDuration,
        activeTime: activeTimeRef.current,
        typingBursts: completedBursts.length + (burstStartRef.current ? 1 : 0),
        avgBurstLength: Math.round(avgBurstLength),
        sessionStart: sessionStartRef.current,
        peakWpm: Math.round(peakWpmRef.current),
        totalKeystrokes: keystrokesRef.current,
      });
    }, opts.updateInterval);
    
    return () => clearInterval(interval);
  }, [isPaused, opts.updateInterval, updateActiveTime, checkBurstEnd, calculateWpm]);
  
  return { metrics, reset, pause, resume, isPaused };
}

/**
 * Format session duration for display.
 */
export function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  
  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  }
  return `${seconds}s`;
}

/**
 * Calculate productivity score (0-100).
 */
export function calculateProductivityScore(metrics: SessionMetrics): number {
  if (metrics.sessionDuration < 60000) return 0; // Need at least 1 minute
  
  // Factors:
  // 1. WPM relative to typical (40 WPM)
  const wpmScore = Math.min(metrics.wordsPerMinute / 40, 1.5) * 30;
  
  // 2. Active time percentage
  const activePercent = metrics.activeTime / metrics.sessionDuration;
  const activeScore = activePercent * 30;
  
  // 3. Net positive words
  const netRatio = metrics.wordsWritten > 0
    ? metrics.netWords / metrics.wordsWritten
    : 0;
  const netScore = Math.max(netRatio, 0) * 20;
  
  // 4. Burst consistency
  const burstScore = Math.min(metrics.typingBursts / 10, 1) * 20;
  
  return Math.round(Math.min(wpmScore + activeScore + netScore + burstScore, 100));
}

export default useSessionVelocity;
