/**
 * Chat Index (T174)
 * 
 * Exports all chat components and utilities.
 */

// Types
export * from './types';

// Controller
export {
  createChatController,
  estimateTokens,
  truncateToTokenBudget,
  type ChatControllerOptions,
  type ChatController,
} from './chat-controller';

// Session Management
export {
  createChatSessionManager,
  getChatSessionManager,
  generateSessionTitle,
  formatSessionDate,
  getSessionStats,
  type ChatSessionManager,
} from './session-manager';

// React Hook
export { useChat, type UseChatOptions, type UseChatReturn } from './useChat';

// UI Components
export { ChatView } from './ChatView';
export { ChatSessionsList } from './ChatSessionsList';
