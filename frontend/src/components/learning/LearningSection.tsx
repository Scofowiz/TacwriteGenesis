/**
 * Learning Section Layout - T188
 * 
 * Main container for the learning curriculum section.
 */

import React, { useState } from 'react';
import { ModuleList } from './ModuleList';
import { LessonViewer } from './LessonViewer';
import { ProgressTracker } from './ProgressTracker';
import { TutorChat } from './TutorChat';
import { Exercise } from './Exercise';
import { useLearning } from '../../hooks/useLearning';

export interface LearningPath {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  category: string;
  difficultyLevel: string;
  estimatedDurationMinutes: number;
  icon: string | null;
  modules: LearningModule[];
}

export interface LearningModule {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  lessons: LearningLesson[];
}

export interface LearningLesson {
  id: string;
  title: string;
  slug: string;
  content: string;
  contentSource: string | null;
  estimatedDurationMinutes: number;
  hasExercise: boolean;
  sortOrder: number;
}

export interface LessonProgress {
  lessonId: string;
  status: 'not_started' | 'in_progress' | 'completed';
  progressPercentage: number;
  timeSpentMinutes: number;
  exerciseBestScore: number | null;
  notes: string | null;
  isBookmarked: boolean;
}

interface LearningSectionProps {
  initialPathSlug?: string;
}

export const LearningSection: React.FC<LearningSectionProps> = ({
  initialPathSlug = 'writing-fundamentals'
}) => {
  const [activeView, setActiveView] = useState<'paths' | 'lesson' | 'exercise'>('paths');
  const [selectedPath, setSelectedPath] = useState<LearningPath | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<LearningLesson | null>(null);
  const [showTutor, setShowTutor] = useState(false);
  
  const {
    paths,
    currentPath,
    currentLesson,
    progress,
    isLoading,
    error,
    selectPath,
    selectLesson,
    updateProgress,
    submitExercise
  } = useLearning(initialPathSlug);

  const handlePathSelect = (path: LearningPath) => {
    setSelectedPath(path);
    selectPath(path.slug);
  };

  const handleLessonSelect = (lesson: LearningLesson) => {
    setSelectedLesson(lesson);
    selectLesson(lesson.id);
    setActiveView('lesson');
  };

  const handleStartExercise = () => {
    setActiveView('exercise');
  };

  const handleExerciseComplete = (score: number) => {
    if (selectedLesson) {
      submitExercise(selectedLesson.id, { score });
    }
    setActiveView('lesson');
  };

  const handleBackToModules = () => {
    setActiveView('paths');
    setSelectedLesson(null);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center text-red-600">
        <p>Error loading learning content: {error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="mt-4 px-4 py-2 bg-red-100 rounded-lg hover:bg-red-200"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full bg-gray-50 dark:bg-gray-900">
      {/* Left Sidebar - Path/Module Navigation */}
      <div className="w-80 border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-y-auto">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            📚 Learning Center
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Master the craft of writing
          </p>
        </div>

        {/* Progress Summary */}
        <ProgressTracker
          paths={paths}
          progress={progress}
          className="border-b border-gray-200 dark:border-gray-700"
        />

        {/* Module List */}
        <ModuleList
          paths={paths}
          selectedPath={selectedPath}
          selectedLesson={selectedLesson}
          progress={progress}
          onPathSelect={handlePathSelect}
          onLessonSelect={handleLessonSelect}
        />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto">
        {activeView === 'paths' && !selectedLesson && (
          <div className="p-8 max-w-3xl mx-auto">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Welcome to the Learning Center
            </h1>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              Improve your writing with our comprehensive curriculum based on 
              Purdue OWL guidelines and creative writing best practices.
            </p>
            
            <div className="grid gap-4">
              {paths.map((path) => (
                <button
                  key={path.id}
                  onClick={() => handlePathSelect(path)}
                  className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 text-left hover:border-blue-500 transition-colors"
                >
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-2xl">{path.icon || '📝'}</span>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {path.title}
                    </h3>
                  </div>
                  <p className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                    {path.description}
                  </p>
                  <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                    <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">
                      {path.difficultyLevel}
                    </span>
                    <span>
                      ⏱️ {path.estimatedDurationMinutes} min
                    </span>
                    <span>
                      📖 {path.modules.reduce((acc, m) => acc + m.lessons.length, 0)} lessons
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeView === 'lesson' && selectedLesson && (
          <LessonViewer
            lesson={selectedLesson}
            progress={progress[selectedLesson.id]}
            onBack={handleBackToModules}
            onStartExercise={handleStartExercise}
            onUpdateProgress={updateProgress}
            onOpenTutor={() => setShowTutor(true)}
          />
        )}

        {activeView === 'exercise' && selectedLesson && (
          <Exercise
            lessonId={selectedLesson.id}
            onComplete={handleExerciseComplete}
            onBack={() => setActiveView('lesson')}
          />
        )}
      </div>

      {/* AI Tutor Sidebar */}
      {showTutor && (
        <div className="w-96 border-l border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
          <TutorChat
            lessonId={selectedLesson?.id}
            lessonContent={selectedLesson?.content}
            onClose={() => setShowTutor(false)}
          />
        </div>
      )}
    </div>
  );
};

export default LearningSection;
