/**
 * React Query Caching Strategies - T224
 * 
 * Optimized query configurations for different data types.
 */

import { QueryClient, QueryClientProvider, UseQueryOptions, UseMutationOptions } from '@tanstack/react-query';
import { ReactNode } from 'react';

// Time constants
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

/**
 * Query key factory for type-safe query keys
 */
export const queryKeys = {
  // User queries
  user: {
    all: ['user'] as const,
    current: () => [...queryKeys.user.all, 'current'] as const,
    profile: (id: string) => [...queryKeys.user.all, 'profile', id] as const,
    preferences: () => [...queryKeys.user.all, 'preferences'] as const,
  },
  
  // Document queries
  documents: {
    all: ['documents'] as const,
    lists: () => [...queryKeys.documents.all, 'list'] as const,
    list: (filters: Record<string, unknown>) => [...queryKeys.documents.lists(), filters] as const,
    details: () => [...queryKeys.documents.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.documents.details(), id] as const,
    versions: (id: string) => [...queryKeys.documents.all, 'versions', id] as const,
    content: (id: string) => [...queryKeys.documents.all, 'content', id] as const,
  },
  
  // Project queries
  projects: {
    all: ['projects'] as const,
    list: () => [...queryKeys.projects.all, 'list'] as const,
    detail: (id: string) => [...queryKeys.projects.all, 'detail', id] as const,
    documents: (id: string) => [...queryKeys.projects.all, 'documents', id] as const,
  },
  
  // AI queries
  ai: {
    all: ['ai'] as const,
    suggestions: (documentId: string) => [...queryKeys.ai.all, 'suggestions', documentId] as const,
    sessions: () => [...queryKeys.ai.all, 'sessions'] as const,
    session: (id: string) => [...queryKeys.ai.all, 'session', id] as const,
    providers: () => [...queryKeys.ai.all, 'providers'] as const,
    usage: () => [...queryKeys.ai.all, 'usage'] as const,
  },
  
  // Analytics queries
  analytics: {
    all: ['analytics'] as const,
    overview: (period: string) => [...queryKeys.analytics.all, 'overview', period] as const,
    writing: (documentId?: string) => [...queryKeys.analytics.all, 'writing', documentId] as const,
    goals: () => [...queryKeys.analytics.all, 'goals'] as const,
    trends: (period: string) => [...queryKeys.analytics.all, 'trends', period] as const,
  },
  
  // Search queries
  search: {
    all: ['search'] as const,
    results: (query: string) => [...queryKeys.search.all, 'results', query] as const,
    suggestions: (query: string) => [...queryKeys.search.all, 'suggestions', query] as const,
  },
};

/**
 * Default query options by category
 */
export const queryDefaults = {
  // User data - rarely changes, cache aggressively
  user: {
    staleTime: 5 * MINUTE,
    gcTime: 30 * MINUTE, // Previously cacheTime
    refetchOnWindowFocus: false,
    retry: 2,
  } satisfies Partial<UseQueryOptions>,
  
  // Document list - may change, moderate caching
  documentList: {
    staleTime: 30 * SECOND,
    gcTime: 5 * MINUTE,
    refetchOnWindowFocus: true,
    retry: 1,
  } satisfies Partial<UseQueryOptions>,
  
  // Document content - critical data, shorter stale time
  documentContent: {
    staleTime: 0, // Always check for fresh data
    gcTime: 10 * MINUTE,
    refetchOnWindowFocus: true,
    retry: 3,
    retryDelay: (attemptIndex: number) => Math.min(1000 * 2 ** attemptIndex, 10000),
  } satisfies Partial<UseQueryOptions>,
  
  // AI suggestions - short-lived, don't cache
  aiSuggestions: {
    staleTime: 0,
    gcTime: MINUTE,
    refetchOnWindowFocus: false,
    retry: 1,
  } satisfies Partial<UseQueryOptions>,
  
  // Analytics - updates periodically, moderate caching
  analytics: {
    staleTime: 2 * MINUTE,
    gcTime: 10 * MINUTE,
    refetchOnWindowFocus: true,
    retry: 2,
  } satisfies Partial<UseQueryOptions>,
  
  // Search - instant, no caching
  search: {
    staleTime: 0,
    gcTime: 30 * SECOND,
    refetchOnWindowFocus: false,
    retry: 0,
  } satisfies Partial<UseQueryOptions>,
  
  // Static data - long cache
  static: {
    staleTime: HOUR,
    gcTime: 24 * HOUR,
    refetchOnWindowFocus: false,
    retry: 2,
  } satisfies Partial<UseQueryOptions>,
};

