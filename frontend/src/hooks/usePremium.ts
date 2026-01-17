/**
 * usePremium Hook - T202
 * 
 * React hook for premium coaching features with React Query integration.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useCallback } from 'react';

// Types
export interface StyleAnalysis {
  voiceStrength: number;
  sentenceVariety: number;
  wordChoiceRichness: number;
  pacingScore: number;
  dialogueEffectiveness: number;
  descriptiveVividness: number;
  emotionalResonance: number;
  uniquenessIndex: number;
  overallScore: number;
  strengths: string[];
  areasToImprove: string[];
  detailedFeedback: string;
  comparableAuthors: string[];
}

export interface MarketIntelData {
  genreTrends: {
    hotThemes: string[];
    readerPreferences: string;
    formatTrends: string;
    marketOutlook: string;
  };
  audienceInsights: {
    primaryDemographics: string;
    readingHabits: string;
    discoveryChannels: string[];
    priceSensitivity: string;
  };
  competitivePositioning: {
    marketSaturation: 'low' | 'moderate' | 'high';
    differentiationOpportunities: string[];
    successFactors: string[];
  };
  opportunities: {
    opportunity: string;
    description: string;
    action: string;
  }[];
}

export interface RoadmapMilestone {
  id: string;
  title: string;
  description: string;
  status: 'completed' | 'current' | 'upcoming' | 'locked';
  dueDate?: string;
  tasks: {
    id: string;
    title: string;
    completed: boolean;
  }[];
}

export interface CoachingSession {
  id: string;
  userId: string;
  sessionType: 'style_analysis' | 'market_intel' | 'roadmap' | 'feedback';
  createdAt: string;
  data: Record<string, unknown>;
}

export interface PremiumSubscription {
  isActive: boolean;
  plan: 'free' | 'basic' | 'premium' | 'professional';
  expiresAt?: string;
  features: string[];
}

// API functions (would connect to GraphQL in production)
const fetchStyleAnalysis = async (writingSample: string): Promise<StyleAnalysis> => {
  // Simulated API call
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  return {
    voiceStrength: 78,
    sentenceVariety: 82,
    wordChoiceRichness: 71,
    pacingScore: 75,
    dialogueEffectiveness: 85,
    descriptiveVividness: 73,
    emotionalResonance: 80,
    uniquenessIndex: 76,
    overallScore: 77,
    strengths: [
      'Natural dialogue flow',
      'Strong emotional beats',
      'Good sentence variety'
    ],
    areasToImprove: [
      'Expand vocabulary range',
      'Strengthen scene transitions',
      'Add more sensory details'
    ],
    detailedFeedback: 'Your writing shows a strong command of dialogue and emotional resonance...',
    comparableAuthors: ['Sarah J. Maas', 'V.E. Schwab', 'Leigh Bardugo']
  };
};

const fetchMarketIntel = async (genre: string): Promise<MarketIntelData> => {
  await new Promise(resolve => setTimeout(resolve, 1500));
  
  return {
    genreTrends: {
      hotThemes: ['Found family', 'Slow burn romance', 'Diverse protagonists'],
      readerPreferences: 'Character-driven narratives with emotional depth',
      formatTrends: 'Series dominate, especially trilogies',
      marketOutlook: 'Growing rapidly with strong indie presence'
    },
    audienceInsights: {
      primaryDemographics: 'Adults 25-54, 70% female',
      readingHabits: '2-3 books per month average',
      discoveryChannels: ['BookTok', 'Goodreads', 'Newsletter recommendations'],
      priceSensitivity: 'Ebook $4.99-9.99 sweet spot'
    },
    competitivePositioning: {
      marketSaturation: 'moderate',
      differentiationOpportunities: ['Unique cultural perspective', 'Fresh take on tropes'],
      successFactors: ['Consistent release schedule', 'Strong reader engagement']
    },
    opportunities: [
      {
        opportunity: 'Trending Themes',
        description: 'Growing demand for romantasy crossovers',
        action: 'Research trending tropes and consider incorporating them'
      }
    ]
  };
};

const fetchRoadmap = async (): Promise<RoadmapMilestone[]> => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  return [
    {
      id: 'craft-basics',
      title: 'Master Craft Basics',
      description: 'Complete foundational writing courses',
      status: 'completed',
      tasks: [
        { id: 't1', title: 'Complete grammar refresher', completed: true },
        { id: 't2', title: 'Finish POV workshop', completed: true }
      ]
    },
    {
      id: 'voice-development',
      title: 'Develop Unique Voice',
      description: 'Identify and strengthen your style',
      status: 'current',
      dueDate: '2 weeks',
      tasks: [
        { id: 't3', title: 'Complete style analysis', completed: true },
        { id: 't4', title: 'Identify signature techniques', completed: false }
      ]
    }
  ];
};

const fetchCoachingSessions = async (): Promise<CoachingSession[]> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  
  return [
    {
      id: '1',
      userId: 'user-1',
      sessionType: 'style_analysis',
      createdAt: new Date().toISOString(),
      data: {}
    }
  ];
};

const fetchSubscription = async (): Promise<PremiumSubscription> => {
  await new Promise(resolve => setTimeout(resolve, 300));
  
  return {
    isActive: true,
    plan: 'premium',
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    features: [
      'Style analysis',
      'Market intelligence',
      'Growth roadmap',
      'AI writing coach',
      'Priority support'
    ]
  };
};

// Hook
export function usePremium() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'style' | 'market' | 'roadmap' | 'coach'>('style');

  // Subscription status
  const {
    data: subscription,
    isLoading: isLoadingSubscription,
    error: subscriptionError
  } = useQuery({
    queryKey: ['premium', 'subscription'],
    queryFn: fetchSubscription,
    staleTime: 5 * 60 * 1000 // 5 minutes
  });

  // Coaching sessions history
  const {
    data: sessions,
    isLoading: isLoadingSessions
  } = useQuery({
    queryKey: ['premium', 'sessions'],
    queryFn: fetchCoachingSessions,
    enabled: !!subscription?.isActive
  });

  // Roadmap data
  const {
    data: roadmap,
    isLoading: isLoadingRoadmap,
    refetch: refetchRoadmap
  } = useQuery({
    queryKey: ['premium', 'roadmap'],
    queryFn: fetchRoadmap,
    enabled: !!subscription?.isActive
  });

  // Style analysis mutation
  const styleAnalysisMutation = useMutation({
    mutationFn: fetchStyleAnalysis,
    onSuccess: (data) => {
      queryClient.setQueryData(['premium', 'styleAnalysis'], data);
    }
  });

  // Market intel query with dynamic genre
  const useMarketIntel = (genre: string) => {
    return useQuery({
      queryKey: ['premium', 'marketIntel', genre],
      queryFn: () => fetchMarketIntel(genre),
      enabled: !!subscription?.isActive && !!genre,
      staleTime: 30 * 60 * 1000 // 30 minutes
    });
  };

  // Task completion mutation
  const completeTaskMutation = useMutation({
    mutationFn: async ({ milestoneId, taskId }: { milestoneId: string; taskId: string }) => {
      await new Promise(resolve => setTimeout(resolve, 500));
      return { milestoneId, taskId };
    },
    onSuccess: ({ milestoneId, taskId }) => {
      queryClient.setQueryData(['premium', 'roadmap'], (old: RoadmapMilestone[] | undefined) => {
        if (!old) return old;
        return old.map(milestone => {
          if (milestone.id === milestoneId) {
            return {
              ...milestone,
              tasks: milestone.tasks.map(task => 
                task.id === taskId ? { ...task, completed: true } : task
              )
            };
          }
          return milestone;
        });
      });
    }
  });

  // Computed values
  const isPremium = subscription?.isActive && subscription?.plan !== 'free';
  const canAccessFeature = useCallback((feature: string): boolean => {
    return subscription?.features?.includes(feature) ?? false;
  }, [subscription]);

  const getProgress = useCallback((): { completed: number; total: number; percent: number } => {
    if (!roadmap) return { completed: 0, total: 0, percent: 0 };
    
    const allTasks = roadmap.flatMap(m => m.tasks);
    const completed = allTasks.filter(t => t.completed).length;
    const total = allTasks.length;
    
    return {
      completed,
      total,
      percent: total > 0 ? Math.round((completed / total) * 100) : 0
    };
  }, [roadmap]);

  return {
    // State
    activeTab,
    setActiveTab,

    // Subscription
    subscription,
    isPremium,
    isLoadingSubscription,
    subscriptionError,
    canAccessFeature,

    // Sessions
    sessions,
    isLoadingSessions,

    // Style Analysis
    analyzeStyle: styleAnalysisMutation.mutate,
    styleAnalysis: queryClient.getQueryData<StyleAnalysis>(['premium', 'styleAnalysis']),
    isAnalyzingStyle: styleAnalysisMutation.isPending,
    styleAnalysisError: styleAnalysisMutation.error,

    // Market Intel
    useMarketIntel,

    // Roadmap
    roadmap,
    isLoadingRoadmap,
    refetchRoadmap,
    getProgress,
    completeTask: completeTaskMutation.mutate,
    isCompletingTask: completeTaskMutation.isPending
  };
}

export default usePremium;
