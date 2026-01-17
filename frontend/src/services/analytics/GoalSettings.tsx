/**
 * Goal Settings (T180)
 * 
 * Component for configuring writing goals.
 */

import React, { useState } from 'react';
import type { WritingGoals } from './types';
import { DEFAULT_GOALS } from './types';

interface GoalSettingsProps {
  goals: WritingGoals;
  onSave: (goals: WritingGoals) => void;
  onClose?: () => void;
}

export const GoalSettings: React.FC<GoalSettingsProps> = ({
  goals: initialGoals,
  onSave,
  onClose,
}) => {
  const [goals, setGoals] = useState<WritingGoals>(initialGoals);
  
  const handleChange = (key: keyof WritingGoals, value: number | string[]) => {
    setGoals(prev => ({ ...prev, [key]: value }));
  };
  
  const toggleGoalType = (type: WritingGoals['enabledGoals'][number]) => {
    setGoals(prev => ({
      ...prev,
      enabledGoals: prev.enabledGoals.includes(type)
        ? prev.enabledGoals.filter(t => t !== type)
        : [...prev.enabledGoals, type],
    }));
  };
  
  const handleSave = () => {
    onSave(goals);
    onClose?.();
  };
  
  const handleReset = () => {
    setGoals(DEFAULT_GOALS);
  };
  
  return (
    <div className="goal-settings bg-white dark:bg-gray-800 rounded-xl shadow-xl p-6 max-w-md w-full">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
          🎯 Writing Goals
        </h2>
        {onClose && (
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            ✕
          </button>
        )}
      </div>
      
      <div className="space-y-6">
        {/* Enable/Disable Goals */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Active Goals
          </label>
          <div className="flex flex-wrap gap-2">
            {(['daily', 'weekly', 'monthly', 'time'] as const).map(type => (
              <button
                key={type}
                onClick={() => toggleGoalType(type)}
                className={`px-3 py-1.5 text-sm rounded-full border transition-colors ${
                  goals.enabledGoals.includes(type)
                    ? 'bg-blue-500 text-white border-blue-500'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600'
                }`}
              >
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </button>
            ))}
          </div>
        </div>
        
        {/* Daily Word Goal */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Daily Word Goal
          </label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={100}
              max={5000}
              step={100}
              value={goals.dailyWordGoal}
              onChange={e => handleChange('dailyWordGoal', parseInt(e.target.value))}
              className="flex-1"
            />
            <span className="w-20 text-right font-mono text-gray-900 dark:text-gray-100">
              {goals.dailyWordGoal.toLocaleString()}
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Words to write each day
          </p>
        </div>
        
        {/* Weekly Word Goal */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Weekly Word Goal
          </label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={500}
              max={25000}
              step={500}
              value={goals.weeklyWordGoal}
              onChange={e => handleChange('weeklyWordGoal', parseInt(e.target.value))}
              className="flex-1"
            />
            <span className="w-20 text-right font-mono text-gray-900 dark:text-gray-100">
              {goals.weeklyWordGoal.toLocaleString()}
            </span>
          </div>
        </div>
        
        {/* Monthly Word Goal */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Monthly Word Goal
          </label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={1000}
              max={100000}
              step={1000}
              value={goals.monthlyWordGoal}
              onChange={e => handleChange('monthlyWordGoal', parseInt(e.target.value))}
              className="flex-1"
            />
            <span className="w-20 text-right font-mono text-gray-900 dark:text-gray-100">
              {goals.monthlyWordGoal.toLocaleString()}
            </span>
          </div>
        </div>
        
        {/* Daily Time Goal */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Daily Writing Time (minutes)
          </label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={5}
              max={240}
              step={5}
              value={goals.dailyTimeGoal}
              onChange={e => handleChange('dailyTimeGoal', parseInt(e.target.value))}
              className="flex-1"
            />
            <span className="w-20 text-right font-mono text-gray-900 dark:text-gray-100">
              {goals.dailyTimeGoal} min
            </span>
          </div>
        </div>
        
        {/* Streak Minimum */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Streak Minimum Words
          </label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={10}
              max={500}
              step={10}
              value={goals.streakMinimumWords}
              onChange={e => handleChange('streakMinimumWords', parseInt(e.target.value))}
              className="flex-1"
            />
            <span className="w-20 text-right font-mono text-gray-900 dark:text-gray-100">
              {goals.streakMinimumWords}
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Minimum words to maintain your streak
          </p>
        </div>
      </div>
      
      {/* Actions */}
      <div className="flex gap-3 mt-8">
        <button
          onClick={handleReset}
          className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
        >
          Reset to Default
        </button>
        <div className="flex-1" />
        {onClose && (
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            Cancel
          </button>
        )}
        <button
          onClick={handleSave}
          className="px-4 py-2 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600"
        >
          Save Goals
        </button>
      </div>
      
      {/* Quick Presets */}
      <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Quick Presets
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setGoals({
              ...DEFAULT_GOALS,
              dailyWordGoal: 250,
              weeklyWordGoal: 1750,
              dailyTimeGoal: 15,
            })}
            className="px-3 py-1.5 text-xs bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
          >
            📝 Casual Writer
          </button>
          <button
            onClick={() => setGoals({
              ...DEFAULT_GOALS,
              dailyWordGoal: 1000,
              weeklyWordGoal: 7000,
              dailyTimeGoal: 60,
            })}
            className="px-3 py-1.5 text-xs bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
          >
            ✍️ Serious Writer
          </button>
          <button
            onClick={() => setGoals({
              ...DEFAULT_GOALS,
              dailyWordGoal: 1667,
              weeklyWordGoal: 11669,
              monthlyWordGoal: 50000,
              dailyTimeGoal: 90,
            })}
            className="px-3 py-1.5 text-xs bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
          >
            🏆 NaNoWriMo
          </button>
          <button
            onClick={() => setGoals({
              ...DEFAULT_GOALS,
              dailyWordGoal: 2000,
              weeklyWordGoal: 14000,
              dailyTimeGoal: 120,
            })}
            className="px-3 py-1.5 text-xs bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
          >
            📚 Professional
          </button>
        </div>
      </div>
    </div>
  );
};

export default GoalSettings;
