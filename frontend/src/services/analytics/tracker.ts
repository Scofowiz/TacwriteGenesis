/**
 * Analytics Tracker (T176)
 * 
 * Tracks writing activity and collects analytics data.
 */

import Dexie, { type Table } from 'dexie';
import { v4 as uuidv4 } from 'uuid';
import type { WritingSession, DailyStats, DocumentStats, WritingPattern, AIUsageStats } from './types';

// Database for analytics persistence
class AnalyticsDatabase extends Dexie {
  sessions!: Table<WritingSession>;
  dailyStats!: Table<DailyStats>;
  documentStats!: Table<DocumentStats>;
  patterns!: Table<WritingPattern>;
  
  constructor() {
    super('tacwrite-analytics');
    
    this.version(1).stores({
      sessions: 'id, documentId, startTime, endTime',
      dailyStats: 'date',
      documentStats: 'documentId, updatedAt',
      patterns: '[hour+dayOfWeek]',
    });
  }
}

const db = new AnalyticsDatabase();

export interface AnalyticsTracker {
  /** Start a new writing session */
  startSession: (documentId: string) => string;
  /** End the current session */
  endSession: (sessionId: string) => Promise<void>;
  /** Record words written */
  recordWords: (sessionId: string, wordsWritten: number, wordsDeleted: number) => void;
  /** Record AI interaction */
  recordAIInteraction: (sessionId: string, wordsAccepted: number) => void;
  /** Record active time */
  recordActiveTime: (sessionId: string, ms: number) => void;
  /** Get current session */
  getCurrentSession: () => WritingSession | null;
  /** Update document stats */
  updateDocumentStats: (stats: Partial<DocumentStats> & { documentId: string }) => Promise<void>;
  /** Get session by ID */
  getSession: (sessionId: string) => Promise<WritingSession | undefined>;
}

/**
 * Create analytics tracker
 */
