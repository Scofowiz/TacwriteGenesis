/**
 * Chat History Service (T131)
 * 
 * Manages chat message persistence using IndexedDB.
 * Supports history loading, saving, and cleanup.
 */

import Dexie, { Table } from 'dexie';

interface StoredMessage {
  id: string;
  sessionId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  metadata?: {
    model?: string;
    tokens?: number;
    quality?: number;
  };
}

interface ChatSession {
  id: string;
  title?: string;
  createdAt: Date;
  updatedAt: Date;
  messageCount: number;
  preview?: string;
}

class ChatHistoryDB extends Dexie {
  messages!: Table<StoredMessage, string>;
  sessions!: Table<ChatSession, string>;

  constructor() {
    super('tacwrite-chat-history');
    
    this.version(1).stores({
      messages: 'id, sessionId, timestamp, role',
      sessions: 'id, createdAt, updatedAt',
    });
  }
}

let db: ChatHistoryDB | null = null;

function getDB(): ChatHistoryDB {
  if (!db) {
    db = new ChatHistoryDB();
  }
  return db;
}

/**
 * Hook for managing chat history
 */
export function useChatHistory() {
  const saveMessage = async (sessionId: string, message: {
    id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: Date;
    metadata?: StoredMessage['metadata'];
  }) => {
    try {
      const database = getDB();

      // Save message
      await database.messages.put({
        ...message,
        sessionId,
      });

      // Update or create session
      const session = await database.sessions.get(sessionId);
      if (session) {
        await database.sessions.update(sessionId, {
          updatedAt: new Date(),
          messageCount: session.messageCount + 1,
          preview: message.content.slice(0, 100),
        });
      } else {
        await database.sessions.add({
          id: sessionId,
          createdAt: new Date(),
          updatedAt: new Date(),
          messageCount: 1,
          preview: message.content.slice(0, 100),
        });
      }
    } catch (err) {
      console.error('Failed to save message:', err);
    }
  };

  const loadHistory = async (sessionId: string, limit = 50): Promise<StoredMessage[]> => {
    try {
      const database = getDB();
      
      const messages = await database.messages
        .where('sessionId')
        .equals(sessionId)
        .sortBy('timestamp');

      // Return last N messages
      return messages.slice(-limit);
    } catch (err) {
      console.error('Failed to load history:', err);
      return [];
    }
  };

  const clearHistory = async (sessionId: string) => {
    try {
      const database = getDB();
      
      await database.messages
        .where('sessionId')
        .equals(sessionId)
        .delete();

      await database.sessions.delete(sessionId);
    } catch (err) {
      console.error('Failed to clear history:', err);
    }
  };

  const listSessions = async (limit = 20): Promise<ChatSession[]> => {
    try {
      const database = getDB();
      
      const sessions = await database.sessions
        .orderBy('updatedAt')
        .reverse()
        .limit(limit)
        .toArray();

      return sessions;
    } catch (err) {
      console.error('Failed to list sessions:', err);
      return [];
    }
  };

  const deleteSession = async (sessionId: string) => {
    return clearHistory(sessionId);
  };

  const searchHistory = async (query: string, sessionId?: string): Promise<StoredMessage[]> => {
    try {
      const database = getDB();
      const queryLower = query.toLowerCase();
      
      let messages: StoredMessage[];
      
      if (sessionId) {
        messages = await database.messages
          .where('sessionId')
          .equals(sessionId)
          .toArray();
      } else {
        messages = await database.messages.toArray();
      }

      // Filter by content
      return messages.filter((msg) =>
        msg.content.toLowerCase().includes(queryLower)
      );
    } catch (err) {
      console.error('Failed to search history:', err);
      return [];
    }
  };

  const getSessionStats = async (sessionId: string): Promise<{
    messageCount: number;
    userMessages: number;
    assistantMessages: number;
    firstMessage: Date | null;
    lastMessage: Date | null;
    totalTokens: number;
  }> => {
    try {
      const database = getDB();
      
      const messages = await database.messages
        .where('sessionId')
        .equals(sessionId)
        .toArray();

      if (messages.length === 0) {
        return {
          messageCount: 0,
          userMessages: 0,
          assistantMessages: 0,
          firstMessage: null,
          lastMessage: null,
          totalTokens: 0,
        };
      }

      const sorted = messages.sort(
        (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
      );

      return {
        messageCount: messages.length,
        userMessages: messages.filter((m) => m.role === 'user').length,
        assistantMessages: messages.filter((m) => m.role === 'assistant').length,
        firstMessage: sorted[0].timestamp,
        lastMessage: sorted[sorted.length - 1].timestamp,
        totalTokens: messages.reduce(
          (sum, m) => sum + (m.metadata?.tokens || 0),
          0
        ),
      };
    } catch (err) {
      console.error('Failed to get session stats:', err);
      return {
        messageCount: 0,
        userMessages: 0,
        assistantMessages: 0,
        firstMessage: null,
        lastMessage: null,
        totalTokens: 0,
      };
    }
  };

  const cleanupOldHistory = async (maxAgeDays = 30) => {
    try {
      const database = getDB();
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - maxAgeDays);

      // Find old sessions
      const oldSessions = await database.sessions
        .where('updatedAt')
        .below(cutoff)
        .toArray();

      // Delete messages and sessions
      for (const session of oldSessions) {
        await database.messages
          .where('sessionId')
          .equals(session.id)
          .delete();
        await database.sessions.delete(session.id);
      }

      return oldSessions.length;
    } catch (err) {
      console.error('Failed to cleanup old history:', err);
      return 0;
    }
  };

  const exportHistory = async (sessionId?: string): Promise<string> => {
    try {
      const database = getDB();
      
      let messages: StoredMessage[];
      
      if (sessionId) {
        messages = await database.messages
          .where('sessionId')
          .equals(sessionId)
          .sortBy('timestamp');
      } else {
        messages = await database.messages
          .orderBy('timestamp')
          .toArray();
      }

      return JSON.stringify(messages, null, 2);
    } catch (err) {
      console.error('Failed to export history:', err);
      return '[]';
    }
  };

  return {
    saveMessage,
    loadHistory,
    clearHistory,
    listSessions,
    deleteSession,
    searchHistory,
    getSessionStats,
    cleanupOldHistory,
    exportHistory,
  };
}

/**
 * Get chat history database instance for direct access
 */
export function getChatHistoryDB(): ChatHistoryDB {
  return getDB();
}

export default useChatHistory;
