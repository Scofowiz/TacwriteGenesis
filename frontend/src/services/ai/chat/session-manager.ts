/**
 * Chat Session Manager (T172)
 * 
 * Manages multiple chat sessions with persistence.
 */

import Dexie, { type Table } from 'dexie';
import type { ChatSession, ChatMessage } from './types';

// Database for chat persistence
class ChatDatabase extends Dexie {
  sessions!: Table<ChatSession>;
  
  constructor() {
    super('tacwrite-chat');
    
    this.version(1).stores({
      sessions: 'id, documentId, updatedAt, title',
    });
  }
}

const db = new ChatDatabase();

export interface ChatSessionManager {
  /** List sessions for a document */
  listSessions: (documentId: string) => Promise<ChatSession[]>;
  /** Get a specific session */
  getSession: (sessionId: string) => Promise<ChatSession | undefined>;
  /** Save a session */
  saveSession: (session: ChatSession) => Promise<void>;
  /** Delete a session */
  deleteSession: (sessionId: string) => Promise<void>;
  /** Clear all sessions for a document */
  clearDocumentSessions: (documentId: string) => Promise<void>;
  /** Get recent sessions across all documents */
  getRecentSessions: (limit?: number) => Promise<ChatSession[]>;
  /** Search sessions by message content */
  searchSessions: (query: string, documentId?: string) => Promise<ChatSession[]>;
  /** Export sessions as JSON */
  exportSessions: (documentId?: string) => Promise<string>;
  /** Import sessions from JSON */
  importSessions: (json: string) => Promise<number>;
}

/**
 * Create a chat session manager
 */
export function createChatSessionManager(): ChatSessionManager {
  return {
    async listSessions(documentId) {
      return db.sessions
        .where('documentId')
        .equals(documentId)
        .reverse()
        .sortBy('updatedAt');
    },
    
    async getSession(sessionId) {
      return db.sessions.get(sessionId);
    },
    
    async saveSession(session) {
      await db.sessions.put(session);
    },
    
    async deleteSession(sessionId) {
      await db.sessions.delete(sessionId);
    },
    
    async clearDocumentSessions(documentId) {
      await db.sessions.where('documentId').equals(documentId).delete();
    },
    
    async getRecentSessions(limit = 10) {
      return db.sessions
        .orderBy('updatedAt')
        .reverse()
        .limit(limit)
        .toArray();
    },
    
    async searchSessions(query, documentId) {
      const lowerQuery = query.toLowerCase();
      
      let sessions = documentId
        ? await db.sessions.where('documentId').equals(documentId).toArray()
        : await db.sessions.toArray();
      
      return sessions.filter(session => {
        // Search in title
        if (session.title.toLowerCase().includes(lowerQuery)) {
          return true;
        }
        
        // Search in messages
        return session.messages.some(
          msg => msg.content.toLowerCase().includes(lowerQuery)
        );
      });
    },
    
    async exportSessions(documentId) {
      const sessions = documentId
        ? await db.sessions.where('documentId').equals(documentId).toArray()
        : await db.sessions.toArray();
      
      return JSON.stringify({
        version: 1,
        exportedAt: Date.now(),
        sessions,
      }, null, 2);
    },
    
    async importSessions(json) {
      const data = JSON.parse(json);
      
      if (!data.sessions || !Array.isArray(data.sessions)) {
        throw new Error('Invalid chat export format');
      }
      
      await db.sessions.bulkPut(data.sessions);
      return data.sessions.length;
    },
  };
}

// Singleton instance
let managerInstance: ChatSessionManager | null = null;

export function getChatSessionManager(): ChatSessionManager {
  if (!managerInstance) {
    managerInstance = createChatSessionManager();
  }
  return managerInstance;
}

/**
 * Generate a session title from messages
 */
export function generateSessionTitle(messages: ChatMessage[]): string {
  const firstUserMessage = messages.find(m => m.role === 'user');
  
  if (firstUserMessage) {
    const content = firstUserMessage.content;
    if (content.length <= 40) {
      return content;
    }
    return content.slice(0, 37) + '...';
  }
  
  return `Chat ${new Date().toLocaleDateString()}`;
}

/**
 * Format session date for display
 */
export function formatSessionDate(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  
  if (days === 0) {
    return 'Today';
  } else if (days === 1) {
    return 'Yesterday';
  } else if (days < 7) {
    return `${days} days ago`;
  } else {
    return date.toLocaleDateString();
  }
}

/**
 * Get session statistics
 */
export function getSessionStats(session: ChatSession): {
  messageCount: number;
  userMessageCount: number;
  assistantMessageCount: number;
  totalTokens: number;
  duration: number;
} {
  const userMessages = session.messages.filter(m => m.role === 'user');
  const assistantMessages = session.messages.filter(m => m.role === 'assistant');
  const totalTokens = session.messages.reduce((sum, m) => sum + (m.tokenCount || 0), 0);
  
  let duration = 0;
  if (session.messages.length >= 2) {
    const first = session.messages[0];
    const last = session.messages[session.messages.length - 1];
    duration = last.timestamp - first.timestamp;
  }
  
  return {
    messageCount: session.messages.length,
    userMessageCount: userMessages.length,
    assistantMessageCount: assistantMessages.length,
    totalTokens,
    duration,
  };
}
