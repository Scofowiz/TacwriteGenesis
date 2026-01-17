/**
 * Analytics Aggregator (T177)
 * 
 * Aggregates analytics data for summaries and reports.
 */

import { getAnalyticsDB } from './tracker';
import type {
  DailyStats,
  DocumentStats,
  StreakInfo,
  WritingGoals,
  GoalProgress,
  AnalyticsSummary,
  WritingPattern,
  AIUsageStats,
} from './types';
import { DEFAULT_GOALS } from './types';

/**
 * Get daily stats for a date range
 */
export async function getDailyStatsRange(
  startDate: string,
  endDate: string
): Promise<DailyStats[]> {
  const db = getAnalyticsDB();
  return db.dailyStats
    .where('date')
    .between(startDate, endDate, true, true)
    .toArray();
}

/**
 * Get stats for a specific document
 */
export async function getDocumentStats(documentId: string): Promise<DocumentStats | undefined> {
  const db = getAnalyticsDB();
  return db.documentStats.get(documentId);
}

/**
 * Get all document stats
 */
export async function getAllDocumentStats(): Promise<DocumentStats[]> {
  const db = getAnalyticsDB();
  return db.documentStats.toArray();
}

/**
 * Calculate streak information
 */
export async function getStreakInfo(goals: WritingGoals = DEFAULT_GOALS): Promise<StreakInfo> {
  const db = getAnalyticsDB();
  
  // Get all daily stats sorted by date descending
  const allStats = await db.dailyStats
    .orderBy('date')
    .reverse()
    .toArray();
  
  if (allStats.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      atRisk: false,
      goalMetToday: false,
    };
  }
  
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  
  // Check if wrote today
  const todayStats = allStats.find(s => s.date === today);
  const goalMetToday = (todayStats?.netWords || 0) >= goals.streakMinimumWords;
  
  // Calculate current streak
  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;
  let lastDate: string | null = null;
  let streakStartDate: string | undefined;
  
  for (const stat of allStats) {
    const meetsGoal = stat.netWords >= goals.streakMinimumWords;
    
    if (meetsGoal) {
      if (!lastDate) {
        // First qualifying day
        tempStreak = 1;
        streakStartDate = stat.date;
      } else {
        // Check if consecutive
        const lastDateObj = new Date(lastDate);
        const thisDateObj = new Date(stat.date);
        const diffDays = Math.round((lastDateObj.getTime() - thisDateObj.getTime()) / 86400000);
        
        if (diffDays === 1) {
          tempStreak++;
          streakStartDate = stat.date;
        } else {
          // Streak broken
          if (tempStreak > longestStreak) {
            longestStreak = tempStreak;
          }
          tempStreak = 1;
          streakStartDate = stat.date;
        }
      }
      lastDate = stat.date;
    } else {
      // Goal not met, streak broken
      if (tempStreak > 0) {
        if (tempStreak > longestStreak) {
          longestStreak = tempStreak;
        }
        // Only count as current streak if includes today or yesterday
        if (lastDate === today || lastDate === yesterday) {
          currentStreak = tempStreak;
        }
        tempStreak = 0;
      }
      lastDate = null;
    }
  }
  
  // Handle last streak
  if (tempStreak > longestStreak) {
    longestStreak = tempStreak;
  }
  if (lastDate === today || lastDate === yesterday) {
    currentStreak = tempStreak;
  }
  
  // Determine if at risk
  const atRisk = currentStreak > 0 && !goalMetToday;
  
  return {
    currentStreak,
    longestStreak,
    streakStartDate,
    lastWritingDate: allStats[0]?.date,
    atRisk,
    goalMetToday,
  };
}

/**
 * Calculate goal progress
 */