export function createAnalyticsTracker(): AnalyticsTracker {
  let currentSession: WritingSession | null = null;
  let updateTimer: ReturnType<typeof setInterval> | null = null;
  
  function startUpdateTimer(sessionId: string) {
    if (updateTimer) clearInterval(updateTimer);
    
    // Save session to DB every 30 seconds
    updateTimer = setInterval(async () => {
      if (currentSession && currentSession.id === sessionId) {
        await db.sessions.put(currentSession);
      }
    }, 30000);
  }
  
  async function updateDailyStats(session: WritingSession) {
    const date = new Date(session.startTime).toISOString().split('T')[0];
    
    const existing = await db.dailyStats.get(date);
    
    const updated: DailyStats = existing || {
      date,
      wordsWritten: 0,
      wordsDeleted: 0,
      netWords: 0,
      sessionCount: 0,
      activeTime: 0,
      aiInteractions: 0,
      aiWordsAccepted: 0,
      averageWPM: 0,
      streakDay: false,
    };
    
    updated.wordsWritten += session.wordsWritten;
    updated.wordsDeleted += session.wordsDeleted;
    updated.netWords += session.netWords;
    updated.sessionCount += 1;
    updated.activeTime += session.activeTime;
    updated.aiInteractions += session.aiInteractions;
    updated.aiWordsAccepted += session.aiWordsAccepted;
    
    // Calculate average WPM
    if (updated.activeTime > 0) {
      updated.averageWPM = Math.round(
        (updated.wordsWritten / (updated.activeTime / 60000))
      );
    }
    
    // Mark as streak day if net words positive
    updated.streakDay = updated.netWords > 0;
    
    await db.dailyStats.put(updated);
  }
  
  async function updatePatterns(session: WritingSession) {
    const date = new Date(session.startTime);
    const hour = date.getHours();
    const dayOfWeek = date.getDay();
    
    const key: [number, number] = [hour, dayOfWeek];
    const existing = await db.patterns.get(key);
    
    const pattern: WritingPattern = existing || {
      hour,
      dayOfWeek,
      wordsWritten: 0,
      sessionCount: 0,
      averageWPM: 0,
    };
    
    pattern.wordsWritten += session.wordsWritten;
    pattern.sessionCount += 1;
    
    if (session.activeTime > 0) {
      const sessionWPM = session.wordsWritten / (session.activeTime / 60000);
      pattern.averageWPM = Math.round(
        (pattern.averageWPM * (pattern.sessionCount - 1) + sessionWPM) / pattern.sessionCount
      );
    }
    
    await db.patterns.put(pattern);
  }
  
  return {
    startSession(documentId) {
      const session: WritingSession = {
        id: uuidv4(),
        documentId,
        startTime: Date.now(),
        wordsWritten: 0,
        wordsDeleted: 0,
        netWords: 0,
        activeTime: 0,
        totalTime: 0,
        aiInteractions: 0,
        aiWordsAccepted: 0,
      };
      
      currentSession = session;
      startUpdateTimer(session.id);
      
      return session.id;
    },
    
    async endSession(sessionId) {
      if (!currentSession || currentSession.id !== sessionId) return;
      
      if (updateTimer) {
        clearInterval(updateTimer);
        updateTimer = null;
      }
      
      currentSession.endTime = Date.now();
      currentSession.totalTime = currentSession.endTime - currentSession.startTime;
      
      // Save to DB
      await db.sessions.put(currentSession);
      
      // Update aggregates
      await updateDailyStats(currentSession);
      await updatePatterns(currentSession);
      
      currentSession = null;
    },
    
    recordWords(sessionId, wordsWritten, wordsDeleted) {
      if (!currentSession || currentSession.id !== sessionId) return;
      
      currentSession.wordsWritten += wordsWritten;
      currentSession.wordsDeleted += wordsDeleted;
      currentSession.netWords = currentSession.wordsWritten - currentSession.wordsDeleted;
    },
    
    recordAIInteraction(sessionId, wordsAccepted) {
      if (!currentSession || currentSession.id !== sessionId) return;
      
      currentSession.aiInteractions += 1;
      currentSession.aiWordsAccepted += wordsAccepted;
    },
    
    recordActiveTime(sessionId, ms) {
      if (!currentSession || currentSession.id !== sessionId) return;
      
      currentSession.activeTime += ms;
    },
    
    getCurrentSession() {
      return currentSession;
    },
    
    async updateDocumentStats(stats) {
      const existing = await db.documentStats.get(stats.documentId);
      
      const updated: DocumentStats = {
        documentId: stats.documentId,
        title: stats.title || existing?.title || 'Untitled',
        wordCount: stats.wordCount ?? existing?.wordCount ?? 0,
        characterCount: stats.characterCount ?? existing?.characterCount ?? 0,
        paragraphCount: stats.paragraphCount ?? existing?.paragraphCount ?? 0,
        sentenceCount: stats.sentenceCount ?? existing?.sentenceCount ?? 0,
        avgSentenceLength: stats.avgSentenceLength ?? existing?.avgSentenceLength ?? 0,
        avgWordLength: stats.avgWordLength ?? existing?.avgWordLength ?? 0,
        readingTime: stats.readingTime ?? existing?.readingTime ?? 0,
        speakingTime: stats.speakingTime ?? existing?.speakingTime ?? 0,
        uniqueWords: stats.uniqueWords ?? existing?.uniqueWords ?? 0,
        vocabularyRichness: stats.vocabularyRichness ?? existing?.vocabularyRichness ?? 0,
        aiContributionPercent: stats.aiContributionPercent ?? existing?.aiContributionPercent ?? 0,
        updatedAt: Date.now(),
      };
      
      await db.documentStats.put(updated);
    },
    
    async getSession(sessionId) {
      if (currentSession?.id === sessionId) {
        return currentSession;
      }
      return db.sessions.get(sessionId);
    },
  };
}

// Singleton instance
let trackerInstance: AnalyticsTracker | null = null;

export function getAnalyticsTracker(): AnalyticsTracker {
  if (!trackerInstance) {
    trackerInstance = createAnalyticsTracker();
  }
  return trackerInstance;
}

/**
 * Get analytics database for direct queries
 */
export function getAnalyticsDB() {
  return db;
}
