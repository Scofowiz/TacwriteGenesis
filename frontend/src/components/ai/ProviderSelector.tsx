/**
 * ProviderSelector Component - T207
 * 
 * Dropdown component for selecting AI provider and model.
 */

import React, { useState, useRef, useEffect } from 'react';

interface Model {
  id: string;
  name: string;
  speed: 'fast' | 'medium' | 'slow';
  quality: 'high' | 'medium' | 'standard';
  costPerToken?: number;
}

interface Provider {
  id: string;
  name: string;
  icon: string;
  isConfigured: boolean;
  models: Model[];
}

interface ProviderSelectorProps {
  value?: { provider: string; model: string };
  onChange: (selection: { provider: string; model: string }) => void;
  compact?: boolean;
  showCost?: boolean;
}

export const ProviderSelector: React.FC<ProviderSelectorProps> = ({
  value,
  onChange,
  compact = false,
  showCost = true
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('openai');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const providers: Provider[] = [
    {
      id: 'openai',
      name: 'OpenAI',
      icon: '🤖',
      isConfigured: true,
      models: [
        { id: 'gpt-4o', name: 'GPT-4o', speed: 'fast', quality: 'high', costPerToken: 0.000005 },
        { id: 'gpt-4o-mini', name: 'GPT-4o Mini', speed: 'fast', quality: 'medium', costPerToken: 0.00000015 },
        { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', speed: 'medium', quality: 'high', costPerToken: 0.00001 },
        { id: 'o1-preview', name: 'o1 Preview', speed: 'slow', quality: 'high', costPerToken: 0.000015 },
        { id: 'o1-mini', name: 'o1 Mini', speed: 'medium', quality: 'high', costPerToken: 0.000003 },
      ]
    },
    {
      id: 'anthropic',
      name: 'Anthropic',
      icon: '🧠',
      isConfigured: true,
      models: [
        { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet', speed: 'fast', quality: 'high', costPerToken: 0.000003 },
        { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus', speed: 'slow', quality: 'high', costPerToken: 0.000015 },
        { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku', speed: 'fast', quality: 'standard', costPerToken: 0.00000025 },
      ]
    },
    {
      id: 'ollama',
      name: 'Ollama',
      icon: '🦙',
      isConfigured: false,
      models: [
        { id: 'llama3.2', name: 'Llama 3.2', speed: 'medium', quality: 'medium' },
        { id: 'llama3.1', name: 'Llama 3.1', speed: 'medium', quality: 'medium' },
        { id: 'mistral', name: 'Mistral', speed: 'fast', quality: 'medium' },
        { id: 'codellama', name: 'CodeLlama', speed: 'medium', quality: 'medium' },
      ]
    },
    {
      id: 'google',
      name: 'Google',
      icon: '✨',
      isConfigured: false,
      models: [
        { id: 'gemini-2.0-flash-exp', name: 'Gemini 2.0 Flash', speed: 'fast', quality: 'high', costPerToken: 0.000001 },
        { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', speed: 'medium', quality: 'high', costPerToken: 0.00000125 },
        { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', speed: 'fast', quality: 'medium', costPerToken: 0.00000015 },
      ]
    }
  ];

  const selectedProvider = providers.find(p => p.id === value?.provider);
  const selectedModel = selectedProvider?.models.find(m => m.id === value?.model);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getSpeedBadge = (speed: Model['speed']) => {
    const colors = {
      fast: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
      medium: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
      slow: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
    };
    return colors[speed];
  };

  const getQualityBadge = (quality: Model['quality']) => {
    const colors = {
      high: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
      medium: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
      standard: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-400'
    };
    return colors[quality];
  };

  const formatCost = (cost?: number) => {
    if (!cost) return 'Free';
    if (cost < 0.000001) return '<$0.001/1K';
    return `$${(cost * 1000).toFixed(3)}/1K`;
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`
          flex items-center gap-2 rounded-lg border border-gray-300 dark:border-gray-600
          bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700
          transition-colors
          ${compact ? 'px-3 py-1.5 text-sm' : 'px-4 py-2.5'}
        `}
      >
        <span className="text-lg">{selectedProvider?.icon || '🤖'}</span>
        <span className="text-gray-700 dark:text-gray-300">
          {selectedModel?.name || 'Select Model'}
        </span>
        <svg
          className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute z-50 mt-2 w-80 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          {/* Provider Tabs */}
          <div className="flex border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
            {providers.map(provider => (
              <button
                key={provider.id}
                onClick={() => setActiveTab(provider.id)}
                className={`
                  flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-medium
                  border-b-2 transition-colors whitespace-nowrap
                  ${activeTab === provider.id
                    ? 'border-purple-500 text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                  }
                  ${!provider.isConfigured ? 'opacity-50' : ''}
                `}
              >
                <span>{provider.icon}</span>
                <span className="hidden sm:inline">{provider.name}</span>
              </button>
            ))}
          </div>

          {/* Model List */}
          <div className="max-h-64 overflow-y-auto p-2">
            {(() => {
              const provider = providers.find(p => p.id === activeTab);
              if (!provider) return null;

              if (!provider.isConfigured) {
                return (
                  <div className="text-center py-6">
                    <div className="text-4xl mb-2">{provider.icon}</div>
                    <div className="text-gray-600 dark:text-gray-400 mb-3">
                      {provider.name} not configured
                    </div>
                    <a
                      href="/settings/providers"
                      className="text-purple-600 hover:text-purple-700 text-sm font-medium"
                    >
                      Add API Key →
                    </a>
                  </div>
                );
              }

              return provider.models.map(model => (
                <button
                  key={model.id}
                  onClick={() => {
                    onChange({ provider: provider.id, model: model.id });
                    setIsOpen(false);
                  }}
                  className={`
                    w-full text-left px-3 py-2.5 rounded-lg transition-colors
                    ${value?.model === model.id
                      ? 'bg-purple-100 dark:bg-purple-900/30'
                      : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                    }
                  `}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-gray-900 dark:text-white">
                      {model.name}
                    </span>
                    {value?.model === model.id && (
                      <span className="text-purple-600">✓</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-1.5 py-0.5 text-xs rounded ${getSpeedBadge(model.speed)}`}>
                      {model.speed}
                    </span>
                    <span className={`px-1.5 py-0.5 text-xs rounded ${getQualityBadge(model.quality)}`}>
                      {model.quality}
                    </span>
                    {showCost && (
                      <span className="text-xs text-gray-500 dark:text-gray-400 ml-auto">
                        {formatCost(model.costPerToken)}
                      </span>
                    )}
                  </div>
                </button>
              ));
            })()}
          </div>

          {/* Footer */}
          <div className="px-3 py-2 bg-gray-50 dark:bg-gray-750 border-t border-gray-200 dark:border-gray-700">
            <a
              href="/settings/providers"
              className="text-sm text-gray-500 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400"
            >
              ⚙️ Manage Providers
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProviderSelector;
