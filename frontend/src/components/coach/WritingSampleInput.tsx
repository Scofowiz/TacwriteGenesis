/**
 * WritingSampleInput Component - T203
 * 
 * Input component for collecting writing samples for style analysis.
 */

import React, { useState, useRef } from 'react';

interface WritingSampleInputProps {
  onSubmit: (sample: string) => void;
  isLoading?: boolean;
  minWords?: number;
  maxWords?: number;
}

export const WritingSampleInput: React.FC<WritingSampleInputProps> = ({
  onSubmit,
  isLoading = false,
  minWords = 500,
  maxWords = 5000
}) => {
  const [text, setText] = useState('');
  const [source, setSource] = useState<'paste' | 'file' | 'document'>('paste');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
  const isValid = wordCount >= minWords && wordCount <= maxWords;
  const progress = Math.min((wordCount / minWords) * 100, 100);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);

    // Read file content
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      setText(content);
    };

    if (file.name.endsWith('.txt') || file.name.endsWith('.md')) {
      reader.readAsText(file);
    } else if (file.name.endsWith('.docx')) {
      // In production, would use mammoth.js or similar
      setText('DOCX parsing would be implemented here...');
    }
  };

  const handleSubmit = () => {
    if (isValid && !isLoading) {
      onSubmit(text);
    }
  };

  const samplePrompts = [
    "Paste a chapter from your work in progress",
    "Include dialogue to analyze character voice",
    "Mix narrative and action scenes for best results",
    "Longer samples (1000+ words) give more accurate analysis"
  ];

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
          Submit Your Writing Sample
        </h3>
        <p className="text-gray-600 dark:text-gray-400">
          Provide a sample of your writing for personalized style analysis and coaching.
        </p>
      </div>

      {/* Tips */}
      <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4 mb-6">
        <div className="flex items-start gap-3">
          <span className="text-xl">💡</span>
          <div>
            <div className="font-medium text-amber-800 dark:text-amber-200 mb-2">
              Tips for Best Results
            </div>
            <ul className="text-sm text-amber-700 dark:text-amber-300 space-y-1">
              {samplePrompts.map((tip, idx) => (
                <li key={idx} className="flex items-center gap-2">
                  <span className="w-1 h-1 bg-amber-500 rounded-full" />
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Source Selection */}
      <div className="flex gap-2 mb-4">
        {[
          { value: 'paste', label: '📝 Paste Text', icon: '📝' },
          { value: 'file', label: '📄 Upload File', icon: '📄' },
          { value: 'document', label: '📚 From Document', icon: '📚' }
        ].map(option => (
          <button
            key={option.value}
            onClick={() => setSource(option.value as typeof source)}
            className={`
              flex-1 px-4 py-2 rounded-lg font-medium text-sm transition-all
              ${source === option.value
                ? 'bg-purple-600 text-white shadow-md'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }
            `}
          >
            {option.label}
          </button>
        ))}
      </div>

      {/* Input Area */}
      {source === 'paste' && (
        <div className="relative">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste your writing sample here...

Include a mix of narrative, dialogue, and description for the most comprehensive analysis."
            className="w-full h-80 p-4 border border-gray-300 dark:border-gray-600 rounded-xl resize-none focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-800 dark:text-white placeholder-gray-400"
            disabled={isLoading}
          />
        </div>
      )}

      {source === 'file' && (
        <div
          onClick={() => fileInputRef.current?.click()}
          className={`
            border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all
            ${selectedFile
              ? 'border-green-300 bg-green-50 dark:bg-green-900/20'
              : 'border-gray-300 dark:border-gray-600 hover:border-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20'
            }
          `}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,.docx"
            onChange={handleFileSelect}
            className="hidden"
          />
          
          {selectedFile ? (
            <div>
              <div className="text-4xl mb-3">📄</div>
              <div className="font-medium text-gray-900 dark:text-white mb-1">
                {selectedFile.name}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                {wordCount} words loaded
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedFile(null);
                  setText('');
                }}
                className="mt-3 text-sm text-red-500 hover:text-red-600"
              >
                Remove file
              </button>
            </div>
          ) : (
            <div>
              <div className="text-4xl mb-3">📁</div>
              <div className="font-medium text-gray-900 dark:text-white mb-1">
                Drop a file here or click to upload
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                Supports .txt, .md, .docx
              </div>
            </div>
          )}
        </div>
      )}

      {source === 'document' && (
        <div className="border border-gray-300 dark:border-gray-600 rounded-xl p-6">
          <div className="text-center mb-6">
            <div className="text-4xl mb-3">📚</div>
            <div className="font-medium text-gray-900 dark:text-white">
              Select from Your Documents
            </div>
          </div>
          
          {/* Document list placeholder */}
          <div className="space-y-2">
            {['Chapter 1 - The Beginning', 'Chapter 5 - The Confrontation', 'Short Story Draft'].map((doc, idx) => (
              <button
                key={idx}
                onClick={() => setText(`Sample text from ${doc}...`)}
                className="w-full text-left px-4 py-3 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="text-gray-400">📝</span>
                  <div>
                    <div className="font-medium text-gray-900 dark:text-white text-sm">{doc}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">2,500 words</div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Word Count Progress */}
      <div className="mt-4 mb-6">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className={`
            ${wordCount < minWords ? 'text-gray-500 dark:text-gray-400' : 'text-green-600 dark:text-green-400'}
          `}>
            {wordCount.toLocaleString()} words
          </span>
          <span className="text-gray-400">
            {minWords.toLocaleString()} - {maxWords.toLocaleString()} recommended
          </span>
        </div>
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all ${
              wordCount >= minWords
                ? 'bg-green-500'
                : wordCount >= minWords * 0.5
                  ? 'bg-yellow-500'
                  : 'bg-purple-500'
            }`}
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>
        {wordCount < minWords && (
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Add {minWords - wordCount} more words for analysis
          </div>
        )}
        {wordCount > maxWords && (
          <div className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">
            Consider trimming to {maxWords.toLocaleString()} words for optimal analysis
          </div>
        )}
      </div>

      {/* Submit Button */}
      <button
        onClick={handleSubmit}
        disabled={!isValid || isLoading}
        className={`
          w-full py-4 rounded-xl font-semibold text-lg transition-all
          ${isValid && !isLoading
            ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:from-purple-700 hover:to-indigo-700 shadow-lg hover:shadow-xl'
            : 'bg-gray-200 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed'
          }
        `}
      >
        {isLoading ? (
          <div className="flex items-center justify-center gap-2">
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            Analyzing Your Style...
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2">
            <span>✨</span>
            Analyze My Writing Style
          </div>
        )}
      </button>

      {/* Privacy Note */}
      <p className="text-center text-xs text-gray-500 dark:text-gray-400 mt-4">
        🔒 Your writing is encrypted and never shared. Analysis is private to your account.
      </p>
    </div>
  );
};

export default WritingSampleInput;
