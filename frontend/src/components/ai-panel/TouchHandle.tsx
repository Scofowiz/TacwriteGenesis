/**
 * Touch Handle Component (T133)
 * 
 * Visual touch targets for drag and resize operations.
 * Optimized for iPad and other touch devices.
 */

import React, { useCallback } from 'react';

interface TouchHandleProps {
  type: 'drag' | 'resize';
  position?: 'top' | 'bottom' | 'left' | 'right' | 'corner';
  onTouchStart?: (e: React.TouchEvent) => void;
  onMouseDown?: (e: React.MouseEvent) => void;
  isActive?: boolean;
  className?: string;
}

export function TouchHandle({
  type,
  position = 'corner',
  onTouchStart,
  onMouseDown,
  isActive = false,
  className = '',
}: TouchHandleProps): React.ReactElement {
  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      e.stopPropagation();
      onTouchStart?.(e);
    },
    [onTouchStart]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onMouseDown?.(e);
    },
    [onMouseDown]
  );

  if (type === 'drag') {
    return (
      <div
        onTouchStart={handleTouchStart}
        onMouseDown={handleMouseDown}
        className={`
          touch-drag-handle flex items-center justify-center
          cursor-grab active:cursor-grabbing
          transition-colors
          ${isActive ? 'bg-purple-100 dark:bg-purple-900/30' : ''}
          ${className}
        `}
        style={{ touchAction: 'none' }}
      >
        {/* Drag indicator dots */}
        <div className="flex gap-0.5">
          <div className="w-1 h-1 rounded-full bg-gray-400" />
          <div className="w-1 h-1 rounded-full bg-gray-400" />
          <div className="w-1 h-1 rounded-full bg-gray-400" />
          <div className="w-1 h-1 rounded-full bg-gray-400" />
          <div className="w-1 h-1 rounded-full bg-gray-400" />
          <div className="w-1 h-1 rounded-full bg-gray-400" />
        </div>
      </div>
    );
  }

  // Resize handles based on position
  const positionStyles: Record<string, string> = {
    top: 'top-0 left-1/2 -translate-x-1/2 cursor-ns-resize w-16 h-3',
    bottom: 'bottom-0 left-1/2 -translate-x-1/2 cursor-ns-resize w-16 h-3',
    left: 'left-0 top-1/2 -translate-y-1/2 cursor-ew-resize w-3 h-16',
    right: 'right-0 top-1/2 -translate-y-1/2 cursor-ew-resize w-3 h-16',
    corner: 'bottom-0 right-0 cursor-nwse-resize w-6 h-6',
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onMouseDown={handleMouseDown}
      className={`
        touch-resize-handle absolute
        ${positionStyles[position]}
        flex items-center justify-center
        transition-opacity
        ${isActive ? 'opacity-100' : 'opacity-0 hover:opacity-100'}
        ${className}
      `}
      style={{ touchAction: 'none' }}
    >
      {position === 'corner' ? (
        <svg
          className="w-4 h-4 text-gray-400"
          fill="currentColor"
          viewBox="0 0 24 24"
        >
          <path d="M22 22H16V20H20V16H22V22ZM22 14H20V10H22V14ZM14 22H10V20H14V22Z" />
        </svg>
      ) : position === 'top' || position === 'bottom' ? (
        <div className="w-10 h-1 rounded-full bg-gray-300 dark:bg-gray-600" />
      ) : (
        <div className="w-1 h-10 rounded-full bg-gray-300 dark:bg-gray-600" />
      )}
    </div>
  );
}

/**
 * Touch-optimized header for dragging
 */
interface TouchDragHeaderProps {
  children?: React.ReactNode;
  onDragStart?: () => void;
  onDragMove?: (delta: { x: number; y: number }) => void;
  onDragEnd?: () => void;
  className?: string;
}

