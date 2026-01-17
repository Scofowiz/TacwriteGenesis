/**
 * Tooltip Component - T215
 * 
 * Accessible, animated tooltips with multiple positions.
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';

type TooltipPosition = 'top' | 'bottom' | 'left' | 'right';

interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactNode;
  position?: TooltipPosition;
  delay?: number;
  disabled?: boolean;
  className?: string;
  maxWidth?: number;
  showArrow?: boolean;
}

interface TooltipCoords {
  top: number;
  left: number;
  arrowTop: number;
  arrowLeft: number;
  arrowRotation: string;
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  position = 'top',
  delay = 200,
  disabled = false,
  className = '',
  maxWidth = 250,
  showArrow = true
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [coords, setCoords] = useState<TooltipCoords | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout>();

  const calculatePosition = useCallback(() => {
    if (!triggerRef.current || !tooltipRef.current) return;

    const triggerRect = triggerRef.current.getBoundingClientRect();
    const tooltipRect = tooltipRef.current.getBoundingClientRect();
    const scrollY = window.scrollY;
    const scrollX = window.scrollX;
    
    const gap = 8; // Space between trigger and tooltip
    const arrowSize = 6;

    let top: number;
    let left: number;
    let arrowTop: number;
    let arrowLeft: number;
    let arrowRotation: string;

    switch (position) {
      case 'top':
        top = triggerRect.top + scrollY - tooltipRect.height - gap;
        left = triggerRect.left + scrollX + (triggerRect.width - tooltipRect.width) / 2;
        arrowTop = tooltipRect.height - 2;
        arrowLeft = tooltipRect.width / 2 - arrowSize;
        arrowRotation = 'rotate(180deg)';
        break;
      case 'bottom':
        top = triggerRect.bottom + scrollY + gap;
        left = triggerRect.left + scrollX + (triggerRect.width - tooltipRect.width) / 2;
        arrowTop = -arrowSize * 2 + 2;
        arrowLeft = tooltipRect.width / 2 - arrowSize;
        arrowRotation = 'rotate(0deg)';
        break;
      case 'left':
        top = triggerRect.top + scrollY + (triggerRect.height - tooltipRect.height) / 2;
        left = triggerRect.left + scrollX - tooltipRect.width - gap;
        arrowTop = tooltipRect.height / 2 - arrowSize;
        arrowLeft = tooltipRect.width - 2;
        arrowRotation = 'rotate(-90deg)';
        break;
      case 'right':
        top = triggerRect.top + scrollY + (triggerRect.height - tooltipRect.height) / 2;
        left = triggerRect.right + scrollX + gap;
        arrowTop = tooltipRect.height / 2 - arrowSize;
        arrowLeft = -arrowSize * 2 + 2;
        arrowRotation = 'rotate(90deg)';
        break;
    }

    // Viewport boundary checks
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // Horizontal bounds
    if (left < 10) left = 10;
    if (left + tooltipRect.width > viewportWidth - 10) {
      left = viewportWidth - tooltipRect.width - 10;
    }

    // Vertical bounds
    if (top < scrollY + 10) top = scrollY + 10;
    if (top + tooltipRect.height > scrollY + viewportHeight - 10) {
      top = scrollY + viewportHeight - tooltipRect.height - 10;
    }

    setCoords({ top, left, arrowTop, arrowLeft, arrowRotation });
  }, [position]);

  const showTooltip = () => {
    if (disabled) return;
    timeoutRef.current = setTimeout(() => {
      setIsVisible(true);
    }, delay);
  };

  const hideTooltip = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setIsVisible(false);
  };

  useEffect(() => {
    if (isVisible) {
      calculatePosition();
      window.addEventListener('scroll', calculatePosition, true);
      window.addEventListener('resize', calculatePosition);
    }
    return () => {
      window.removeEventListener('scroll', calculatePosition, true);
      window.removeEventListener('resize', calculatePosition);
    };
  }, [isVisible, calculatePosition]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return (
    <>
      <div
        ref={triggerRef}
        onMouseEnter={showTooltip}
        onMouseLeave={hideTooltip}
        onFocus={showTooltip}
        onBlur={hideTooltip}
        className="inline-block"
      >
        {children}
      </div>
      
      {isVisible && createPortal(
        <div
          ref={tooltipRef}
          role="tooltip"
          className={`
            fixed z-[9999] px-3 py-2 text-sm text-white
            bg-gray-900 dark:bg-gray-700 rounded-lg shadow-lg
            animate-in fade-in-0 zoom-in-95 duration-150
            ${className}
          `}
          style={{
            top: coords?.top ?? -9999,
            left: coords?.left ?? -9999,
            maxWidth,
            visibility: coords ? 'visible' : 'hidden'
          }}
        >
          {content}
          
          {showArrow && coords && (
            <div
              className="absolute w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[6px] border-b-gray-900 dark:border-b-gray-700"
              style={{
                top: coords.arrowTop,
                left: coords.arrowLeft,
                transform: coords.arrowRotation
              }}
            />
          )}
        </div>,
        document.body
      )}
    </>
  );
};

// Keyboard shortcut variant
interface ShortcutTooltipProps extends Omit<TooltipProps, 'content'> {
  label: string;
  shortcut: string;
}

export const ShortcutTooltip: React.FC<ShortcutTooltipProps> = ({
  label,
  shortcut,
  children,
  ...props
}) => (
  <Tooltip
    {...props}
    content={
      <div className="flex items-center gap-2">
        <span>{label}</span>
        <kbd className="px-1.5 py-0.5 bg-gray-700 dark:bg-gray-600 rounded text-xs font-mono">
          {shortcut}
        </kbd>
      </div>
    }
  >
    {children}
  </Tooltip>
);

// Info tooltip with icon
interface InfoTooltipProps extends Omit<TooltipProps, 'children'> {
  size?: 'sm' | 'md' | 'lg';
}

export const InfoTooltip: React.FC<InfoTooltipProps> = ({
  size = 'md',
  ...props
}) => {
  const sizeClasses = {
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-5 h-5'
  };

  return (
    <Tooltip {...props}>
      <span 
        className={`
          inline-flex items-center justify-center
          ${sizeClasses[size]}
          text-gray-400 hover:text-gray-600 dark:hover:text-gray-300
          cursor-help
        `}
        tabIndex={0}
      >
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-full h-full">
          <path 
            fillRule="evenodd" 
            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z" 
            clipRule="evenodd" 
          />
        </svg>
      </span>
    </Tooltip>
  );
};

export default Tooltip;
