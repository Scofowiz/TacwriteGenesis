/**
 * Toast Notifications - T211
 * 
 * Accessible toast notification system with animations and auto-dismiss.
 */

import { create } from 'zustand';
import { useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  Info,
  X
} from 'lucide-react';

// Toast types
export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

interface ToastStore {
  toasts: Toast[];
  add: (toast: Omit<Toast, 'id'>) => string;
  remove: (id: string) => void;
  clear: () => void;
}

// Toast store
export const useToastStore = create<ToastStore>((set, get) => ({
  toasts: [],
  
  add: (toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const newToast: Toast = {
      id,
      duration: 5000,
      ...toast
    };
    
    set((state) => ({
      toasts: [...state.toasts, newToast]
    }));
    
    return id;
  },
  
  remove: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id)
    }));
  },
  
  clear: () => {
    set({ toasts: [] });
  }
}));

// Convenience functions
export const toast = {
  success: (title: string, message?: string, action?: Toast['action']) => {
    return useToastStore.getState().add({ type: 'success', title, message, action });
  },
  error: (title: string, message?: string, action?: Toast['action']) => {
    return useToastStore.getState().add({ type: 'error', title, message, action, duration: 8000 });
  },
  warning: (title: string, message?: string, action?: Toast['action']) => {
    return useToastStore.getState().add({ type: 'warning', title, message, action });
  },
  info: (title: string, message?: string, action?: Toast['action']) => {
    return useToastStore.getState().add({ type: 'info', title, message, action });
  },
  dismiss: (id: string) => {
    useToastStore.getState().remove(id);
  },
  dismissAll: () => {
    useToastStore.getState().clear();
  }
};

// Icons per type
const icons: Record<ToastType, typeof CheckCircle> = {
  success: CheckCircle,
  error: XCircle,
  warning: AlertTriangle,
  info: Info
};

// Colors per type
const typeStyles: Record<ToastType, { bg: string; border: string; icon: string }> = {
  success: {
    bg: 'bg-green-50 dark:bg-green-900/20',
    border: 'border-green-200 dark:border-green-800',
    icon: 'text-green-500 dark:text-green-400'
  },
  error: {
    bg: 'bg-red-50 dark:bg-red-900/20',
    border: 'border-red-200 dark:border-red-800',
    icon: 'text-red-500 dark:text-red-400'
  },
  warning: {
    bg: 'bg-yellow-50 dark:bg-yellow-900/20',
    border: 'border-yellow-200 dark:border-yellow-800',
    icon: 'text-yellow-500 dark:text-yellow-400'
  },
  info: {
    bg: 'bg-blue-50 dark:bg-blue-900/20',
    border: 'border-blue-200 dark:border-blue-800',
    icon: 'text-blue-500 dark:text-blue-400'
  }
};

// Single toast component
function ToastItem({ toast }: { toast: Toast }) {
  const { remove } = useToastStore();
  
  const Icon = icons[toast.type];
  const styles = typeStyles[toast.type];
  
  // Auto-dismiss
  useEffect(() => {
    if (toast.duration && toast.duration > 0) {
      const timer = setTimeout(() => {
        remove(toast.id);
      }, toast.duration);
      
      return () => clearTimeout(timer);
    }
  }, [toast.id, toast.duration, remove]);
  
  const handleDismiss = useCallback(() => {
    remove(toast.id);
  }, [toast.id, remove]);
  
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -20, scale: 0.95 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className={`
        pointer-events-auto w-full max-w-sm rounded-lg border shadow-lg
        ${styles.bg} ${styles.border}
      `}
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
    >
      <div className="flex items-start gap-3 p-4">
        {/* Icon */}
        <Icon className={`h-5 w-5 flex-shrink-0 ${styles.icon}`} aria-hidden="true" />
        
        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
            {toast.title}
          </p>
          {toast.message && (
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              {toast.message}
            </p>
          )}
          {toast.action && (
            <button
              onClick={() => {
                toast.action!.onClick();
                handleDismiss();
              }}
              className="mt-2 text-sm font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              {toast.action.label}
            </button>
          )}
        </div>
        
        {/* Dismiss button */}
        <button
          onClick={handleDismiss}
          className="flex-shrink-0 rounded-md p-1.5 text-gray-400 hover:text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          aria-label="Dismiss notification"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      
      {/* Progress bar for auto-dismiss */}
      {toast.duration && toast.duration > 0 && (
        <motion.div
          className="h-1 bg-current opacity-20 origin-left"
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: toast.duration / 1000, ease: 'linear' }}
          style={{ 
            backgroundColor: styles.icon.includes('green') ? '#22c55e' 
              : styles.icon.includes('red') ? '#ef4444'
              : styles.icon.includes('yellow') ? '#eab308'
              : '#3b82f6'
          }}
        />
      )}
    </motion.div>
  );
}

// Toast container
export function ToastContainer() {
  const { toasts } = useToastStore();
  
  return (
    <div
      aria-label="Notifications"
      className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} />
        ))}
      </AnimatePresence>
    </div>
  );
}

// Hook for using toast
export function useToast() {
  return {
    toast,
    toasts: useToastStore((state) => state.toasts),
    dismiss: toast.dismiss,
    dismissAll: toast.dismissAll
  };
}

export default ToastContainer;
