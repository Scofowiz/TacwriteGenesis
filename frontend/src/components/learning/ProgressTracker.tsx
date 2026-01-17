/**
 * Progress Tracker Component - T191
 * 
 * Displays overall learning progress across all paths.
 */

import React from 'react';
import type { LearningPath, LessonProgress } from './LearningSection';

interface ProgressTrackerProps {
  paths: LearningPath[];
  progress: Record<string, LessonProgress>;
  className?: string;
}

export const ProgressTracker: React.FC<ProgressTrackerProps> = ({
  paths,
  progress,
  className = ''
}) => {
  // Calculate overall statistics
  const stats = React.useMemo(() => {
    const allLessons = paths.flatMap(p => p.modules.flatMap(m => m.lessons));
    const totalLessons = allLessons.length;
    const completedLessons = allLessons.filter(
      l => progress[l.id]?.status === 'completed'
    ).length;
    const inProgressLessons = allLessons.filter(
      l => progress[l.id]?.status === 'in_progress'
    ).length;
    
    const totalTimeSpent = Object.values(progress).reduce(
      (acc, p) => acc + (p.timeSpentMinutes || 0),
      0
    );
    
    const bookmarkedCount = Object.values(progress).filter(p => p.isBookmarked).length;
    
    const exercisesCompleted = Object.values(progress).filter(
      p => p.exerciseBestScore !== null && p.exerciseBestScore !== undefined
    ).length;
    
    const averageScore = (() => {
      const scores = Object.values(progress)
        .map(p => p.exerciseBestScore)
        .filter((s): s is number => s !== null && s !== undefined);
      return scores.length > 0 
        ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) 
        : 0;
    })();
    
    return {
      totalLessons,
      completedLessons,
      inProgressLessons,
      totalTimeSpent,
      bookmarkedCount,
      exercisesCompleted,
      averageScore,
      completionPercentage: totalLessons > 0 
        ? Math.round((completedLessons / totalLessons) * 100) 
        : 0
    };
  }, [paths, progress]);

  // Calculate current streak
  const currentStreak = React.useMemo(() => {
    // Simplified streak calculation - in real app would use backend data
    const today = new Date();
    let streak = 0;
    
    // Check if there's any activity today
    const hasActivityToday = Object.values(progress).some(p => {
      // This is a placeholder - real implementation would check actual timestamps
      return p.status === 'in_progress' || p.status === 'completed';
    });
    
    if (hasActivityToday) {
      streak = 1; // At least 1 day streak if active today
    }
    
    return streak;
  }, [progress]);

  const formatTime = (minutes: number): string => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  return (
    <div className={`p-4 ${className}`}>
      {/* Overall Progress */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Overall Progress
          </span>
          <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
            {stats.completionPercentage}%
          </span>
        </div>
        
        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all duration-500"
            style={{ width: `${stats.completionPercentage}%` }}
          />
        </div>
        
        <div className="flex justify-between mt-1 text-xs text-gray-500 dark:text-gray-400">
          <span>{stats.completedLessons} completed</span>
          <span>{stats.totalLessons} total</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard
          icon="🔥"
          value={currentStreak}
          label="Day Streak"
          color="orange"
        />
        
        <StatCard
          icon="⏱️"
          value={formatTime(stats.totalTimeSpent)}
          label="Time Spent"
          color="blue"
        />
        
        <StatCard
          icon="📝"
          value={stats.exercisesCompleted}
          label="Exercises"
          color="green"
        />
        
        <StatCard
          icon="⭐"
          value={`${stats.averageScore}%`}
          label="Avg Score"
          color="purple"
        />
      </div>

      {/* Currently In Progress */}
      {stats.inProgressLessons > 0 && (
        <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
          <div className="flex items-center gap-2 text-sm text-blue-700 dark:text-blue-300">
            <span className="animate-pulse">●</span>
            <span>{stats.inProgressLessons} lesson{stats.inProgressLessons > 1 ? 's' : ''} in progress</span>
          </div>
        </div>
      )}

      {/* Bookmarked Count */}
      {stats.bookmarkedCount > 0 && (
        <div className="mt-2 flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
          <span>★</span>
          <span>{stats.bookmarkedCount} bookmarked</span>
        </div>
      )}
    </div>
  );
};

interface StatCardProps {
  icon: string;
  value: string | number;
  label: string;
  color: 'blue' | 'green' | 'orange' | 'purple';
}

const StatCard: React.FC<StatCardProps> = ({ icon, value, label, color }) => {
  const colorClasses = {
    blue: 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300',
    green: 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300',
    orange: 'bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300',
    purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300'
  };

  return (
    <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
      <div className="flex items-center gap-2">
        <span className="text-lg">{icon}</span>
        <span className="text-lg font-bold">{value}</span>
      </div>
      <div className="text-xs opacity-75 mt-0.5">{label}</div>
    </div>
  );
};

export default ProgressTracker;
