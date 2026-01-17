/**
 * Skeleton Loading States - T212
 * 
 * Reusable skeleton components for loading states.
 */

import { HTMLAttributes, forwardRef } from 'react';
import { cn } from '../../lib/utils';

interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  /** Width of the skeleton */
  width?: string | number;
  /** Height of the skeleton */
  height?: string | number;
  /** Shape variant */
  variant?: 'text' | 'circular' | 'rectangular' | 'rounded';
  /** Animation type */
  animation?: 'pulse' | 'shimmer' | 'none';
}

export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(
  ({ 
    className, 
    width, 
    height, 
    variant = 'text',
    animation = 'pulse',
    style,
    ...props 
  }, ref) => {
    const variantStyles = {
      text: 'rounded',
      circular: 'rounded-full',
      rectangular: 'rounded-none',
      rounded: 'rounded-lg'
    };
    
    const animationStyles = {
      pulse: 'animate-pulse',
      shimmer: 'animate-shimmer bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 dark:from-gray-700 dark:via-gray-600 dark:to-gray-700 bg-[length:200%_100%]',
      none: ''
    };
    
    return (
      <div
        ref={ref}
        className={cn(
          'bg-gray-200 dark:bg-gray-700',
          variantStyles[variant],
          animationStyles[animation],
          className
        )}
        style={{
          width: typeof width === 'number' ? `${width}px` : width,
          height: typeof height === 'number' ? `${height}px` : height,
          ...style
        }}
        aria-hidden="true"
        {...props}
      />
    );
  }
);

Skeleton.displayName = 'Skeleton';

// Text skeleton with multiple lines
interface TextSkeletonProps extends HTMLAttributes<HTMLDivElement> {
  lines?: number;
  lastLineWidth?: string;
  spacing?: 'tight' | 'normal' | 'loose';
}

export function TextSkeleton({ 
  lines = 3, 
  lastLineWidth = '60%',
  spacing = 'normal',
  className,
  ...props 
}: TextSkeletonProps) {
  const spacingStyles = {
    tight: 'space-y-1',
    normal: 'space-y-2',
    loose: 'space-y-3'
  };
  
  return (
    <div className={cn(spacingStyles[spacing], className)} {...props}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          variant="text"
          height={16}
          width={i === lines - 1 ? lastLineWidth : '100%'}
        />
      ))}
    </div>
  );
}

// Avatar skeleton
interface AvatarSkeletonProps extends HTMLAttributes<HTMLDivElement> {
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function AvatarSkeleton({ 
  size = 'md', 
  className,
  ...props 
}: AvatarSkeletonProps) {
  const sizeMap = {
    sm: 32,
    md: 40,
    lg: 48,
    xl: 64
  };
  
  return (
    <Skeleton
      variant="circular"
      width={sizeMap[size]}
      height={sizeMap[size]}
      className={className}
      {...props}
    />
  );
}

// Card skeleton
export function CardSkeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-lg border border-gray-200 dark:border-gray-700 p-4 space-y-4',
        className
      )}
      {...props}
    >
      <div className="flex items-center space-x-4">
        <AvatarSkeleton size="md" />
        <div className="flex-1 space-y-2">
          <Skeleton height={16} width="40%" />
          <Skeleton height={12} width="60%" />
        </div>
      </div>
      <TextSkeleton lines={3} />
      <div className="flex justify-end space-x-2">
        <Skeleton variant="rounded" height={32} width={80} />
        <Skeleton variant="rounded" height={32} width={80} />
      </div>
    </div>
  );
}

// Document list item skeleton
export function DocumentItemSkeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'flex items-center space-x-3 p-3 rounded-lg',
        className
      )}
      {...props}
    >
      <Skeleton variant="rounded" width={40} height={40} />
      <div className="flex-1 space-y-2">
        <Skeleton height={14} width="60%" />
        <Skeleton height={12} width="40%" />
      </div>
      <Skeleton variant="circular" width={24} height={24} />
    </div>
  );
}

// Document list skeleton
export function DocumentListSkeleton({ 
  count = 5, 
  className,
  ...props 
}: HTMLAttributes<HTMLDivElement> & { count?: number }) {
  return (
    <div className={cn('space-y-2', className)} {...props}>
      {Array.from({ length: count }).map((_, i) => (
        <DocumentItemSkeleton key={i} />
      ))}
    </div>
  );
}

// Editor skeleton
export function EditorSkeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('space-y-4', className)} {...props}>
      {/* Toolbar */}
      <div className="flex items-center space-x-2 p-2 border-b border-gray-200 dark:border-gray-700">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} variant="rounded" width={32} height={32} />
        ))}
        <div className="flex-1" />
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} variant="rounded" width={32} height={32} />
        ))}
      </div>
      
      {/* Editor content */}
      <div className="px-8 py-4 space-y-6">
        <Skeleton height={32} width="50%" /> {/* Title */}
        <TextSkeleton lines={4} spacing="loose" />
        <TextSkeleton lines={5} spacing="loose" />
        <TextSkeleton lines={3} spacing="loose" lastLineWidth="45%" />
      </div>
    </div>
  );
}

// Table skeleton
interface TableSkeletonProps extends HTMLAttributes<HTMLDivElement> {
  rows?: number;
  columns?: number;
}

export function TableSkeleton({ 
  rows = 5, 
  columns = 4, 
  className,
  ...props 
}: TableSkeletonProps) {
  return (
    <div className={cn('space-y-2', className)} {...props}>
      {/* Header */}
      <div className="flex space-x-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-t-lg">
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={i} height={16} width={`${100 / columns}%`} />
        ))}
      </div>
      
      {/* Rows */}
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="flex space-x-4 p-3 border-b border-gray-100 dark:border-gray-700">
          {Array.from({ length: columns }).map((_, colIndex) => (
            <Skeleton key={colIndex} height={14} width={`${100 / columns}%`} />
          ))}
        </div>
      ))}
    </div>
  );
}

// Panel skeleton
export function PanelSkeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden',
        className
      )}
      {...props}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <Skeleton height={20} width={150} />
        <Skeleton variant="circular" width={24} height={24} />
      </div>
      
      {/* Content */}
      <div className="p-4 space-y-4">
        <TextSkeleton lines={2} />
        <Skeleton variant="rounded" height={100} width="100%" />
        <div className="flex space-x-2">
          <Skeleton variant="rounded" height={36} width="100%" />
          <Skeleton variant="rounded" height={36} width={100} />
        </div>
      </div>
    </div>
  );
}

// Add shimmer animation to tailwind config
// In tailwind.config.js, add:
// animation: { shimmer: 'shimmer 2s ease-in-out infinite' }
// keyframes: { shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } } }

export default Skeleton;
