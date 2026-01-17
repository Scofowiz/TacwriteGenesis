/**
 * MarketIntel Component - T200
 * 
 * Market intelligence dashboard for writers.
 */

import React, { useState, useEffect } from 'react';

interface GenreTrends {
  hotThemes: string[];
  readerPreferences: string;
  formatTrends: string;
  marketOutlook: string;
}

interface AudienceInsights {
  primaryDemographics: string;
  readingHabits: string;
  discoveryChannels: string[];
  priceSensitivity: string;
  engagementPreferences: string;
}

interface CompetitivePositioning {
  marketSaturation: string;
  differentiationOpportunities: string[];
  barriersToEntry: string;
  successFactors: string[];
}

interface Opportunity {
  opportunity: string;
  description: string;
  action: string;
}

interface MarketIntelData {
  genreTrends: GenreTrends;
  audienceInsights: AudienceInsights;
  competitivePositioning: CompetitivePositioning;
  opportunities: Opportunity[];
}

export const MarketIntel: React.FC = () => {
  const [selectedGenre, setSelectedGenre] = useState('fiction');
  const [isLoading, setIsLoading] = useState(false);
  const [data, setData] = useState<MarketIntelData | null>(null);

  const genres = [
    { value: 'fiction', label: 'General Fiction' },
    { value: 'romance', label: 'Romance' },
    { value: 'thriller', label: 'Thriller/Suspense' },
    { value: 'fantasy', label: 'Fantasy' },
    { value: 'science-fiction', label: 'Science Fiction' },
    { value: 'mystery', label: 'Mystery/Crime' },
    { value: 'literary', label: 'Literary Fiction' },
    { value: 'young-adult', label: 'Young Adult' },
  ];

  useEffect(() => {
    loadMarketData(selectedGenre);
  }, [selectedGenre]);

  const loadMarketData = async (genre: string) => {
    setIsLoading(true);
    
    // In real implementation, this would call the GraphQL API
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const mockData: MarketIntelData = {
      genreTrends: {
        hotThemes: genre === 'fantasy' 
          ? ['Romantasy', 'Cozy fantasy', 'Progression fantasy', 'Found family']
          : genre === 'romance'
            ? ['Small town romance', 'Slow burn', 'Second chance', 'Grumpy/sunshine']
            : ['Dual timeline', 'Unreliable narrator', 'Family saga', 'Climate fiction'],
        readerPreferences: genre === 'fantasy'
          ? 'Unique magic systems and diverse characters with emotional depth'
          : genre === 'romance'
            ? 'Emotional payoff, satisfying endings, and well-developed chemistry'
            : 'Character-driven narratives with literary prose and emotional resonance',
        formatTrends: genre === 'fantasy'
          ? 'Series dominate, especially trilogies. Doorstoppers (500+ pages) popular.'
          : genre === 'romance'
            ? 'Series and connected standalones perform well. Shorter novels (60-80k) trending.'
            : 'Standalones performing well. Book club picks drive sales.',
        marketOutlook: genre === 'fantasy'
          ? 'Growing rapidly, especially romantasy crossover. Strong indie and traditional markets.'
          : genre === 'romance'
            ? 'Consistently strong market. Indie authors dominate with rapid release schedules.'
            : 'Stable market. Award recognition drives visibility. Book club selections key.'
      },
      audienceInsights: {
        primaryDemographics: 'Adults 25-54, 70% female readers',
        readingHabits: 'Average 2-3 books per month. Heavy e-reader and audiobook usage.',
        discoveryChannels: ['BookTok/BookTube', 'Goodreads', 'Newsletter recommendations', 'Podcast mentions'],
        priceSensitivity: 'Ebook $4.99-9.99, paperback $14.99-18.99, hardcover $24.99+',
        engagementPreferences: 'Appreciate author authenticity on social media. Love behind-the-scenes content.'
      },
      competitivePositioning: {
        marketSaturation: genre === 'romance' ? 'High' : genre === 'literary' ? 'Low' : 'Moderate',
        differentiationOpportunities: [
          'Unique cultural perspective',
          'Fresh take on classic tropes',
          'Cross-genre appeal',
          'Underserved niche within genre'
        ],
        barriersToEntry: 'Low for self-publishing, moderate for traditional. Building audience is key challenge.',
        successFactors: [
          'Consistent release schedule',
          'Strong reader engagement',
          'Professional cover design',
          'Strategic category selection'
        ]
      },
      opportunities: [
        {
          opportunity: 'Trending Themes',
          description: `Growing demand for ${genres.find(g => g.value === genre)?.label || genre} with ${genre === 'fantasy' ? 'romantasy elements' : 'diverse protagonists'}`,
          action: 'Research trending tropes and consider incorporating them authentically'
        },
        {
          opportunity: 'Audiobook Market',
          description: 'Audiobook market growing 25% annually. Subscription services expanding.',
          action: 'Plan for audio from the start. Consider narrative style and character voice differentiation.'
        },
        {
          opportunity: 'BookTok Discovery',
          description: 'Social media driving significant discovery, especially for younger readers.',
          action: 'Create share-worthy moments and quotable lines. Consider visual cover design.'
        },
        {
          opportunity: 'Newsletter Building',
          description: 'Direct-to-reader marketing becoming increasingly important.',
          action: 'Start building newsletter now. Offer reader magnet to grow list.'
        }
      ]
    };
    
    setData(mockData);
    setIsLoading(false);
  };

  const getSaturationColor = (level: string): string => {
    switch (level.toLowerCase()) {
      case 'low': return 'text-green-600 bg-green-100 dark:bg-green-900/30';
      case 'moderate': return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30';
      case 'high': return 'text-red-600 bg-red-100 dark:bg-red-900/30';
      default: return 'text-gray-600 bg-gray-100 dark:bg-gray-700';
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          📈 Market Intelligence
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Real-time market insights to inform your writing strategy.
        </p>
      </div>

      {/* Genre Selector */}
      <div className="mb-8">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Select Your Genre
        </label>
        <div className="flex flex-wrap gap-2">
          {genres.map(genre => (
            <button
              key={genre.value}
              onClick={() => setSelectedGenre(genre.value)}
              className={`
                px-4 py-2 rounded-lg text-sm font-medium transition-colors
                ${selectedGenre === genre.value
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }
              `}
            >
              {genre.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-10 h-10 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : data && (
        <div className="space-y-6">
          {/* Genre Trends */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <span className="text-2xl">🔥</span>
              Genre Trends
            </h3>
            
            <div className="mb-4">
              <div className="text-sm text-gray-500 dark:text-gray-400 mb-2">Hot Themes</div>
              <div className="flex flex-wrap gap-2">
                {data.genreTrends.hotThemes.map((theme, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 bg-gradient-to-r from-orange-100 to-red-100 dark:from-orange-900/30 dark:to-red-900/30 text-orange-700 dark:text-orange-300 rounded-full text-sm font-medium"
                  >
                    {theme}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Reader Preferences</div>
                <div className="text-gray-900 dark:text-white text-sm">{data.genreTrends.readerPreferences}</div>
              </div>
              <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Format Trends</div>
                <div className="text-gray-900 dark:text-white text-sm">{data.genreTrends.formatTrends}</div>
              </div>
              <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Market Outlook</div>
                <div className="text-gray-900 dark:text-white text-sm">{data.genreTrends.marketOutlook}</div>
              </div>
            </div>
          </div>

          {/* Audience Insights */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <span className="text-2xl">👥</span>
              Audience Insights
            </h3>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <div className="space-y-4">
                  <div>
                    <div className="text-sm font-medium text-gray-700 dark:text-gray-300">Demographics</div>
                    <div className="text-gray-600 dark:text-gray-400">{data.audienceInsights.primaryDemographics}</div>
                  </div>
                  <div>
                    <div className="text-sm font-medium text-gray-700 dark:text-gray-300">Reading Habits</div>
                    <div className="text-gray-600 dark:text-gray-400">{data.audienceInsights.readingHabits}</div>
                  </div>
                  <div>
                    <div className="text-sm font-medium text-gray-700 dark:text-gray-300">Price Expectations</div>
                    <div className="text-gray-600 dark:text-gray-400">{data.audienceInsights.priceSensitivity}</div>
                  </div>
                </div>
              </div>

              <div>
                <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Discovery Channels</div>
                <div className="space-y-2">
                  {data.audienceInsights.discoveryChannels.map((channel, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg"
                    >
                      <span className="text-blue-500">📌</span>
                      <span className="text-gray-700 dark:text-gray-300">{channel}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Competitive Positioning */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <span className="text-2xl">🎯</span>
              Competitive Positioning
            </h3>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-sm text-gray-500 dark:text-gray-400">Market Saturation:</span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getSaturationColor(data.competitivePositioning.marketSaturation)}`}>
                    {data.competitivePositioning.marketSaturation}
                  </span>
                </div>

                <div className="mb-4">
                  <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Barriers to Entry</div>
                  <div className="text-gray-600 dark:text-gray-400">{data.competitivePositioning.barriersToEntry}</div>
                </div>
              </div>

              <div>
                <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Success Factors</div>
                <ul className="space-y-2">
                  {data.competitivePositioning.successFactors.map((factor, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                      <span className="text-green-500">✓</span>
                      {factor}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Opportunities */}
          <div className="bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20 rounded-xl border border-purple-200 dark:border-purple-800 p-6">
            <h3 className="text-lg font-semibold text-purple-900 dark:text-purple-200 mb-4 flex items-center gap-2">
              <span className="text-2xl">💡</span>
              Opportunities for You
            </h3>

            <div className="grid md:grid-cols-2 gap-4">
              {data.opportunities.map((opp, idx) => (
                <div
                  key={idx}
                  className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm"
                >
                  <div className="font-medium text-gray-900 dark:text-white mb-1">
                    {opp.opportunity}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                    {opp.description}
                  </div>
                  <div className="flex items-start gap-2 text-sm">
                    <span className="text-purple-600 dark:text-purple-400">→</span>
                    <span className="text-purple-700 dark:text-purple-300">{opp.action}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MarketIntel;
