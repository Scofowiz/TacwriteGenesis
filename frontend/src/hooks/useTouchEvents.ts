/**
 * useTouchEvents Hook (T132)
 * 
 * Hook for handling touch events on the floating AI panel.
 * Supports drag, resize, swipe, and pinch gestures.
 */

import { useCallback, useRef, useEffect, useState } from 'react';

interface Position {
  x: number;
  y: number;
}

interface Size {
  width: number;
  height: number;
}

interface TouchState {
  isDragging: boolean;
  isResizing: boolean;
  isPinching: boolean;
  startPosition: Position;
  startSize: Size;
  currentTouch: Position | null;
}

interface UseTouchEventsOptions {
  onDragStart?: () => void;
  onDrag?: (delta: Position) => void;
  onDragEnd?: (position: Position) => void;
  onResize?: (delta: Size) => void;
  onResizeEnd?: (size: Size) => void;
  onSwipe?: (direction: 'left' | 'right' | 'up' | 'down') => void;
  onPinch?: (scale: number) => void;
  onTap?: () => void;
  onDoubleTap?: () => void;
  dragThreshold?: number;
  swipeThreshold?: number;
  swipeVelocityThreshold?: number;
}

interface UseTouchEventsReturn {
  touchHandlers: {
    onTouchStart: (e: React.TouchEvent) => void;
    onTouchMove: (e: React.TouchEvent) => void;
    onTouchEnd: (e: React.TouchEvent) => void;
    onTouchCancel: (e: React.TouchEvent) => void;
  };
  state: {
    isDragging: boolean;
    isResizing: boolean;
    isPinching: boolean;
  };
}