export function TouchDragHeader({
  children,
  onDragStart,
  onDragMove,
  onDragEnd,
  className = '',
}: TouchDragHeaderProps): React.ReactElement {
  const startPosRef = React.useRef({ x: 0, y: 0 });
  const isDraggingRef = React.useRef(false);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    
    const touch = e.touches[0];
    startPosRef.current = { x: touch.clientX, y: touch.clientY };
    isDraggingRef.current = true;
    onDragStart?.();
  }, [onDragStart]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isDraggingRef.current || e.touches.length !== 1) return;
    
    const touch = e.touches[0];
    const delta = {
      x: touch.clientX - startPosRef.current.x,
      y: touch.clientY - startPosRef.current.y,
    };
    onDragMove?.(delta);
  }, [onDragMove]);

  const handleTouchEnd = useCallback(() => {
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
      onDragEnd?.();
    }
  }, [onDragEnd]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    startPosRef.current = { x: e.clientX, y: e.clientY };
    isDraggingRef.current = true;
    onDragStart?.();

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!isDraggingRef.current) return;
      
      const delta = {
        x: moveEvent.clientX - startPosRef.current.x,
        y: moveEvent.clientY - startPosRef.current.y,
      };
      onDragMove?.(delta);
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
      onDragEnd?.();
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  }, [onDragStart, onDragMove, onDragEnd]);

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      onMouseDown={handleMouseDown}
      className={`
        touch-drag-header cursor-grab active:cursor-grabbing
        select-none
        ${className}
      `}
      style={{ touchAction: 'none' }}
    >
      {children}
    </div>
  );
}

/**
 * Touch-optimized resize corner
 */
interface TouchResizeCornerProps {
  onResizeStart?: () => void;
  onResizeMove?: (delta: { width: number; height: number }) => void;
  onResizeEnd?: () => void;
  minSize?: { width: number; height: number };
  maxSize?: { width: number; height: number };
  className?: string;
}

export function TouchResizeCorner({
  onResizeStart,
  onResizeMove,
  onResizeEnd,
  minSize = { width: 200, height: 100 },
  maxSize = { width: 800, height: 900 },
  className = '',
}: TouchResizeCornerProps): React.ReactElement {
  const startPosRef = React.useRef({ x: 0, y: 0 });
  const isResizingRef = React.useRef(false);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    e.stopPropagation();
    if (e.touches.length !== 1) return;
    
    const touch = e.touches[0];
    startPosRef.current = { x: touch.clientX, y: touch.clientY };
    isResizingRef.current = true;
    onResizeStart?.();
  }, [onResizeStart]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    e.stopPropagation();
    if (!isResizingRef.current || e.touches.length !== 1) return;
    
    const touch = e.touches[0];
    const delta = {
      width: touch.clientX - startPosRef.current.x,
      height: touch.clientY - startPosRef.current.y,
    };
    onResizeMove?.(delta);
  }, [onResizeMove]);

  const handleTouchEnd = useCallback(() => {
    if (isResizingRef.current) {
      isResizingRef.current = false;
      onResizeEnd?.();
    }
  }, [onResizeEnd]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    startPosRef.current = { x: e.clientX, y: e.clientY };
    isResizingRef.current = true;
    onResizeStart?.();

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!isResizingRef.current) return;
      
      const delta = {
        width: moveEvent.clientX - startPosRef.current.x,
        height: moveEvent.clientY - startPosRef.current.y,
      };
      onResizeMove?.(delta);
    };

    const handleMouseUp = () => {
      isResizingRef.current = false;
      onResizeEnd?.();
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  }, [onResizeStart, onResizeMove, onResizeEnd]);

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      onMouseDown={handleMouseDown}
      className={`
        absolute bottom-0 right-0 w-8 h-8
        cursor-nwse-resize
        flex items-center justify-center
        opacity-50 hover:opacity-100
        transition-opacity
        ${className}
      `}
      style={{ touchAction: 'none' }}
    >
      <svg
        className="w-5 h-5 text-gray-400"
        fill="currentColor"
        viewBox="0 0 24 24"
      >
        <path d="M22 22H16V20H20V16H22V22ZM22 14H20V10H22V14ZM14 22H10V20H14V22Z" />
      </svg>
    </div>
  );
}

export default TouchHandle;
