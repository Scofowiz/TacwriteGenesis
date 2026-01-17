/**
 * Chat Sessions List (T173)
 * 
 * Component for displaying and managing chat sessions.
 */

import React, { useState, useEffect } from 'react';
import type { ChatSession } from './types';
import { getChatSessionManager, formatSessionDate, getSessionStats } from './session-manager';

interface ChatSessionsListProps {
  documentId: string;
  currentSessionId?: string;
  onSessionSelect: (session: ChatSession) => void;
  onNewSession: () => void;
  onDeleteSession?: (sessionId: string) => void;
  compact?: boolean;
}

export const ChatSessionsList: React.FC<ChatSessionsListProps> = ({
  documentId,
  currentSessionId,
  onSessionSelect,
  onNewSession,
  onDeleteSession,
  compact = false,
}) => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  const manager = getChatSessionManager();
  
  useEffect(() => {
    loadSessions();
  }, [documentId]);
  
  const loadSessions = async () => {
    setIsLoading(true);
    try {
      const loaded = await manager.listSessions(documentId);
      setSessions(loaded);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleDelete = async (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (confirm('Delete this chat session?')) {
      await manager.deleteSession(sessionId);
      setSessions(prev => prev.filter(s => s.id !== sessionId));
      onDeleteSession?.(sessionId);
    }
  };
  
  const filteredSessions = searchQuery
    ? sessions.filter(s => 
        s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.messages.some(m => m.content.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : sessions;
  
  if (compact) {
    return (
      <div className="chat-sessions-compact">
        <select
          value={currentSessionId || ''}
          onChange={e => {
            if (e.target.value === 'new') {
              onNewSession();
            } else {
              const session = sessions.find(s => s.id === e.target.value);
              if (session) onSessionSelect(session);
            }
          }}
          className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800"
        >
          <option value="new">+ New Chat</option>
          {sessions.map(session => (
            <option key={session.id} value={session.id}>
              {session.title}
            </option>
          ))}
        </select>
      </div>
    );
  }
  
  return (
    <div className="chat-sessions-list flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={onNewSession}
          className="w-full py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 flex items-center justify-center gap-2"
        >
          <span>+</span>
          <span>New Chat</span>
        </button>
      </div>
      
      {/* Search */}
      {sessions.length > 3 && (
        <div className="p-3 border-b border-gray-200 dark:border-gray-700">
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search chats..."
            className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800"
          />
        </div>
      )}
      
      {/* Sessions List */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <span className="text-gray-400 animate-pulse">Loading...</span>
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <p>No chat sessions yet</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {filteredSessions.map(session => (
              <SessionItem
                key={session.id}
                session={session}
                isActive={session.id === currentSessionId}
                onClick={() => onSessionSelect(session)}
                onDelete={onDeleteSession ? (e) => handleDelete(session.id, e) : undefined}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

interface SessionItemProps {
  session: ChatSession;
  isActive: boolean;
  onClick: () => void;
  onDelete?: (e: React.MouseEvent) => void;
}

const SessionItem: React.FC<SessionItemProps> = ({
  session,
  isActive,
  onClick,
  onDelete,
}) => {
  const stats = getSessionStats(session);
  const lastMessage = session.messages[session.messages.length - 1];
  
  return (
    <button
      onClick={onClick}
      className={`w-full p-3 text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors ${
        isActive ? 'bg-blue-50 dark:bg-blue-900/20 border-l-2 border-blue-500' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-gray-900 dark:text-gray-100 truncate text-sm">
            {session.title}
          </h4>
          
          {lastMessage && (
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
              {lastMessage.role === 'user' ? 'You: ' : 'AI: '}
              {lastMessage.content.slice(0, 50)}
            </p>
          )}
          
          <div className="flex items-center gap-2 mt-1 text-xs text-gray-400">
            <span>{formatSessionDate(session.updatedAt)}</span>
            <span>•</span>
            <span>{stats.messageCount} messages</span>
          </div>
        </div>
        
        {onDelete && (
          <button
            onClick={onDelete}
            className="p-1 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
            title="Delete session"
          >
            🗑
          </button>
        )}
      </div>
    </button>
  );
};

export default ChatSessionsList;
