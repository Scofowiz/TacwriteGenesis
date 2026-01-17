/**
 * AI Panel Components Index
 * 
 * Exports all AI panel components for easy importing.
 */

// Main Panel
export { FloatingAIPanel, default as FloatingAIPanelDefault } from './FloatingAIPanel';
export { AIPanelContent } from './AIPanelContent';

// Panel Modes
export { 
  NormalMode, 
  ExpandedMode, 
  LensMode, 
  MinimizedMode,
  type PanelMode 
} from './PanelModes';
export { ModeSwitcher, ModeIndicator } from './ModeSwitcher';

// Quick Actions
export { QuickActions } from './QuickActions';
export { ActionButton, ActionButtonGroup, type ActionConfig } from './ActionButton';

// Chat
export { Chat } from './Chat';
export { MessageInput, SuggestedPrompts } from './MessageInput';
export { MessageList, DateSeparator, type Message } from './MessageList';
export { MessageBubble, TypingIndicator } from './MessageBubble';

// Streaming & Quality
export { StreamingResponse } from './StreamingResponse';
export { QualityMetrics } from './QualityMetrics';
export { QualityComparison } from './QualityComparison';
export { FeedbackButtons } from './FeedbackButtons';

// Touch Support
export { TouchHandle, TouchDragHeader, TouchResizeCorner } from './TouchHandle';
