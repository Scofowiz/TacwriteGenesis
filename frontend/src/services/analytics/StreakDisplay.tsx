/**
 * Streak Display (T182)
 * 
 * Component for displaying writing streak information.
 */

import React from 'react';
import type { StreakInfo } from './types';

interface StreakDisplayProps {
  streak: StreakInfo;
  variant?: 'badge' | 'card' | 'full';
  showAnimation?: boolean;
}

export const StreakDisplay: React.FC<StreakDisplayProps> = ({
  streak,
  variant = 'card',
  showAnimation = true,
}) => {
  if (variant === 'badge') {
    return (
      <div className={`streak-badge inline-flex items-center gap-1 px-2 py-1 rounded-full text-sm font-medium ${
        streak.currentStreak > 0
          ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300'
          : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
      }`}>
        <span className={showAnimation && streak.currentStreak > 0 ? 'animate-bounce' : ''}>
          🔥
        </span>
        <span>{streak.currentStreak}</span>
      </div>
    );
  }
  
  if (variant === 'card') {
    return (
      <div className="streak-card bg-gradient-to-br from-orange-400 to-red-500 rounded-xl p-4 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <div className={`text-4xl ${showAnimation && streak.currentStreak > 0 ? 'animate-pulse' : ''}`}>
            🔥
          </div>
          <div>
            <div className="text-2xl font-bold">{streak.currentStreak} day streak</div>
            <div className="text-sm opacity-90">
              {streak.goalMetToday ? '✓ Goal met today!' : streak.atRisk ? '⚠️ Write today!' : 'Keep it going!'}
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  // Full variant
  return (
    <div className="streak-full bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      {/* Header with flame */}
      <div className="bg-gradient-to-r from-orange-400 to-red-500 p-6 text-white relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-4">
            <div className={`text-6xl ${showAnimation ? 'animate-bounce' : ''}`}>
              🔥
            </div>
            <div>
              <div className="text-4xl font-bold">{streak.currentStreak}</div>
              <div className="text-lg">day streak</div>
            </div>
          </div>
        </div>
        
        {/* Decorative flames */}
        {showAnimation && streak.currentStreak > 0 && (
          <>
            <div className="absolute right-4 bottom-0 text-4xl opacity-50 animate-pulse">🔥</div>
            <div className="absolute right-16 bottom-2 text-2xl opacity-30 animate-pulse delay-100">🔥</div>
          </>
        )}
      </div>
      
      {/* Stats */}
      <div className="p-5">
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
            <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {streak.longestStreak}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              Longest Streak
            </div>
          </div>
          
          <div className={`text-center p-3 rounded-lg ${
            streak.goalMetToday
              ? 'bg-green-50 dark:bg-green-900/20'
              : streak.atRisk
              ? 'bg-yellow-50 dark:bg-yellow-900/20'
              : 'bg-gray-50 dark:bg-gray-700/50'
          }`}>
            <div className="text-2xl">
              {streak.goalMetToday ? '✓' : streak.atRisk ? '⚠️' : '○'}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {streak.goalMetToday ? 'Goal Met!' : streak.atRisk ? 'At Risk!' : 'Today'}
            </div>
          </div>
        </div>
        
        {/* Streak History */}
        {streak.streakStartDate && (
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <div className="text-xs text-gray-500 dark:text-gray-400 text-center">
              Streak started {formatDate(streak.streakStartDate)}
            </div>
          </div>
        )}
        
        {/* Motivation */}
        <div className="mt-4">
          <StreakMotivation streak={streak} />
        </div>
      </div>
    </div>
  );
};

const StreakMotivation: React.FC<{ streak: StreakInfo }> = ({ streak }) => {
  const getMessage = () => {
    if (streak.currentStreak === 0) {
      return {
        emoji: '✨',
        text: 'Start your streak today! Every journey begins with a single word.',
      };
    }
    
    if (streak.atRisk) {
      return {
        emoji: '⚠️',
        text: "Don't break your streak! Write something today to keep it going.",
      };
    }
    
    if (streak.currentStreak === 1) {
      return {
        emoji: '🌱',
        text: "Great start! Come back tomorrow to build your streak.",
      };
    }
    
    if (streak.currentStreak < 7) {
      return {
        emoji: '📈',
        text: `${7 - streak.currentStreak} more days to reach your first week!`,
      };
    }
    
    if (streak.currentStreak < 30) {
      return {
        emoji: '🎯',
        text: `${30 - streak.currentStreak} days until a month streak!`,
      };
    }
    
    if (streak.currentStreak === streak.longestStreak) {
      return {
        emoji: '🏆',
        text: "You're at your personal best! Keep pushing!",
      };
    }
    
    return {
      emoji: '🔥',
      text: `Amazing! You're on fire with ${streak.currentStreak} days!`,
    };
  };
  
  const { emoji, text } = getMessage();
  
  return (
    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
      <span className="text-lg">{emoji}</span>
      <span>{text}</span>
    </div>
  );
};

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
  
  if (diff === 0) return 'today';
  if (diff === 1) return 'yesterday';
  if (diff < 7) return `${diff} days ago`;
  
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default StreakDisplay;
