/**
 * AI Tutor Chat Component - T192
 * 
 * Interactive chat interface for the AI writing tutor.
 */

import React, { useState, useRef, useEffect } from 'react';
import { useAIStream } from '../../hooks/useAIStream';

interface TutorChatProps {
  lessonId?: string;
  lessonContent?: string;
  onClose: () => void;
}

interface TutorMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
}

export const TutorChat: React.FC<TutorChatProps> = ({
  lessonId,
  lessonContent,
  onClose
}) => {
  const [messages, setMessages] = useState<TutorMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `👋 Hi! I'm your AI writing tutor. I'm here to help you understand the lesson material and answer any questions about writing.

${lessonContent ? 'I can see you\'re reading a lesson - feel free to ask me anything about it!' : 'Ask me anything about grammar, style, structure, or any writing topic!'}`,
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const { streamResponse, isStreaming, streamContent, cancelStream } = useAIStream();

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamContent]);

  // Auto-focus input
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const generateId = () => `msg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!input.trim() || isLoading || isStreaming) return;

    const userMessage: TutorMessage = {
      id: generateId(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Build context for the tutor
      const context = {
        role: 'writing-tutor',
        lessonId,
        lessonContent: lessonContent?.slice(0, 2000), // Limit context size
        conversationHistory: messages.slice(-10).map(m => ({
          role: m.role,
          content: m.content
        }))
      };

      // In a real implementation, this would call the AI service
      // For now, we'll simulate a response
      const assistantId = generateId();
      
      // Simulate streaming response
      await streamResponse({
        action: 'tutor',
        content: input.trim(),
        context
      });

      // Add the streamed response to messages
      const assistantMessage: TutorMessage = {
        id: assistantId,
        role: 'assistant',
        content: streamContent || generateTutorResponse(input.trim(), lessonContent),
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Tutor chat error:', error);
      
      const errorMessage: TutorMessage = {
        id: generateId(),
        role: 'assistant',
        content: "I'm sorry, I encountered an error. Please try again.",
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  // Quick suggestion buttons
  const suggestions = [
    "Explain this concept",
    "Give me an example",
    "How do I apply this?",
    "What are common mistakes?"
  ];

  const handleSuggestionClick = (suggestion: string) => {
    setInput(suggestion);
    inputRef.current?.focus();
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center text-xl">
            🤖
          </div>
          <div>
            <h3 className="font-medium text-gray-900 dark:text-white">
              Writing Tutor
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Powered by AI • Purdue OWL Guidelines
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          aria-label="Close tutor"
        >
          ✕
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`
                max-w-[85%] rounded-2xl px-4 py-2
                ${message.role === 'user'
                  ? 'bg-blue-600 text-white rounded-br-md'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-bl-md'
                }
              `}
            >
              <p className="text-sm whitespace-pre-wrap">{message.content}</p>
              <p className={`
                text-xs mt-1
                ${message.role === 'user' 
                  ? 'text-blue-200' 
                  : 'text-gray-400 dark:text-gray-500'
                }
              `}>
                {formatTime(message.timestamp)}
              </p>
            </div>
          </div>
        ))}

        {/* Streaming indicator */}
        {isStreaming && streamContent && (
          <div className="flex justify-start">
            <div className="max-w-[85%] rounded-2xl px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-bl-md">
              <p className="text-sm whitespace-pre-wrap">{streamContent}</p>
              <span className="inline-block w-2 h-4 bg-gray-400 animate-pulse ml-1" />
            </div>
          </div>
        )}

        {/* Loading indicator */}
        {isLoading && !isStreaming && (
          <div className="flex justify-start">
            <div className="bg-gray-100 dark:bg-gray-700 rounded-2xl px-4 py-3 rounded-bl-md">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Suggestions */}
      {messages.length <= 2 && (
        <div className="px-4 pb-2 flex flex-wrap gap-2">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              onClick={() => handleSuggestionClick(suggestion)}
              className="px-3 py-1.5 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      {/* Input Area */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask your writing tutor..."
            rows={1}
            className="flex-1 px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-xl resize-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            disabled={isLoading || isStreaming}
          />
          
          {isStreaming ? (
            <button
              type="button"
              onClick={cancelStream}
              className="px-4 py-2 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-colors"
            >
              Stop
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="px-4 py-2 bg-purple-600 text-white rounded-xl hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Send
            </button>
          )}
        </div>
        
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-2 text-center">
          Press Enter to send, Shift+Enter for new line
        </p>
      </form>
    </div>
  );
};

// Helper functions

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function generateTutorResponse(question: string, lessonContent?: string): string {
  // Placeholder response generator - in real app, this would be handled by AI
  const lowerQuestion = question.toLowerCase();
  
  if (lowerQuestion.includes('example')) {
    return `Great question! Here's an example to illustrate the concept:

**Example:** Consider this sentence: "The quick brown fox jumps over the lazy dog."

This sentence demonstrates:
- Subject (The quick brown fox)
- Predicate (jumps over the lazy dog)
- Descriptive adjectives (quick, brown, lazy)

Would you like me to explain any part in more detail?`;
  }
  
  if (lowerQuestion.includes('mistake') || lowerQuestion.includes('error')) {
    return `Common mistakes to avoid:

1. **Fragment sentences** - Make sure every sentence has a subject and predicate
2. **Run-on sentences** - Don't join independent clauses without proper punctuation
3. **Subject-verb disagreement** - Match singular subjects with singular verbs
4. **Comma splices** - Don't join independent clauses with just a comma

Which of these would you like me to explain further?`;
  }
  
  if (lowerQuestion.includes('apply') || lowerQuestion.includes('use')) {
    return `Here's how to apply this concept in your writing:

1. **During drafting**: Keep these rules in mind as you write
2. **During revision**: Check each sentence against these principles
3. **Practice**: Try rewriting sentences from your own work

Would you like me to review a sample sentence from your writing?`;
  }
  
  return `That's a thoughtful question! 

Based on the lesson content, here's what I can share:

The key principle here is to focus on clarity and purpose in your writing. Every element should serve the reader's understanding.

Some tips:
• Read your work aloud to catch awkward phrasing
• Have someone else read it for feedback
• Take breaks between writing and editing

Is there a specific aspect you'd like me to clarify?`;
}

export default TutorChat;
