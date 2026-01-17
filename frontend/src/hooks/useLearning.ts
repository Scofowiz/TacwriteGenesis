/**
 * useLearning Hook
 * 
 * React hook for managing learning state and operations.
 */

import { useState, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { LearningPath, LearningLesson, LessonProgress } from '../components/learning/LearningSection';

interface UseLearningReturn {
  paths: LearningPath[];
  currentPath: LearningPath | null;
  currentLesson: LearningLesson | null;
  progress: Record<string, LessonProgress>;
  isLoading: boolean;
  error: string | null;
  selectPath: (slug: string) => void;
  selectLesson: (lessonId: string) => void;
  updateProgress: (lessonId: string, data: Partial<LessonProgress>) => void;
  submitExercise: (lessonId: string, answers: Record<string, unknown>) => Promise<void>;
  startPath: (pathId: string) => Promise<void>;
}

// GraphQL queries would go here in real implementation
const LEARNING_PATHS_QUERY = `
  query LearningPaths($category: String, $difficulty: String) {
    learningPaths(category: $category, difficulty: $difficulty) {
      id
      title
      slug
      description
      category
      difficultyLevel
      estimatedDurationMinutes
      icon
      modules {
        id
        title
        slug
        description
        sortOrder
        lessons {
          id
          title
          slug
          content
          contentSource
          estimatedDurationMinutes
          hasExercise
          sortOrder
        }
      }
    }
  }
`;

const MY_PROGRESS_QUERY = `
  query MyProgress {
    myProgress {
      pathId
      status
      progressPercentage
      lessonsCompleted
    }
    lessonProgress {
      lessonId
      status
      progressPercentage
      timeSpentMinutes
      exerciseBestScore
      notes
      isBookmarked
    }
  }
`;

export function useLearning(initialPathSlug?: string): UseLearningReturn {
  const queryClient = useQueryClient();
  const [currentPath, setCurrentPath] = useState<LearningPath | null>(null);
  const [currentLesson, setCurrentLesson] = useState<LearningLesson | null>(null);

  // Fetch learning paths
  const { data: pathsData, isLoading: pathsLoading, error: pathsError } = useQuery({
    queryKey: ['learningPaths'],
    queryFn: async () => {
      // In real implementation, this would call the GraphQL API
      // For now, return mock data
      return getMockPaths();
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Fetch user progress
  const { data: progressData, isLoading: progressLoading } = useQuery({
    queryKey: ['learningProgress'],
    queryFn: async () => {
      // In real implementation, this would call the GraphQL API
      return getMockProgress();
    },
    staleTime: 30 * 1000, // 30 seconds
  });

  // Update progress mutation
  const updateProgressMutation = useMutation({
    mutationFn: async ({ lessonId, data }: { lessonId: string; data: Partial<LessonProgress> }) => {
      // In real implementation, this would call the GraphQL API
      console.log('Updating progress:', lessonId, data);
      return { lessonId, ...data };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['learningProgress'] });
    },
  });

  // Submit exercise mutation
  const submitExerciseMutation = useMutation({
    mutationFn: async ({ lessonId, answers }: { lessonId: string; answers: Record<string, unknown> }) => {
      // In real implementation, this would call the GraphQL API
      console.log('Submitting exercise:', lessonId, answers);
      return { lessonId, score: 85 }; // Mock score
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['learningProgress'] });
    },
  });

  // Start path mutation
  const startPathMutation = useMutation({
    mutationFn: async (pathId: string) => {
      // In real implementation, this would call the GraphQL API
      console.log('Starting path:', pathId);
      return { pathId, status: 'in_progress' };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['learningProgress'] });
    },
  });

  // Set initial path
  useEffect(() => {
    if (pathsData && initialPathSlug && !currentPath) {
      const path = pathsData.find(p => p.slug === initialPathSlug);
      if (path) setCurrentPath(path);
    }
  }, [pathsData, initialPathSlug, currentPath]);

  const selectPath = useCallback((slug: string) => {
    if (pathsData) {
      const path = pathsData.find(p => p.slug === slug);
      if (path) setCurrentPath(path);
    }
  }, [pathsData]);

  const selectLesson = useCallback((lessonId: string) => {
    if (currentPath) {
      for (const module of currentPath.modules) {
        const lesson = module.lessons.find(l => l.id === lessonId);
        if (lesson) {
          setCurrentLesson(lesson);
          return;
        }
      }
    }
    // Also search all paths if not in current path
    if (pathsData) {
      for (const path of pathsData) {
        for (const module of path.modules) {
          const lesson = module.lessons.find(l => l.id === lessonId);
          if (lesson) {
            setCurrentPath(path);
            setCurrentLesson(lesson);
            return;
          }
        }
      }
    }
  }, [currentPath, pathsData]);

  const updateProgress = useCallback((lessonId: string, data: Partial<LessonProgress>) => {
    updateProgressMutation.mutate({ lessonId, data });
  }, [updateProgressMutation]);

  const submitExercise = useCallback(async (lessonId: string, answers: Record<string, unknown>) => {
    await submitExerciseMutation.mutateAsync({ lessonId, answers });
  }, [submitExerciseMutation]);

  const startPath = useCallback(async (pathId: string) => {
    await startPathMutation.mutateAsync(pathId);
  }, [startPathMutation]);

  return {
    paths: pathsData || [],
    currentPath,
    currentLesson,
    progress: progressData || {},
    isLoading: pathsLoading || progressLoading,
    error: pathsError ? String(pathsError) : null,
    selectPath,
    selectLesson,
    updateProgress,
    submitExercise,
    startPath,
  };
}

