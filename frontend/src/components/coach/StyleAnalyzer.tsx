/**
 * StyleAnalyzer Component - T199
 * 
 * Analyzes user's writing style and provides detailed feedback.
 */

import React, { useState, useCallback } from 'react';

interface StyleAnalysisResult {
  voiceCharacteristics: {
    primaryTone: string;
    formalityLevel: string;
    vocabularyRichness: string;
    sentenceVariety: string;
    stylisticMarkers: Record<string, number>;
  };
  strengths: string[];
  areasForImprovement: string[];
  comparableAuthors: Array<{ author: string; reason: string }>;
  uniqueElements: string[];
  readabilityMetrics: {
    fleschReadingEase: number;
    fleschKincaidGrade: number;
    avgSentenceLength: number;
    wordCount: number;
  };
}

interface StyleAnalyzerProps {
  onAnalysisComplete?: (analysis: StyleAnalysisResult) => void;
}

export const StyleAnalyzer: React.FC<StyleAnalyzerProps> = ({ onAnalysisComplete }) => {
  const [writingSample, setWritingSample] = useState('');
  const [genre, setGenre] = useState('fiction');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<StyleAnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const genres = [
    'fiction', 'romance', 'thriller', 'fantasy', 'science-fiction',
    'literary', 'mystery', 'horror', 'memoir', 'non-fiction'
  ];

  const handleAnalyze = useCallback(async () => {
    if (writingSample.trim().length < 100) {
      setError('Please provide at least 100 words for accurate analysis.');
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      // In real implementation, this would call the GraphQL API
      // const result = await analyzeStyle({ writingSample, genre });
      
      // Mock analysis for now
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const mockAnalysis: StyleAnalysisResult = {
        voiceCharacteristics: {
          primaryTone: 'narrative',
          formalityLevel: 'moderate',
          vocabularyRichness: 'high',
          sentenceVariety: 'excellent',
          stylisticMarkers: { descriptive: 4, emotional: 2 }
        },
        strengths: [
          'Clear and accessible prose',
          'Rich and varied vocabulary',
          'Strong sensory descriptions'
        ],
        areasForImprovement: [
          'Consider varying sentence length for rhythm',
          'Try using more active voice constructions'
        ],
        comparableAuthors: [
          { author: 'Neil Gaiman', reason: 'Lyrical prose with dark undertones' },
          { author: 'Donna Tartt', reason: 'Rich vocabulary and atmospheric writing' }
        ],
        uniqueElements: [
          'Effective use of em-dashes for emphasis',
          'Vivid sensory descriptions'
        ],
        readabilityMetrics: {
          fleschReadingEase: 65.2,
          fleschKincaidGrade: 8.3,
          avgSentenceLength: 16.4,
          wordCount: writingSample.split(/\s+/).length
        }
      };

      setAnalysis(mockAnalysis);
      onAnalysisComplete?.(mockAnalysis);
    } catch (err) {
      setError('Failed to analyze writing sample. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  }, [writingSample, genre, onAnalysisComplete]);

  const getReadabilityLabel = (score: number): string => {
    if (score >= 70) return 'Easy to read';
    if (score >= 50) return 'Moderately difficult';
    if (score >= 30) return 'Difficult';
    return 'Very difficult';
  };

  const getReadabilityColor = (score: number): string => {
    if (score >= 70) return 'text-green-600';
    if (score >= 50) return 'text-yellow-600';
    if (score >= 30) return 'text-orange-600';
    return 'text-red-600';
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Style Analysis
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Paste a writing sample to receive detailed analysis of your style, voice, and comparable authors.
        </p>
      </div>

      {/* Input Section */}
      {!analysis && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Genre
            </label>
            <select
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="w-full md:w-64 px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              {genres.map(g => (
                <option key={g} value={g}>
                  {g.charAt(0).toUpperCase() + g.slice(1).replace('-', ' ')}
                </option>
              ))}
            </select>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Writing Sample
              <span className="text-gray-500 font-normal ml-2">
                (minimum 100 words, 500+ recommended)
              </span>
            </label>
            <textarea
              value={writingSample}
              onChange={(e) => setWritingSample(e.target.value)}
              placeholder="Paste your writing sample here..."
              rows={12}
              className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
            <div className="mt-1 text-sm text-gray-500">
              {writingSample.split(/\s+/).filter(w => w).length} words
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <button
            onClick={handleAnalyze}
            disabled={isAnalyzing || writingSample.trim().length < 50}
            className="w-full md:w-auto px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {isAnalyzing ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <span>✨</span>
                Analyze My Style
              </>
            )}
          </button>
        </div>
      )}

      {/* Results Section */}
      {analysis && (
        <div className="space-y-6">
          {/* Readability Metrics */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              📊 Readability Metrics
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div className={`text-3xl font-bold ${getReadabilityColor(analysis.readabilityMetrics.fleschReadingEase)}`}>
                  {analysis.readabilityMetrics.fleschReadingEase.toFixed(1)}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Reading Ease</div>
                <div className="text-xs text-gray-500">{getReadabilityLabel(analysis.readabilityMetrics.fleschReadingEase)}</div>
              </div>
              <div className="text-center p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div className="text-3xl font-bold text-gray-900 dark:text-white">
                  {analysis.readabilityMetrics.fleschKincaidGrade.toFixed(1)}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Grade Level</div>
              </div>
              <div className="text-center p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div className="text-3xl font-bold text-gray-900 dark:text-white">
                  {analysis.readabilityMetrics.avgSentenceLength.toFixed(1)}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Avg. Sentence</div>
              </div>
              <div className="text-center p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div className="text-3xl font-bold text-gray-900 dark:text-white">
                  {analysis.readabilityMetrics.wordCount}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Words</div>
              </div>
            </div>
          </div>

          {/* Voice Characteristics */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              🎭 Voice Characteristics
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(analysis.voiceCharacteristics)
                .filter(([key]) => key !== 'stylisticMarkers')
                .map(([key, value]) => (
                  <div key={key} className="p-3 border border-gray-200 dark:border-gray-600 rounded-lg">
                    <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </div>
                    <div className="text-lg font-medium text-gray-900 dark:text-white capitalize">
                      {String(value)}
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Strengths & Improvements */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <h3 className="text-lg font-semibold text-green-600 dark:text-green-400 mb-4">
                💪 Strengths
              </h3>
              <ul className="space-y-2">
                {analysis.strengths.map((strength, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-green-500 mt-0.5">✓</span>
                    <span className="text-gray-700 dark:text-gray-300">{strength}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <h3 className="text-lg font-semibold text-amber-600 dark:text-amber-400 mb-4">
                🎯 Areas to Develop
              </h3>
              <ul className="space-y-2">
                {analysis.areasForImprovement.map((area, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-amber-500 mt-0.5">→</span>
                    <span className="text-gray-700 dark:text-gray-300">{area}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Comparable Authors */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              📚 Comparable Authors
            </h3>
            <div className="grid md:grid-cols-2 gap-4">
              {analysis.comparableAuthors.map((comp, idx) => (
                <div key={idx} className="p-4 bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20 rounded-lg border border-purple-100 dark:border-purple-800">
                  <div className="font-semibold text-purple-900 dark:text-purple-200">
                    {comp.author}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {comp.reason}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Unique Elements */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              ✨ What Makes You Unique
            </h3>
            <div className="flex flex-wrap gap-2">
              {analysis.uniqueElements.map((element, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1.5 bg-gradient-to-r from-indigo-100 to-purple-100 dark:from-indigo-900/30 dark:to-purple-900/30 text-indigo-700 dark:text-indigo-300 rounded-full text-sm"
                >
                  {element}
                </span>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-4">
            <button
              onClick={() => {
                setAnalysis(null);
                setWritingSample('');
              }}
              className="px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Analyze Another Sample
            </button>
            <button
              className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              Get Growth Roadmap →
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default StyleAnalyzer;
