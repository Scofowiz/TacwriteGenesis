/**
 * useAnalytics Hook (T178)
 * 
 * React hook for accessing analytics data.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import type {
  AnalyticsSummary,
  DailyStats,
  DocumentStats,
  WritingGoals,
  GoalProgress,
  StreakInfo,
  WritingPattern,
} from './types';
import { DEFAULT_GOALS } from './types';
import { getAnalyticsTracker, type AnalyticsTracker } from './tracker';
import {
  getAnalyticsSummary,
  getDailyStatsRange,
  getDocumentStats,
  getGoalProgress,
  getStreakInfo,
  getWritingPatterns,
} from './aggregator';

export interface UseAnalyticsOptions {
  /** Document ID to track */
  documentId?: string;
  /** Custom goals */
  goals?: WritingGoals;
  /** Auto-refresh interval (ms) */
  refreshInterval?: number;
}

export interface UseAnalyticsReturn {
  /** Analytics summary */
  summary: AnalyticsSummary | null;
  /** Current document stats */
  documentStats: DocumentStats | null;
  /** Daily stats for current week */
  weeklyStats: DailyStats[];
  /** Goal progress */
  goalProgress: GoalProgress | null;
  /** Streak info */
  streak: StreakInfo | null;
  /** Writing patterns */
  patterns: WritingPattern[];
  /** Is loading */
  isLoading: boolean;
  /** Error */
  error: Error | null;
  /** Refresh data */
  refresh: () => Promise<void>;
  /** Start tracking session */
  startSession: () => void;
  /** End tracking session */
  endSession: () => Promise<void>;
  /** Record words written */
  recordWords: (wordsWritten: number, wordsDeleted: number) => void;
  /** Record AI interaction */
  recordAI: (wordsAccepted: number) => void;
  /** Current session active */
  isSessionActive: boolean;
}

export function useAnalytics(options: UseAnalyticsOptions = {}): UseAnalyticsReturn {
  const { documentId, goals = DEFAULT_GOALS, refreshInterval = 60000 } = options;
  
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [documentStats, setDocumentStats] = useState<DocumentStats | null>(null);
  const [weeklyStats, setWeeklyStats] = useState<DailyStats[]>([]);
  const [goalProgress, setGoalProgress] = useState<GoalProgress | null>(null);
  const [streak, setStreak] = useState<StreakInfo | null>(null);
  const [patterns, setPatterns] = useState<WritingPattern[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [isSessionActive, setIsSessionActive] = useState(false);
  
  const trackerRef = useRef<AnalyticsTracker | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const activeTimeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  
  // Initialize tracker
  useEffect(() => {
    trackerRef.current = getAnalyticsTracker();
  }, []);
  
  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Load all analytics data in parallel
      const [
        summaryData,
        goalData,
        streakData,
        patternData,
      ] = await Promise.all([
        getAnalyticsSummary(goals),
        getGoalProgress(goals),
        getStreakInfo(goals),
        getWritingPatterns(),
      ]);
      
      setSummary(summaryData);
      setGoalProgress(goalData);
      setStreak(streakData);
      setPatterns(patternData);
      
      // Load weekly stats
      const today = new Date();
      const weekAgo = new Date(today.getTime() - 7 * 86400000);
      const weekly = await getDailyStatsRange(
        weekAgo.toISOString().split('T')[0],
        today.toISOString().split('T')[0]
      );
      setWeeklyStats(weekly);
      
      // Load document-specific stats if documentId provided
      if (documentId) {
        const docStats = await getDocumentStats(documentId);
        setDocumentStats(docStats || null);
      }
      
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsLoading(false);
    }
  }, [documentId, goals]);
  
  // Initial load
  useEffect(() => {
    loadData();
  }, [loadData]);
  
  // Auto-refresh
  useEffect(() => {
    if (refreshInterval <= 0) return;
    
    const interval = setInterval(loadData, refreshInterval);
    return () => clearInterval(interval);
  }, [loadData, refreshInterval]);
  
  const startSession = useCallback(() => {
    if (!trackerRef.current || !documentId) return;
    
    sessionIdRef.current = trackerRef.current.startSession(documentId);
    setIsSessionActive(true);
    
    // Track active time every 5 seconds
    activeTimeIntervalRef.current = setInterval(() => {
      if (sessionIdRef.current && trackerRef.current) {
        trackerRef.current.recordActiveTime(sessionIdRef.current, 5000);
      }
    }, 5000);
  }, [documentId]);
  
  const endSession = useCallback(async () => {
    if (!trackerRef.current || !sessionIdRef.current) return;
    
    if (activeTimeIntervalRef.current) {
      clearInterval(activeTimeIntervalRef.current);
      activeTimeIntervalRef.current = null;
    }
    
    await trackerRef.current.endSession(sessionIdRef.current);
    sessionIdRef.current = null;
    setIsSessionActive(false);
    
    // Refresh data after session ends
    await loadData();
  }, [loadData]);
  
  const recordWords = useCallback((wordsWritten: number, wordsDeleted: number) => {
    if (!trackerRef.current || !sessionIdRef.current) return;
    trackerRef.current.recordWords(sessionIdRef.current, wordsWritten, wordsDeleted);
  }, []);
  
  const recordAI = useCallback((wordsAccepted: number) => {
    if (!trackerRef.current || !sessionIdRef.current) return;
    trackerRef.current.recordAIInteraction(sessionIdRef.current, wordsAccepted);
  }, []);
  
  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (activeTimeIntervalRef.current) {
        clearInterval(activeTimeIntervalRef.current);
      }
    };
  }, []);
  
  return {
    summary,
    documentStats,
    weeklyStats,
    goalProgress,
    streak,
    patterns,
    isLoading,
    error,
    refresh: loadData,
    startSession,
    endSession,
    recordWords,
    recordAI,
    isSessionActive,
  };
}

export default useAnalytics;
