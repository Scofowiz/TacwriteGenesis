/**
 * Coach Component - T198
 * 
 * Main premium writing coach layout component.
 */

import React, { useState } from 'react';
import { usePremium } from '../../hooks/usePremium';
import StyleAnalyzer from './StyleAnalyzer';
import MarketIntel from './MarketIntel';
import GrowthRoadmap from './GrowthRoadmap';
import WritingSampleInput from './WritingSampleInput';

type Tab = 'style' | 'market' | 'roadmap' | 'coach';

export const Coach: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('style');
  const [showSampleInput, setShowSampleInput] = useState(false);
  const { 
    subscription, 
    isPremium, 
    isLoadingSubscription,
    analyzeStyle,
    styleAnalysis,
    isAnalyzingStyle,
    getProgress
  } = usePremium();

  const progress = getProgress();

  const tabs: { id: Tab; label: string; icon: string; description: string }[] = [
    { 
      id: 'style', 
      label: 'Style Analysis', 
      icon: '🎨',
      description: 'Analyze your unique writing voice'
    },
    { 
      id: 'market', 
      label: 'Market Intel', 
      icon: '📈',
      description: 'Genre trends and opportunities'
    },
    { 
      id: 'roadmap', 
      label: 'Growth Roadmap', 
      icon: '🗺️',
      description: 'Your personalized writing journey'
    },
    { 
      id: 'coach', 
      label: 'AI Coach', 
      icon: '🤖',
      description: 'Get personalized writing guidance'
    },
  ];

  if (isLoadingSubscription) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isPremium) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-lg text-center">
          <div className="text-6xl mb-6">✨</div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Premium Writing Coach
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-8">
            Unlock personalized style analysis, market intelligence, and a customized 
            growth roadmap to accelerate your writing career.
          </p>
          
          <div className="grid grid-cols-2 gap-4 mb-8 text-left">
            {[
              { icon: '🎨', text: 'Deep style analysis' },
              { icon: '📈', text: 'Market intelligence' },
              { icon: '🗺️', text: 'Growth roadmap' },
              { icon: '🤖', text: 'AI writing coach' },
              { icon: '📊', text: 'Progress tracking' },
              { icon: '🎯', text: 'Goal setting' },
            ].map((feature, idx) => (
              <div 
                key={idx}
                className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg"
              >
                <span className="text-xl">{feature.icon}</span>
                <span className="text-sm text-gray-700 dark:text-gray-300">{feature.text}</span>
              </div>
            ))}
          </div>
          
          <button className="w-full py-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold rounded-xl hover:from-purple-700 hover:to-indigo-700 shadow-lg transition-all">
            Upgrade to Premium
          </button>
          
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-4">
            7-day free trial • Cancel anytime
          </p>
        </div>
      </div>
    );
  }

  const handleStyleSubmit = (sample: string) => {
    analyzeStyle(sample);
    setShowSampleInput(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold mb-1">Premium Writing Coach</h1>
              <p className="text-purple-200">Your personal guide to writing mastery</p>
            </div>
            
            {/* Subscription Badge */}
            <div className="flex items-center gap-3 bg-white/10 rounded-lg px-4 py-2">
              <span className="text-xl">👑</span>
              <div>
                <div className="font-medium capitalize">{subscription?.plan} Plan</div>
                <div className="text-xs text-purple-200">
                  {subscription?.expiresAt 
                    ? `Renews ${new Date(subscription.expiresAt).toLocaleDateString()}`
                    : 'Active'
                  }
                </div>
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-3xl font-bold">{progress.percent}%</div>
              <div className="text-sm text-purple-200">Roadmap Progress</div>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-3xl font-bold">{styleAnalysis?.overallScore || '--'}</div>
              <div className="text-sm text-purple-200">Style Score</div>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-3xl font-bold">{progress.completed}</div>
              <div className="text-sm text-purple-200">Tasks Completed</div>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-3xl font-bold">12</div>
              <div className="text-sm text-purple-200">Day Streak 🔥</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex gap-1 overflow-x-auto">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  flex items-center gap-2 px-6 py-4 font-medium text-sm whitespace-nowrap
                  border-b-2 transition-all
                  ${activeTab === tab.id
                    ? 'border-purple-600 text-purple-600 dark:text-purple-400'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                  }
                `}
              >
                <span className="text-lg">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {activeTab === 'style' && (
          <div>
            {showSampleInput ? (
              <div>
                <button
                  onClick={() => setShowSampleInput(false)}
                  className="mb-6 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 flex items-center gap-1"
                >
                  ← Back to Analysis
                </button>
                <WritingSampleInput
                  onSubmit={handleStyleSubmit}
                  isLoading={isAnalyzingStyle}
                />
              </div>
            ) : styleAnalysis ? (
              <StyleAnalyzer />
            ) : (
              <div className="text-center py-16">
                <div className="text-6xl mb-6">🎨</div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  Discover Your Writing Voice
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-8 max-w-md mx-auto">
                  Submit a writing sample to receive a comprehensive analysis of your 
                  unique style, strengths, and areas for growth.
                </p>
                <button
                  onClick={() => setShowSampleInput(true)}
                  className="px-8 py-4 bg-purple-600 text-white font-semibold rounded-xl hover:bg-purple-700 transition-colors shadow-lg"
                >
                  Analyze My Writing
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'market' && <MarketIntel />}
        
        {activeTab === 'roadmap' && <GrowthRoadmap />}
        
        {activeTab === 'coach' && (
          <div className="max-w-3xl mx-auto">
            {/* AI Coach Chat Interface */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
              {/* Chat Header */}
              <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-500 to-indigo-500 flex items-center justify-center text-white text-lg">
                    🤖
                  </div>
                  <div>
                    <div className="font-medium text-gray-900 dark:text-white">AI Writing Coach</div>
                    <div className="text-xs text-green-500">Online</div>
                  </div>
                </div>
              </div>
              
              {/* Chat Messages */}
              <div className="p-6 h-96 overflow-y-auto">
                <div className="space-y-4">
                  {/* Coach Message */}
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center text-purple-600 text-sm flex-shrink-0">
                      🤖
                    </div>
                    <div className="bg-gray-100 dark:bg-gray-700 rounded-2xl rounded-tl-none px-4 py-3 max-w-[80%]">
                      <p className="text-gray-700 dark:text-gray-300">
                        Hello! I'm your personal writing coach. I can help you with:
                      </p>
                      <ul className="mt-2 text-sm text-gray-600 dark:text-gray-400 space-y-1">
                        <li>• Improving your writing craft</li>
                        <li>• Setting and achieving goals</li>
                        <li>• Overcoming writer's block</li>
                        <li>• Market positioning strategies</li>
                      </ul>
                      <p className="mt-2 text-gray-700 dark:text-gray-300">
                        What would you like to work on today?
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Quick Actions */}
              <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700">
                <div className="flex flex-wrap gap-2">
                  {[
                    'Review my goals',
                    'Help with plot',
                    'Writing motivation',
                    'Query letter tips'
                  ].map((action, idx) => (
                    <button
                      key={idx}
                      className="px-3 py-1.5 bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 text-sm rounded-full hover:bg-purple-100 dark:hover:bg-purple-900/50 transition-colors"
                    >
                      {action}
                    </button>
                  ))}
                </div>
              </div>
              
              {/* Input */}
              <div className="p-4 border-t border-gray-200 dark:border-gray-700">
                <div className="flex gap-3">
                  <input
                    type="text"
                    placeholder="Ask your coach anything..."
                    className="flex-1 px-4 py-3 bg-gray-100 dark:bg-gray-700 border-0 rounded-xl focus:ring-2 focus:ring-purple-500 dark:text-white"
                  />
                  <button className="px-6 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors">
                    Send
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Coach;
