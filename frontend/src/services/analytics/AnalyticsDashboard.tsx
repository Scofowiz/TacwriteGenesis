/**
 * Analytics Dashboard (T179)
 * 
 * Main analytics dashboard component.
 */

import React from 'react';
import type { AnalyticsSummary, DailyStats, GoalProgress, StreakInfo, WritingPattern } from './types';
import { formatDuration } from './types';

interface AnalyticsDashboardProps {
  summary: AnalyticsSummary | null;
  weeklyStats: DailyStats[];
  patterns: WritingPattern[];
  isLoading: boolean;
  onRefresh: () => void;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  summary,
  weeklyStats,
  patterns,
  isLoading,
  onRefresh,
}) => {
  if (isLoading && !summary) {
    return (
      <div className="analytics-dashboard flex items-center justify-center p-8">
        <span className="text-gray-400 animate-pulse">Loading analytics...</span>
      </div>
    );
  }
  
  if (!summary) {
    return (
      <div className="analytics-dashboard p-8 text-center text-gray-500">
        <p>No analytics data yet. Start writing to see your stats!</p>
      </div>
    );
  }
  
  return (
    <div className="analytics-dashboard p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          📊 Writing Analytics
        </h2>
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="px-3 py-1.5 text-sm bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
        >
          {isLoading ? '...' : '↻ Refresh'}
        </button>
      </div>
      
      {/* Streak & Goals */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <StreakCard streak={summary.streak} />
        <GoalsCard goals={summary.goals} />
      </div>
      
      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label="Total Words"
          value={summary.totalWordsWritten.toLocaleString()}
          icon="📝"
        />
        <StatCard
          label="Writing Time"
          value={formatDuration(summary.totalWritingTime)}
          icon="⏱️"
        />
        <StatCard
          label="Avg Speed"
          value={`${summary.averageWPM} WPM`}
          icon="⚡"
        />
        <StatCard
          label="AI Assist"
          value={`${summary.aiAssistPercentage}%`}
          icon="🤖"
        />
      </div>
      
      {/* Weekly Chart */}
      <WeeklyChart stats={weeklyStats} />
      
      {/* Patterns Heatmap */}
      <PatternsHeatmap patterns={patterns} />
      
      {/* Productivity Insights */}
      <InsightsCard
        mostProductiveDay={summary.mostProductiveDay}
        mostProductiveHour={summary.mostProductiveHour}
        totalDocuments={summary.totalDocuments}
        totalSessions={summary.totalSessions}
      />
    </div>
  );
};

// Sub-components
interface StatCardProps {
  label: string;
  value: string;
  icon: string;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, icon, trend, trendValue }) => (
  <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
    <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm mb-1">
      <span>{icon}</span>
      <span>{label}</span>
    </div>
    <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
      {value}
    </div>
    {trend && trendValue && (
      <div className={`text-xs mt-1 ${trend === 'up' ? 'text-green-500' : trend === 'down' ? 'text-red-500' : 'text-gray-400'}`}>
        {trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→'} {trendValue}
      </div>
    )}
  </div>
);

const StreakCard: React.FC<{ streak: StreakInfo }> = ({ streak }) => (
  <div className="bg-gradient-to-br from-orange-400 to-red-500 rounded-xl p-5 text-white shadow-lg">
    <div className="flex items-center justify-between">
      <div>
        <div className="text-sm opacity-90">Current Streak</div>
        <div className="text-4xl font-bold">{streak.currentStreak} days</div>
      </div>
      <div className="text-5xl">🔥</div>
    </div>
    <div className="mt-4 flex justify-between text-sm">
      <span>Best: {streak.longestStreak} days</span>
      {streak.atRisk && (
        <span className="bg-white/20 px-2 py-0.5 rounded">⚠️ Write today!</span>
      )}
      {streak.goalMetToday && !streak.atRisk && (
        <span className="bg-white/20 px-2 py-0.5 rounded">✓ Goal met!</span>
      )}
    </div>
  </div>
);

const GoalsCard: React.FC<{ goals: GoalProgress }> = ({ goals }) => (
  <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
    <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Today's Progress</h3>
    
    <div className="space-y-3">
      <GoalBar
        label="Daily Words"
        current={goals.daily.current}
        goal={goals.daily.goal}
        percentage={goals.daily.percentage}
      />
      <GoalBar
        label="Weekly Words"
        current={goals.weekly.current}
        goal={goals.weekly.goal}
        percentage={goals.weekly.percentage}
        sublabel={`${goals.weekly.daysLeft} days left`}
      />
      <GoalBar
        label="Writing Time"
        current={goals.time.current}
        goal={goals.time.goal}
        percentage={goals.time.percentage}
        unit="min"
      />
    </div>
  </div>
);

interface GoalBarProps {
  label: string;
  current: number;
  goal: number;
  percentage: number;
  sublabel?: string;
  unit?: string;
}

const GoalBar: React.FC<GoalBarProps> = ({ label, current, goal, percentage, sublabel, unit = '' }) => (
  <div>
    <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
      <span>{label}</span>
      <span>{current.toLocaleString()}{unit} / {goal.toLocaleString()}{unit} {sublabel && `(${sublabel})`}</span>
    </div>
    <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
      <div
        className={`h-full transition-all duration-300 ${percentage >= 100 ? 'bg-green-500' : 'bg-blue-500'}`}
        style={{ width: `${Math.min(100, percentage)}%` }}
      />
    </div>
  </div>
);

const WeeklyChart: React.FC<{ stats: DailyStats[] }> = ({ stats }) => {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const maxWords = Math.max(...stats.map(s => s.netWords), 1);
  
  // Fill in missing days
  const today = new Date();
  const weekData = days.map((day, i) => {
    const date = new Date(today);
    date.setDate(date.getDate() - (today.getDay() - i));
    const dateStr = date.toISOString().split('T')[0];
    const stat = stats.find(s => s.date === dateStr);
    return {
      day,
      date: dateStr,
      words: stat?.netWords || 0,
      isToday: date.toDateString() === today.toDateString(),
    };
  });
  
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
      <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-4">This Week</h3>
      
      <div className="flex items-end justify-between gap-2 h-32">
        {weekData.map((d, i) => (
          <div key={i} className="flex-1 flex flex-col items-center">
            <div className="flex-1 w-full flex items-end">
              <div
                className={`w-full rounded-t transition-all ${d.isToday ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                style={{ height: `${Math.max(4, (d.words / maxWords) * 100)}%` }}
              />
            </div>
            <span className={`text-xs mt-1 ${d.isToday ? 'font-bold text-blue-500' : 'text-gray-500'}`}>
              {d.day}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

const PatternsHeatmap: React.FC<{ patterns: WritingPattern[] }> = ({ patterns }) => {
  const hours = Array.from({ length: 24 }, (_, i) => i);
  const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  
  const getIntensity = (hour: number, day: number): number => {
    const pattern = patterns.find(p => p.hour === hour && p.dayOfWeek === day);
    if (!pattern) return 0;
    
    const maxWords = Math.max(...patterns.map(p => p.wordsWritten), 1);
    return pattern.wordsWritten / maxWords;
  };
  
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
      <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-4">Writing Patterns</h3>
      
      <div className="overflow-x-auto">
        <div className="flex gap-1">
          <div className="flex flex-col gap-1 text-xs text-gray-400 pr-1">
            {days.map((d, i) => (
              <div key={i} className="h-3 flex items-center">{d}</div>
            ))}
          </div>
          {hours.map(hour => (
            <div key={hour} className="flex flex-col gap-1">
              {days.map((_, day) => {
                const intensity = getIntensity(hour, day);
                return (
                  <div
                    key={`${hour}-${day}`}
                    className="w-3 h-3 rounded-sm"
                    style={{
                      backgroundColor: intensity > 0
                        ? `rgba(59, 130, 246, ${0.2 + intensity * 0.8})`
                        : 'rgb(229, 231, 235)',
                    }}
                    title={`${days[day]} ${hour}:00 - ${patterns.find(p => p.hour === hour && p.dayOfWeek === day)?.wordsWritten || 0} words`}
                  />
                );
              })}
            </div>
          ))}
        </div>
        <div className="flex justify-between text-xs text-gray-400 mt-1 px-4">
          <span>12AM</span>
          <span>6AM</span>
          <span>12PM</span>
          <span>6PM</span>
          <span>12AM</span>
        </div>
      </div>
    </div>
  );
};

interface InsightsCardProps {
  mostProductiveDay: string;
  mostProductiveHour: number;
  totalDocuments: number;
  totalSessions: number;
}

const InsightsCard: React.FC<InsightsCardProps> = ({
  mostProductiveDay,
  mostProductiveHour,
  totalDocuments,
  totalSessions,
}) => {
  const formatHour = (hour: number) => {
    const suffix = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:00 ${suffix}`;
  };
  
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
      <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">💡 Insights</h3>
      
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <span className="text-gray-500 dark:text-gray-400">Most productive day:</span>
          <div className="font-medium text-gray-900 dark:text-gray-100">{mostProductiveDay}</div>
        </div>
        <div>
          <span className="text-gray-500 dark:text-gray-400">Most productive hour:</span>
          <div className="font-medium text-gray-900 dark:text-gray-100">{formatHour(mostProductiveHour)}</div>
        </div>
        <div>
          <span className="text-gray-500 dark:text-gray-400">Total documents:</span>
          <div className="font-medium text-gray-900 dark:text-gray-100">{totalDocuments}</div>
        </div>
        <div>
          <span className="text-gray-500 dark:text-gray-400">Total sessions:</span>
          <div className="font-medium text-gray-900 dark:text-gray-100">{totalSessions}</div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;