/**
 * Create configured query client
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Default options for all queries
        staleTime: MINUTE,
        gcTime: 5 * MINUTE,
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
        retry: 2,
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
        
        // Network mode - always try
        networkMode: 'offlineFirst',
      },
      mutations: {
        // Default options for all mutations
        retry: 1,
        retryDelay: 1000,
        networkMode: 'offlineFirst',
      },
    },
  });
}

// Global query client instance
let queryClient: QueryClient | null = null;

export function getQueryClient(): QueryClient {
  if (!queryClient) {
    queryClient = createQueryClient();
  }
  return queryClient;
}

/**
 * Query client provider with defaults
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  const client = getQueryClient();
  
  return (
    <QueryClientProvider client={client}>
      {children}
    </QueryClientProvider>
  );
}

/**
 * Optimistic update helpers
 */
export function createOptimisticUpdate<TData, TVariables>(
  queryClient: QueryClient,
  queryKey: readonly unknown[],
  updater: (oldData: TData | undefined, variables: TVariables) => TData
) {
  return {
    onMutate: async (variables: TVariables) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey });
      
      // Snapshot previous value
      const previousData = queryClient.getQueryData<TData>(queryKey);
      
      // Optimistically update
      queryClient.setQueryData<TData>(queryKey, (old) => updater(old, variables));
      
      return { previousData };
    },
    
    onError: (
      _error: unknown,
      _variables: TVariables,
      context: { previousData?: TData } | undefined
    ) => {
      // Rollback on error
      if (context?.previousData !== undefined) {
        queryClient.setQueryData(queryKey, context.previousData);
      }
    },
    
    onSettled: () => {
      // Refetch after mutation
      queryClient.invalidateQueries({ queryKey });
    },
  };
}

/**
 * Prefetch utilities
 */
export async function prefetchDocument(queryClient: QueryClient, documentId: string) {
  await queryClient.prefetchQuery({
    queryKey: queryKeys.documents.detail(documentId),
    staleTime: queryDefaults.documentContent.staleTime,
  });
}

export async function prefetchDocumentList(queryClient: QueryClient) {
  await queryClient.prefetchQuery({
    queryKey: queryKeys.documents.lists(),
    staleTime: queryDefaults.documentList.staleTime,
  });
}

/**
 * Cache invalidation helpers
 */
export const invalidators = {
  allDocuments: (client: QueryClient) => {
    client.invalidateQueries({ queryKey: queryKeys.documents.all });
  },
  
  document: (client: QueryClient, id: string) => {
    client.invalidateQueries({ queryKey: queryKeys.documents.detail(id) });
    client.invalidateQueries({ queryKey: queryKeys.documents.content(id) });
    client.invalidateQueries({ queryKey: queryKeys.documents.versions(id) });
  },
  
  userPreferences: (client: QueryClient) => {
    client.invalidateQueries({ queryKey: queryKeys.user.preferences() });
  },
  
  analytics: (client: QueryClient) => {
    client.invalidateQueries({ queryKey: queryKeys.analytics.all });
  },
  
  aiSuggestions: (client: QueryClient, documentId: string) => {
    client.invalidateQueries({ queryKey: queryKeys.ai.suggestions(documentId) });
  },
};

/**
 * Hydration utilities for SSR
 */
export function dehydrateQueries(client: QueryClient) {
  const { dehydrate } = require('@tanstack/react-query');
  return dehydrate(client);
}

export function hydrateQueries(client: QueryClient, state: unknown) {
  const { hydrate } = require('@tanstack/react-query');
  hydrate(client, state);
}

export default QueryProvider;
