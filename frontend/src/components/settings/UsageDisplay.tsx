/**
 * UsageDisplay Component - T209
 * 
 * Display AI usage statistics and costs.
 */

import React, { useState } from 'react';

interface UsageData {
  period: {
    start: string;
    end: string;
  };
  totals: {
    requests: number;
    tokens: number;
    cost: number;
    successRate: number;
    avgLatency: number;
  };
  byModel: Record<string, { requests: number; tokens: number; cost: number }>;
  byFeature: Record<string, { requests: number; tokens: number; cost: number }>;
  daily: Record<string, { requests: number; tokens: number; cost: number }>;
  budget?: {
    limit: number;
    used: number;
    remaining: number;
    percentUsed: number;
  };
}

interface UsageDisplayProps {
  data?: UsageData;
  isLoading?: boolean;
}

export const UsageDisplay: React.FC<UsageDisplayProps> = ({ data, isLoading }) => {
  const [selectedView, setSelectedView] = useState<'overview' | 'models' | 'features' | 'daily'>('overview');

  // Mock data for demo
  const mockData: UsageData = data || {
    period: {
      start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      end: new Date().toISOString()
    },
    totals: {
      requests: 1247,
      tokens: 892450,
      cost: 4.23,
      successRate: 99.2,
      avgLatency: 842
    },
    byModel: {
      'gpt-4o-mini': { requests: 856, tokens: 542000, cost: 1.20 },
      'gpt-4o': { requests: 234, tokens: 234450, cost: 2.15 },
      'claude-3-haiku': { requests: 157, tokens: 116000, cost: 0.88 }
    },
    byFeature: {
      'autocomplete': { requests: 678, tokens: 234000, cost: 0.89 },
      'chat': { requests: 324, tokens: 345000, cost: 1.56 },
      'narrative': { requests: 156, tokens: 198000, cost: 1.12 },
      'endings': { requests: 89, tokens: 115450, cost: 0.66 }
    },
    daily: {
      '2024-01-15': { requests: 45, tokens: 34500, cost: 0.15 },
      '2024-01-16': { requests: 52, tokens: 41200, cost: 0.18 },
      '2024-01-17': { requests: 38, tokens: 28900, cost: 0.12 }
    },
    budget: {
      limit: 10.00,
      used: 4.23,
      remaining: 5.77,
      percentUsed: 42.3
    }
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const formatCost = (cost: number): string => {
    return `$${cost.toFixed(2)}`;
  };

  const getBudgetColor = (percent: number): string => {
    if (percent >= 90) return 'text-red-600 bg-red-100';
    if (percent >= 75) return 'text-yellow-600 bg-yellow-100';
    return 'text-green-600 bg-green-100';
  };

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-6 p-6">
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
        <div className="grid grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-24 bg-gray-200 dark:bg-gray-700 rounded-xl" />
          ))}
        </div>
        <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            📊 Usage & Costs
          </h2>
          <p className="text-gray-600 dark:text-gray-400 text-sm">
            {new Date(mockData.period.start).toLocaleDateString()} - {new Date(mockData.period.end).toLocaleDateString()}
          </p>
        </div>
        
        <select
          className="px-4 py-2 bg-gray-100 dark:bg-gray-700 border-0 rounded-lg text-sm"
        >
          <option value="30">Last 30 days</option>
          <option value="7">Last 7 days</option>
          <option value="90">Last 90 days</option>
          <option value="month">This month</option>
        </select>
      </div>

      {/* Budget Alert */}
      {mockData.budget && mockData.budget.percentUsed >= 75 && (
        <div className={`mb-6 p-4 rounded-xl border ${
          mockData.budget.percentUsed >= 90 
            ? 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800'
            : 'bg-yellow-50 border-yellow-200 dark:bg-yellow-900/20 dark:border-yellow-800'
        }`}>
          <div className="flex items-center gap-3">
            <span className="text-2xl">{mockData.budget.percentUsed >= 90 ? '⚠️' : '💡'}</span>
            <div>
              <div className={`font-medium ${
                mockData.budget.percentUsed >= 90 ? 'text-red-800 dark:text-red-200' : 'text-yellow-800 dark:text-yellow-200'
              }`}>
                {mockData.budget.percentUsed >= 90 
                  ? 'Approaching budget limit!' 
                  : 'Budget usage notice'
                }
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                You've used {mockData.budget.percentUsed.toFixed(1)}% of your ${mockData.budget.limit.toFixed(2)} monthly budget.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Requests</div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {formatNumber(mockData.totals.requests)}
          </div>
          <div className="text-xs text-green-600 mt-1">
            {mockData.totals.successRate}% success
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Tokens</div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {formatNumber(mockData.totals.tokens)}
          </div>
          <div className="text-xs text-gray-500 mt-1">
            ~{Math.round(mockData.totals.tokens / mockData.totals.requests)} avg/request
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Cost</div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {formatCost(mockData.totals.cost)}
          </div>
          <div className="text-xs text-gray-500 mt-1">
            {formatCost(mockData.totals.cost / mockData.totals.requests * 1000)}/1K req
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Avg Latency</div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {mockData.totals.avgLatency}ms
          </div>
          <div className="text-xs text-gray-500 mt-1">
            response time
          </div>
        </div>
      </div>

      {/* Budget Progress */}
      {mockData.budget && (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700 mb-8">
          <div className="flex items-center justify-between mb-3">
            <div className="font-medium text-gray-900 dark:text-white">Monthly Budget</div>
            <div className={`px-2 py-0.5 rounded-full text-sm font-medium ${getBudgetColor(mockData.budget.percentUsed)}`}>
              {mockData.budget.percentUsed.toFixed(1)}% used
            </div>
          </div>
          
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 mb-3">
            <div
              className={`h-3 rounded-full transition-all ${
                mockData.budget.percentUsed >= 90 ? 'bg-red-500' :
                mockData.budget.percentUsed >= 75 ? 'bg-yellow-500' :
                'bg-green-500'
              }`}
              style={{ width: `${Math.min(mockData.budget.percentUsed, 100)}%` }}
            />
          </div>
          
          <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
            <span>{formatCost(mockData.budget.used)} used</span>
            <span>{formatCost(mockData.budget.remaining)} remaining</span>
          </div>
        </div>
      )}

      {/* View Tabs */}
      <div className="flex gap-2 mb-6">
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'models', label: 'By Model' },
          { id: 'features', label: 'By Feature' },
          { id: 'daily', label: 'Daily' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setSelectedView(tab.id as typeof selectedView)}
            className={`
              px-4 py-2 rounded-lg text-sm font-medium transition-colors
              ${selectedView === tab.id
                ? 'bg-purple-600 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }
            `}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        {selectedView === 'models' && (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {Object.entries(mockData.byModel).map(([model, stats]) => (
              <div key={model} className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                    🤖
                  </div>
                  <div>
                    <div className="font-medium text-gray-900 dark:text-white">{model}</div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      {stats.requests.toLocaleString()} requests
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-medium text-gray-900 dark:text-white">{formatCost(stats.cost)}</div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {formatNumber(stats.tokens)} tokens
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {selectedView === 'features' && (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {Object.entries(mockData.byFeature).map(([feature, stats]) => (
              <div key={feature} className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                    {feature === 'autocomplete' ? '⚡' : 
                     feature === 'chat' ? '💬' :
                     feature === 'narrative' ? '📖' : '🎬'}
                  </div>
                  <div>
                    <div className="font-medium text-gray-900 dark:text-white capitalize">{feature}</div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      {stats.requests.toLocaleString()} requests
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-medium text-gray-900 dark:text-white">{formatCost(stats.cost)}</div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {formatNumber(stats.tokens)} tokens
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {(selectedView === 'overview' || selectedView === 'daily') && (
          <div className="p-6">
            <div className="text-center text-gray-500 dark:text-gray-400 py-8">
              {selectedView === 'overview' 
                ? 'Usage charts and trends coming soon...'
                : 'Daily breakdown chart coming soon...'
              }
            </div>
          </div>
        )}
      </div>

      {/* Export */}
      <div className="mt-6 flex justify-end">
        <button className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400">
          📥 Export Usage Data
        </button>
      </div>
    </div>
  );
};

export default UsageDisplay;
