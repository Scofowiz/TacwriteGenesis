/**
 * Floating AI Panel Component (T115-T117)
 * 
 * A draggable, resizable floating panel for AI assistance.
 * Provides quick access to AI features without leaving the editor.
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';

export interface FloatingPanelPosition {
  x: number;
  y: number;
}

export interface FloatingPanelSize {
  width: number;
  height: number;
}

interface FloatingAIPanelProps {
  isOpen: boolean;
  onClose: () => void;
  initialPosition?: FloatingPanelPosition;
  initialSize?: FloatingPanelSize;
  children: React.ReactNode;
  title?: string;
  className?: string;
}

const DEFAULT_POSITION: FloatingPanelPosition = { x: 100, y: 100 };
const DEFAULT_SIZE: FloatingPanelSize = { width: 400, height: 500 };
const MIN_WIDTH = 320;
const MIN_HEIGHT = 300;

export function FloatingAIPanel({
  isOpen,
  onClose,
  initialPosition = DEFAULT_POSITION,
  initialSize = DEFAULT_SIZE,
  children,
  title = 'AI Assistant',
  className = '',
}: FloatingAIPanelProps): React.ReactElement | null {
  const [position, setPosition] = useState(initialPosition);
  const [size, setSize] = useState(initialSize);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  
  const panelRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const positionStartRef = useRef({ x: 0, y: 0 });
  const sizeStartRef = useRef({ width: 0, height: 0 });

  // Handle drag start
  const handleDragStart = useCallback((e: React.MouseEvent) => {
    if (e.target !== e.currentTarget) return;
    
    e.preventDefault();
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    positionStartRef.current = { ...position };
  }, [position]);

  // Handle resize start
  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    sizeStartRef.current = { ...size };
  }, [size]);

  // Handle mouse move (for both drag and resize)
  useEffect(() => {
    if (!isDragging && !isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;

      if (isDragging) {
        const newX = Math.max(0, Math.min(window.innerWidth - size.width, positionStartRef.current.x + dx));
        const newY = Math.max(0, Math.min(window.innerHeight - 50, positionStartRef.current.y + dy));
        setPosition({ x: newX, y: newY });
      }

      if (isResizing) {
        const newWidth = Math.max(MIN_WIDTH, sizeStartRef.current.width + dx);
        const newHeight = Math.max(MIN_HEIGHT, sizeStartRef.current.height + dy);
        setSize({ width: newWidth, height: newHeight });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, isResizing, size.width]);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Save position to localStorage
  useEffect(() => {
    if (!isDragging && !isResizing) {
      localStorage.setItem('ai-panel-position', JSON.stringify(position));
      localStorage.setItem('ai-panel-size', JSON.stringify(size));
    }
  }, [position, size, isDragging, isResizing]);

  // Load position from localStorage
  useEffect(() => {
    const savedPosition = localStorage.getItem('ai-panel-position');
    const savedSize = localStorage.getItem('ai-panel-size');

    if (savedPosition) {
      try {
        setPosition(JSON.parse(savedPosition));
      } catch {}
    }

    if (savedSize) {
      try {
        setSize(JSON.parse(savedSize));
      } catch {}
    }
  }, []);

  if (!isOpen) return null;

  const panel = (
    <div
      ref={panelRef}
      style={{
        position: 'fixed',
        left: position.x,
        top: position.y,
        width: size.width,
        height: isMinimized ? 'auto' : size.height,
        zIndex: 9999,
      }}
      className={`
        bg-white dark:bg-gray-900
        border border-gray-200 dark:border-gray-700
        rounded-lg shadow-2xl
        flex flex-col
        transition-shadow duration-200
        ${isDragging ? 'cursor-grabbing shadow-2xl' : ''}
        ${className}
      `}
    >
      {/* Header */}
      <div
        onMouseDown={handleDragStart}
        className={`
          flex items-center justify-between
          px-4 py-2
          bg-gray-50 dark:bg-gray-800
          border-b border-gray-200 dark:border-gray-700
          rounded-t-lg
          cursor-grab
          select-none
          ${isDragging ? 'cursor-grabbing' : ''}
        `}
      >
        <div className="flex items-center gap-2">
          <svg
            className="w-4 h-4 text-purple-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
            />
          </svg>
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {title}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {/* Minimize Button */}
          <button
            onClick={() => setIsMinimized(!isMinimized)}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
            title={isMinimized ? 'Expand' : 'Minimize'}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {isMinimized ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
              )}
            </svg>
          </button>

          {/* Close Button */}
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
            title="Close (Esc)"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Content */}
      {!isMinimized && (
        <div className="flex-1 overflow-hidden">
          {children}
        </div>
      )}

      {/* Resize Handle */}
      {!isMinimized && (
        <div
          onMouseDown={handleResizeStart}
          className={`
            absolute bottom-0 right-0 w-4 h-4
            cursor-se-resize
            ${isResizing ? 'opacity-100' : 'opacity-0 hover:opacity-100'}
            transition-opacity
          `}
        >
          <svg
            className="w-4 h-4 text-gray-400"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M22 22H20V20H22V22ZM22 18H18V22H22V18ZM14 22H18V18H14V22ZM22 14H18V18H22V14Z" />
          </svg>
        </div>
      )}
    </div>
  );

  // Render via portal to ensure proper stacking
  return createPortal(panel, document.body);
}

/**
 * Hook for managing floating panel state
 */
export function useFloatingPanel(defaultOpen = false) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((prev) => !prev), []);

  return {
    isOpen,
    open,
    close,
    toggle,
  };
}

export default FloatingAIPanel;
