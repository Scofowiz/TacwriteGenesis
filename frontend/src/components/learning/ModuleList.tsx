/**
 * Module List Component - T189
 * 
 * Displays learning paths and their modules in a collapsible tree structure.
 */

import React, { useState } from 'react';
import type { LearningPath, LearningLesson, LessonProgress } from './LearningSection';

interface ModuleListProps {
  paths: LearningPath[];
  selectedPath: LearningPath | null;
  selectedLesson: LearningLesson | null;
  progress: Record<string, LessonProgress>;
  onPathSelect: (path: LearningPath) => void;
  onLessonSelect: (lesson: LearningLesson) => void;
}

export const ModuleList: React.FC<ModuleListProps> = ({
  paths,
  selectedPath,
  selectedLesson,
  progress,
  onPathSelect,
  onLessonSelect
}) => {
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(
    new Set(selectedPath ? [selectedPath.id] : [])
  );
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());

  const togglePath = (pathId: string) => {
    const newExpanded = new Set(expandedPaths);
    if (newExpanded.has(pathId)) {
      newExpanded.delete(pathId);
    } else {
      newExpanded.add(pathId);
    }
    setExpandedPaths(newExpanded);
  };

  const toggleModule = (moduleId: string) => {
    const newExpanded = new Set(expandedModules);
    if (newExpanded.has(moduleId)) {
      newExpanded.delete(moduleId);
    } else {
      newExpanded.add(moduleId);
    }
    setExpandedModules(newExpanded);
  };

  const getLessonStatus = (lessonId: string): 'not_started' | 'in_progress' | 'completed' => {
    return progress[lessonId]?.status || 'not_started';
  };

  const getModuleProgress = (lessons: LearningLesson[]): number => {
    if (lessons.length === 0) return 0;
    const completed = lessons.filter(l => getLessonStatus(l.id) === 'completed').length;
    return Math.round((completed / lessons.length) * 100);
  };

  const getPathProgress = (path: LearningPath): number => {
    const allLessons = path.modules.flatMap(m => m.lessons);
    if (allLessons.length === 0) return 0;
    const completed = allLessons.filter(l => getLessonStatus(l.id) === 'completed').length;
    return Math.round((completed / allLessons.length) * 100);
  };

  const StatusIcon: React.FC<{ status: string }> = ({ status }) => {
    switch (status) {
      case 'completed':
        return <span className="text-green-500">✓</span>;
      case 'in_progress':
        return <span className="text-blue-500">◐</span>;
      default:
        return <span className="text-gray-300 dark:text-gray-600">○</span>;
    }
  };

  return (
    <div className="py-2">
      {paths.map((path) => {
        const isExpanded = expandedPaths.has(path.id);
        const pathProgress = getPathProgress(path);

        return (
          <div key={path.id} className="mb-1">
            {/* Path Header */}
            <button
              onClick={() => {
                togglePath(path.id);
                onPathSelect(path);
              }}
              className={`
                w-full px-4 py-3 flex items-center gap-3 text-left
                hover:bg-gray-100 dark:hover:bg-gray-700/50 transition-colors
                ${selectedPath?.id === path.id ? 'bg-blue-50 dark:bg-blue-900/20' : ''}
              `}
            >
              <span className="text-lg">{path.icon || '📝'}</span>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-900 dark:text-white truncate">
                    {path.title}
                  </span>
                  <span className={`
                    transform transition-transform duration-200
                    ${isExpanded ? 'rotate-180' : ''}
                  `}>
                    ▼
                  </span>
                </div>
                
                {/* Progress bar */}
                <div className="mt-1 flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500 rounded-full transition-all duration-300"
                      style={{ width: `${pathProgress}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-500 dark:text-gray-400 w-8 text-right">
                    {pathProgress}%
                  </span>
                </div>
              </div>
            </button>

            {/* Modules List */}
            {isExpanded && (
              <div className="ml-4 border-l border-gray-200 dark:border-gray-700">
                {path.modules.map((module) => {
                  const isModuleExpanded = expandedModules.has(module.id);
                  const moduleProgress = getModuleProgress(module.lessons);

                  return (
                    <div key={module.id}>
                      {/* Module Header */}
                      <button
                        onClick={() => toggleModule(module.id)}
                        className="w-full px-4 py-2 flex items-center gap-2 text-left hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors"
                      >
                        <span className={`
                          text-xs transform transition-transform duration-200
                          ${isModuleExpanded ? 'rotate-90' : ''}
                        `}>
                          ▶
                        </span>
                        
                        <div className="flex-1 min-w-0">
                          <span className="text-sm text-gray-700 dark:text-gray-300 truncate block">
                            {module.title}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {moduleProgress}% · {module.lessons.length} lessons
                          </span>
                        </div>
                      </button>

                      {/* Lessons List */}
                      {isModuleExpanded && (
                        <div className="ml-4">
                          {module.lessons.map((lesson) => {
                            const status = getLessonStatus(lesson.id);
                            const isSelected = selectedLesson?.id === lesson.id;

                            return (
                              <button
                                key={lesson.id}
                                onClick={() => onLessonSelect(lesson)}
                                className={`
                                  w-full px-4 py-2 flex items-center gap-2 text-left
                                  hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors
                                  ${isSelected ? 'bg-blue-50 dark:bg-blue-900/30 border-r-2 border-blue-500' : ''}
                                `}
                              >
                                <StatusIcon status={status} />
                                
                                <span className={`
                                  text-sm flex-1 truncate
                                  ${isSelected 
                                    ? 'text-blue-600 dark:text-blue-400 font-medium' 
                                    : 'text-gray-600 dark:text-gray-400'
                                  }
                                `}>
                                  {lesson.title}
                                </span>
                                
                                <span className="text-xs text-gray-400 dark:text-gray-500">
                                  {lesson.estimatedDurationMinutes}m
                                </span>
                                
                                {lesson.hasExercise && (
                                  <span className="text-xs" title="Has exercise">
                                    📝
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default ModuleList;
