/**
 * React Query provider configuration.
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import type { ReactNode } from 'react';

// Create a client with optimal settings for TacWrite
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Keep data fresh for 5 minutes
      staleTime: 5 * 60 * 1000,
      // Cache data for 30 minutes
      gcTime: 30 * 60 * 1000,
      // Retry failed requests up to 3 times
      retry: 3,
      // Exponential backoff
      retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
      // Refetch on window focus in production
      refetchOnWindowFocus: import.meta.env.PROD,
      // Keep previous data during loading
      placeholderData: previousData => previousData,
    },
    mutations: {
      // Retry mutations once
      retry: 1,
      // Show errors immediately
      onError: error => {
        console.error('Mutation error:', error);
      },
    },
  },
});

interface QueryProviderProps {
  children: ReactNode;
}

export function QueryProvider({ children }: QueryProviderProps) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {import.meta.env.DEV && (
        <ReactQueryDevtools 
          initialIsOpen={false} 
          position="bottom"
          buttonPosition="bottom-right"
        />
      )}
    </QueryClientProvider>
  );
}

// Query key factories for consistent cache management
export const queryKeys = {
  // User queries
  user: {
    all: ['user'] as const,
    current: () => [...queryKeys.user.all, 'current'] as const,
    byId: (id: string) => [...queryKeys.user.all, id] as const,
    preferences: () => [...queryKeys.user.all, 'preferences'] as const,
  },
  
  // Document queries
  documents: {
    all: ['documents'] as const,
    lists: () => [...queryKeys.documents.all, 'list'] as const,
    list: (params: Record<string, unknown>) =>
      [...queryKeys.documents.lists(), params] as const,
    details: () => [...queryKeys.documents.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.documents.details(), id] as const,
    content: (id: string) => [...queryKeys.documents.detail(id), 'content'] as const,
    versions: (id: string) => [...queryKeys.documents.detail(id), 'versions'] as const,
    stats: (id: string) => [...queryKeys.documents.detail(id), 'stats'] as const,
  },
  
  // AI queries
  ai: {
    all: ['ai'] as const,
    providers: () => [...queryKeys.ai.all, 'providers'] as const,
    sessions: () => [...queryKeys.ai.all, 'sessions'] as const,
    session: (id: string) => [...queryKeys.ai.sessions(), id] as const,
    messages: (sessionId: string) =>
      [...queryKeys.ai.session(sessionId), 'messages'] as const,
  },
  
  // Sync queries
  sync: {
    all: ['sync'] as const,
    status: () => [...queryKeys.sync.all, 'status'] as const,
    pending: () => [...queryKeys.sync.all, 'pending'] as const,
  },
} as const;

// Mutation key factories
export const mutationKeys = {
  documents: {
    create: ['documents', 'create'] as const,
    update: ['documents', 'update'] as const,
    delete: ['documents', 'delete'] as const,
    restore: ['documents', 'restore'] as const,
  },
  ai: {
    generate: ['ai', 'generate'] as const,
    applySuggestion: ['ai', 'apply-suggestion'] as const,
  },
  sync: {
    push: ['sync', 'push'] as const,
    pull: ['sync', 'pull'] as const,
  },
} as const;