export function useTouchEvents(
  options: UseTouchEventsOptions = {}
): UseTouchEventsReturn {
  const {
    onDragStart,
    onDrag,
    onDragEnd,
    onResize,
    onResizeEnd,
    onSwipe,
    onPinch,
    onTap,
    onDoubleTap,
    dragThreshold = 10,
    swipeThreshold = 50,
    swipeVelocityThreshold = 0.3,
  } = options;

  const stateRef = useRef<TouchState>({
    isDragging: false,
    isResizing: false,
    isPinching: false,
    startPosition: { x: 0, y: 0 },
    startSize: { width: 0, height: 0 },
    currentTouch: null,
  });

  const touchStartTimeRef = useRef<number>(0);
  const touchStartPositionRef = useRef<Position>({ x: 0, y: 0 });
  const lastTapTimeRef = useRef<number>(0);
  const initialDistanceRef = useRef<number>(0);
  const velocityRef = useRef<Position>({ x: 0, y: 0 });
  const lastMoveTimeRef = useRef<number>(0);

  const [state, setState] = useState({
    isDragging: false,
    isResizing: false,
    isPinching: false,
  });

  const getDistance = useCallback((touch1: Touch, touch2: Touch): number => {
    const dx = touch1.clientX - touch2.clientX;
    const dy = touch1.clientY - touch2.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }, []);

  const getCenter = useCallback((touch1: Touch, touch2: Touch): Position => {
    return {
      x: (touch1.clientX + touch2.clientX) / 2,
      y: (touch1.clientY + touch2.clientY) / 2,
    };
  }, []);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    const now = Date.now();
    const touches = e.touches;

    if (touches.length === 1) {
      // Single touch - potential drag or tap
      const touch = touches[0];
      touchStartTimeRef.current = now;
      touchStartPositionRef.current = { x: touch.clientX, y: touch.clientY };
      stateRef.current.startPosition = { x: touch.clientX, y: touch.clientY };
      stateRef.current.currentTouch = { x: touch.clientX, y: touch.clientY };
      velocityRef.current = { x: 0, y: 0 };
      lastMoveTimeRef.current = now;

      // Check for double tap
      if (now - lastTapTimeRef.current < 300) {
        onDoubleTap?.();
        lastTapTimeRef.current = 0;
        return;
      }
    } else if (touches.length === 2) {
      // Two finger touch - potential pinch or resize
      initialDistanceRef.current = getDistance(touches[0], touches[1]);
      stateRef.current.isPinching = true;
      setState((prev) => ({ ...prev, isPinching: true }));
    }
  }, [getDistance, onDoubleTap]);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    const now = Date.now();
    const touches = e.touches;

    if (touches.length === 1 && !stateRef.current.isPinching) {
      const touch = touches[0];
      const dx = touch.clientX - stateRef.current.startPosition.x;
      const dy = touch.clientY - stateRef.current.startPosition.y;

      // Calculate velocity
      const dt = now - lastMoveTimeRef.current;
      if (dt > 0 && stateRef.current.currentTouch) {
        velocityRef.current = {
          x: (touch.clientX - stateRef.current.currentTouch.x) / dt,
          y: (touch.clientY - stateRef.current.currentTouch.y) / dt,
        };
      }
      lastMoveTimeRef.current = now;
      stateRef.current.currentTouch = { x: touch.clientX, y: touch.clientY };

      // Check if drag threshold exceeded
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance > dragThreshold && !stateRef.current.isDragging) {
        stateRef.current.isDragging = true;
        setState((prev) => ({ ...prev, isDragging: true }));
        onDragStart?.();
      }

      if (stateRef.current.isDragging) {
        onDrag?.({ x: dx, y: dy });
      }
    } else if (touches.length === 2) {
      // Pinch gesture
      const currentDistance = getDistance(touches[0], touches[1]);
      const scale = currentDistance / initialDistanceRef.current;
      onPinch?.(scale);
    }
  }, [dragThreshold, onDragStart, onDrag, onPinch, getDistance]);

  const onTouchEnd = useCallback((e: React.TouchEvent) => {
    const now = Date.now();
    const touchDuration = now - touchStartTimeRef.current;
    const startPos = touchStartPositionRef.current;
    const endPos = stateRef.current.currentTouch || startPos;

    if (stateRef.current.isDragging) {
      onDragEnd?.(endPos);
      stateRef.current.isDragging = false;
      setState((prev) => ({ ...prev, isDragging: false }));
    } else if (stateRef.current.isPinching && e.touches.length === 0) {
      stateRef.current.isPinching = false;
      setState((prev) => ({ ...prev, isPinching: false }));
    } else if (touchDuration < 300) {
      // Check for swipe
      const dx = endPos.x - startPos.x;
      const dy = endPos.y - startPos.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const velocity = Math.sqrt(
        velocityRef.current.x ** 2 + velocityRef.current.y ** 2
      );

      if (distance > swipeThreshold || velocity > swipeVelocityThreshold) {
        // Determine swipe direction
        const angle = Math.atan2(dy, dx) * (180 / Math.PI);
        let direction: 'left' | 'right' | 'up' | 'down';

        if (angle >= -45 && angle < 45) {
          direction = 'right';
        } else if (angle >= 45 && angle < 135) {
          direction = 'down';
        } else if (angle >= -135 && angle < -45) {
          direction = 'up';
        } else {
          direction = 'left';
        }

        onSwipe?.(direction);
      } else if (distance < dragThreshold) {
        // Tap
        lastTapTimeRef.current = now;
        onTap?.();
      }
    }

    stateRef.current.currentTouch = null;
  }, [dragThreshold, swipeThreshold, swipeVelocityThreshold, onDragEnd, onSwipe, onTap]);

  const onTouchCancel = useCallback(() => {
    stateRef.current.isDragging = false;
    stateRef.current.isResizing = false;
    stateRef.current.isPinching = false;
    stateRef.current.currentTouch = null;
    setState({ isDragging: false, isResizing: false, isPinching: false });
  }, []);

  return {
    touchHandlers: {
      onTouchStart,
      onTouchMove,
      onTouchEnd,
      onTouchCancel,
    },
    state,
  };
}

/**
 * Hook for detecting touch device
 */
export function useIsTouchDevice(): boolean {
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    const checkTouch = () => {
      setIsTouch(
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        // @ts-ignore
        navigator.msMaxTouchPoints > 0
      );
    };

    checkTouch();

    // Also listen for touch events to detect late-appearing touch capability
    const handleTouch = () => {
      setIsTouch(true);
      window.removeEventListener('touchstart', handleTouch);
    };

    window.addEventListener('touchstart', handleTouch, { passive: true });
    return () => window.removeEventListener('touchstart', handleTouch);
  }, []);

  return isTouch;
}

/**
 * Hook for handling touch-based panel resize
 */
export function useTouchResize(
  onResize: (width: number, height: number) => void,
  minSize: Size = { width: 200, height: 100 },
  maxSize: Size = { width: 800, height: 900 }
) {
  const startSizeRef = useRef<Size>({ width: 0, height: 0 });

  const handleResizeStart = useCallback((currentSize: Size) => {
    startSizeRef.current = currentSize;
  }, []);

  const handleResizeMove = useCallback(
    (delta: Position) => {
      const newWidth = Math.max(
        minSize.width,
        Math.min(maxSize.width, startSizeRef.current.width + delta.x)
      );
      const newHeight = Math.max(
        minSize.height,
        Math.min(maxSize.height, startSizeRef.current.height + delta.y)
      );
      onResize(newWidth, newHeight);
    },
    [onResize, minSize, maxSize]
  );

  return {
    handleResizeStart,
    handleResizeMove,
  };
}

export default useTouchEvents;