// Mock data functions (would be replaced by actual API calls)

function getMockPaths(): LearningPath[] {
  return [
    {
      id: '1',
      title: 'Writing Fundamentals',
      slug: 'writing-fundamentals',
      description: 'Master the essential building blocks of effective writing.',
      category: 'fundamentals',
      difficultyLevel: 'beginner',
      estimatedDurationMinutes: 180,
      icon: '📝',
      modules: [
        {
          id: 'm1',
          title: 'Sentence Structure',
          slug: 'sentence-structure',
          description: 'Learn to construct clear, effective sentences.',
          sortOrder: 0,
          lessons: [
            {
              id: 'l1',
              title: 'Parts of a Sentence',
              slug: 'parts-of-sentence',
              content: '# Parts of a Sentence\n\nEvery sentence has two essential parts...',
              contentSource: 'purdue-owl',
              estimatedDurationMinutes: 15,
              hasExercise: true,
              sortOrder: 0,
            },
            {
              id: 'l2',
              title: 'Sentence Types',
              slug: 'sentence-types',
              content: '# Sentence Types\n\nThere are four main types of sentences...',
              contentSource: 'purdue-owl',
              estimatedDurationMinutes: 10,
              hasExercise: true,
              sortOrder: 1,
            },
          ],
        },
      ],
    },
    {
      id: '2',
      title: 'Grammar & Mechanics',
      slug: 'grammar-mechanics',
      description: 'Master the rules of English grammar and mechanics.',
      category: 'grammar',
      difficultyLevel: 'beginner',
      estimatedDurationMinutes: 240,
      icon: '📚',
      modules: [],
    },
    {
      id: '3',
      title: 'Style & Voice',
      slug: 'style-voice',
      description: 'Develop your unique writing voice and refine your style.',
      category: 'style',
      difficultyLevel: 'intermediate',
      estimatedDurationMinutes: 200,
      icon: '✨',
      modules: [],
    },
  ];
}

function getMockProgress(): Record<string, LessonProgress> {
  return {
    'l1': {
      lessonId: 'l1',
      status: 'completed',
      progressPercentage: 100,
      timeSpentMinutes: 18,
      exerciseBestScore: 90,
      notes: null,
      isBookmarked: false,
    },
    'l2': {
      lessonId: 'l2',
      status: 'in_progress',
      progressPercentage: 45,
      timeSpentMinutes: 5,
      exerciseBestScore: null,
      notes: 'Remember to review declarative vs interrogative',
      isBookmarked: true,
    },
  };
}

export default useLearning;