export async function getGoalProgress(goals: WritingGoals = DEFAULT_GOALS): Promise<GoalProgress> {
  const db = getAnalyticsDB();
  
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  
  // Start of week (Sunday)
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay());
  const weekStartStr = startOfWeek.toISOString().split('T')[0];
  
  // Start of month
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthStartStr = startOfMonth.toISOString().split('T')[0];
  
  // Get stats
  const todayStats = await db.dailyStats.get(todayStr);
  const weekStats = await getDailyStatsRange(weekStartStr, todayStr);
  const monthStats = await getDailyStatsRange(monthStartStr, todayStr);
  
  // Calculate totals
  const dailyWords = todayStats?.netWords || 0;
  const dailyTime = todayStats?.activeTime || 0;
  const weeklyWords = weekStats.reduce((sum, s) => sum + s.netWords, 0);
  const monthlyWords = monthStats.reduce((sum, s) => sum + s.netWords, 0);
  
  // Days left
  const daysLeftInWeek = 7 - today.getDay();
  const daysLeftInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate() - today.getDate();
  
  return {
    daily: {
      current: dailyWords,
      goal: goals.dailyWordGoal,
      percentage: Math.min(100, (dailyWords / goals.dailyWordGoal) * 100),
      remaining: Math.max(0, goals.dailyWordGoal - dailyWords),
    },
    weekly: {
      current: weeklyWords,
      goal: goals.weeklyWordGoal,
      percentage: Math.min(100, (weeklyWords / goals.weeklyWordGoal) * 100),
      remaining: Math.max(0, goals.weeklyWordGoal - weeklyWords),
      daysLeft: daysLeftInWeek,
    },
    monthly: {
      current: monthlyWords,
      goal: goals.monthlyWordGoal,
      percentage: Math.min(100, (monthlyWords / goals.monthlyWordGoal) * 100),
      remaining: Math.max(0, goals.monthlyWordGoal - monthlyWords),
      daysLeft: daysLeftInMonth,
    },
    time: {
      current: Math.round(dailyTime / 60000), // to minutes
      goal: goals.dailyTimeGoal,
      percentage: Math.min(100, (dailyTime / 60000 / goals.dailyTimeGoal) * 100),
      remaining: Math.max(0, goals.dailyTimeGoal - Math.round(dailyTime / 60000)),
    },
  };
}

/**
 * Get full analytics summary
 */
export async function getAnalyticsSummary(goals?: WritingGoals): Promise<AnalyticsSummary> {
  const db = getAnalyticsDB();
  
  const allDailyStats = await db.dailyStats.toArray();
  const allDocuments = await db.documentStats.toArray();
  const allSessions = await db.sessions.toArray();
  const patterns = await db.patterns.toArray();
  
  // Calculate totals
  const totalWordsWritten = allDailyStats.reduce((sum, s) => sum + s.wordsWritten, 0);
  const totalWritingTime = allDailyStats.reduce((sum, s) => sum + s.activeTime, 0);
  const totalAIWords = allDailyStats.reduce((sum, s) => sum + s.aiWordsAccepted, 0);
  
  // Average WPM
  const averageWPM = totalWritingTime > 0
    ? Math.round(totalWordsWritten / (totalWritingTime / 60000))
    : 0;
  
  // Most productive day/hour
  const dayTotals = [0, 0, 0, 0, 0, 0, 0];
  const hourTotals = new Array(24).fill(0);
  
  patterns.forEach(p => {
    dayTotals[p.dayOfWeek] += p.wordsWritten;
    hourTotals[p.hour] += p.wordsWritten;
  });
  
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const mostProductiveDay = dayNames[dayTotals.indexOf(Math.max(...dayTotals))];
  const mostProductiveHour = hourTotals.indexOf(Math.max(...hourTotals));
  
  // AI assist percentage
  const aiAssistPercentage = totalWordsWritten > 0
    ? Math.round((totalAIWords / totalWordsWritten) * 100)
    : 0;
  
  const streak = await getStreakInfo(goals);
  const goalProgress = await getGoalProgress(goals);
  
  return {
    totalWordsWritten,
    totalDocuments: allDocuments.length,
    totalSessions: allSessions.length,
    totalWritingTime,
    averageWPM,
    mostProductiveDay,
    mostProductiveHour,
    aiAssistPercentage,
    streak,
    goals: goalProgress,
  };
}

/**
 * Get writing patterns heatmap data
 */
export async function getWritingPatterns(): Promise<WritingPattern[]> {
  const db = getAnalyticsDB();
  return db.patterns.toArray();
}
