/**
 * ProviderSettings Component - T205
 * 
 * UI for configuring AI providers and API keys.
 */

import React, { useState } from 'react';

interface Provider {
  id: string;
  name: string;
  icon: string;
  description: string;
  requiresApiKey: boolean;
  configured: boolean;
  isVerified: boolean;
  isDefault: boolean;
  models: string[];
  defaultModel?: string;
}

interface ProviderSettingsProps {
  onSave?: (provider: string, apiKey: string) => Promise<void>;
}

export const ProviderSettings: React.FC<ProviderSettingsProps> = ({ onSave }) => {
  const [providers, setProviders] = useState<Provider[]>([
    {
      id: 'openai',
      name: 'OpenAI',
      icon: '🤖',
      description: 'GPT-4o, GPT-4, GPT-3.5 Turbo, and more',
      requiresApiKey: true,
      configured: true,
      isVerified: true,
      isDefault: true,
      models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo', 'o1-preview', 'o1-mini'],
      defaultModel: 'gpt-4o-mini'
    },
    {
      id: 'anthropic',
      name: 'Anthropic',
      icon: '🧠',
      description: 'Claude 3.5 Sonnet, Claude 3 Opus, Haiku',
      requiresApiKey: true,
      configured: false,
      isVerified: false,
      isDefault: false,
      models: ['claude-3-5-sonnet-20241022', 'claude-3-opus-20240229', 'claude-3-haiku-20240307']
    },
    {
      id: 'ollama',
      name: 'Ollama (Local)',
      icon: '🦙',
      description: 'Run AI models locally on your machine',
      requiresApiKey: false,
      configured: false,
      isVerified: false,
      isDefault: false,
      models: ['llama3.2', 'llama3.1', 'mistral', 'codellama', 'phi3']
    },
    {
      id: 'google',
      name: 'Google AI',
      icon: '✨',
      description: 'Gemini 2.0 Flash, Gemini 1.5 Pro',
      requiresApiKey: true,
      configured: false,
      isVerified: false,
      isDefault: false,
      models: ['gemini-2.0-flash-exp', 'gemini-1.5-pro', 'gemini-1.5-flash']
    },
  ]);

  const [editingProvider, setEditingProvider] = useState<string | null>(null);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [baseUrlInput, setBaseUrlInput] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfigure = (providerId: string) => {
    setEditingProvider(providerId);
    setApiKeyInput('');
    setBaseUrlInput('');
    setError(null);
  };

  const handleSave = async () => {
    if (!editingProvider) return;
    
    setIsVerifying(true);
    setError(null);
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      if (onSave) {
        await onSave(editingProvider, apiKeyInput);
      }
      
      setProviders(prev => prev.map(p => 
        p.id === editingProvider 
          ? { ...p, configured: true, isVerified: true }
          : p
      ));
      
      setEditingProvider(null);
      setApiKeyInput('');
    } catch (err) {
      setError('Failed to verify API key. Please check and try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSetDefault = (providerId: string) => {
    setProviders(prev => prev.map(p => ({
      ...p,
      isDefault: p.id === providerId
    })));
  };

  const handleRemove = (providerId: string) => {
    setProviders(prev => prev.map(p =>
      p.id === providerId
        ? { ...p, configured: false, isVerified: false, isDefault: false }
        : p
    ));
  };

  const maskApiKey = (key: string) => {
    if (key.length <= 8) return '•'.repeat(key.length);
    return `${key.slice(0, 4)}${'•'.repeat(20)}${key.slice(-4)}`;
  };

  return (
    <div className="max-w-3xl mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          🔌 AI Providers
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Configure your AI providers for writing assistance. Your API keys are encrypted and stored securely.
        </p>
      </div>

      {/* Security Notice */}
      <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 mb-6">
        <div className="flex items-start gap-3">
          <span className="text-xl">🔒</span>
          <div>
            <div className="font-medium text-green-800 dark:text-green-200">
              Your keys are secure
            </div>
            <div className="text-sm text-green-700 dark:text-green-300">
              API keys are encrypted with AES-256-GCM before storage and never leave your device unencrypted.
            </div>
          </div>
        </div>
      </div>

      {/* Provider List */}
      <div className="space-y-4">
        {providers.map(provider => (
          <div
            key={provider.id}
            className={`
              bg-white dark:bg-gray-800 rounded-xl border transition-all
              ${provider.isDefault 
                ? 'border-purple-300 dark:border-purple-600 ring-2 ring-purple-100 dark:ring-purple-900/50' 
                : 'border-gray-200 dark:border-gray-700'
              }
            `}
          >
            {/* Provider Header */}
            <div className="p-5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-2xl">
                    {provider.icon}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-gray-900 dark:text-white">
                        {provider.name}
                      </h3>
                      {provider.isDefault && (
                        <span className="px-2 py-0.5 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 text-xs font-medium rounded-full">
                          Default
                        </span>
                      )}
                      {provider.configured && provider.isVerified && (
                        <span className="text-green-500">✓</span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {provider.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {provider.configured ? (
                    <>
                      {!provider.isDefault && (
                        <button
                          onClick={() => handleSetDefault(provider.id)}
                          className="px-3 py-1.5 text-sm text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400"
                        >
                          Set Default
                        </button>
                      )}
                      <button
                        onClick={() => handleConfigure(provider.id)}
                        className="px-3 py-1.5 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleRemove(provider.id)}
                        className="px-3 py-1.5 text-sm text-red-500 hover:text-red-600"
                      >
                        Remove
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => handleConfigure(provider.id)}
                      className="px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition-colors"
                    >
                      Configure
                    </button>
                  )}
                </div>
              </div>

              {/* Configured Status */}
              {provider.configured && (
                <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="text-sm">
                        <span className="text-gray-500 dark:text-gray-400">API Key: </span>
                        <span className="font-mono text-gray-700 dark:text-gray-300">
                          {maskApiKey('sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx')}
                        </span>
                      </div>
                      <div className={`
                        flex items-center gap-1 text-sm
                        ${provider.isVerified ? 'text-green-600' : 'text-yellow-600'}
                      `}>
                        <span>{provider.isVerified ? '✓' : '⚠️'}</span>
                        {provider.isVerified ? 'Verified' : 'Unverified'}
                      </div>
                    </div>

                    <select
                      value={provider.defaultModel}
                      onChange={(e) => {
                        setProviders(prev => prev.map(p =>
                          p.id === provider.id
                            ? { ...p, defaultModel: e.target.value }
                            : p
                        ));
                      }}
                      className="text-sm bg-gray-100 dark:bg-gray-700 border-0 rounded-lg px-3 py-1.5"
                    >
                      {provider.models.map(model => (
                        <option key={model} value={model}>{model}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Edit Form */}
            {editingProvider === provider.id && (
              <div className="px-5 pb-5 border-t border-gray-100 dark:border-gray-700 pt-4">
                {provider.requiresApiKey && (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      API Key
                    </label>
                    <input
                      type="password"
                      value={apiKeyInput}
                      onChange={(e) => setApiKeyInput(e.target.value)}
                      placeholder={`Enter your ${provider.name} API key`}
                      className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      Get your API key from{' '}
                      <a 
                        href={
                          provider.id === 'openai' ? 'https://platform.openai.com/api-keys' :
                          provider.id === 'anthropic' ? 'https://console.anthropic.com/' :
                          provider.id === 'google' ? 'https://aistudio.google.com/app/apikey' :
                          '#'
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-purple-600 hover:underline"
                      >
                        {provider.name}'s dashboard
                      </a>
                    </p>
                  </div>
                )}

                {provider.id === 'ollama' && (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Base URL
                    </label>
                    <input
                      type="text"
                      value={baseUrlInput}
                      onChange={(e) => setBaseUrlInput(e.target.value)}
                      placeholder="http://localhost:11434"
                      className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      Make sure Ollama is running locally. Install from{' '}
                      <a 
                        href="https://ollama.ai"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-purple-600 hover:underline"
                      >
                        ollama.ai
                      </a>
                    </p>
                  </div>
                )}

                {error && (
                  <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400 text-sm">
                    {error}
                  </div>
                )}

                <div className="flex gap-3">
                  <button
                    onClick={() => setEditingProvider(null)}
                    className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={isVerifying || (provider.requiresApiKey && !apiKeyInput)}
                    className="flex-1 py-2.5 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isVerifying ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      'Save & Verify'
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Recommendations */}
      <div className="mt-8 p-6 bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20 rounded-xl border border-purple-200 dark:border-purple-800">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
          💡 Provider Recommendations
        </h3>
        <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
          <p>
            <strong>Best for creative writing:</strong> GPT-4o or Claude 3.5 Sonnet
          </p>
          <p>
            <strong>Best for speed:</strong> GPT-4o-mini or Claude 3 Haiku
          </p>
          <p>
            <strong>Best for privacy:</strong> Ollama (runs locally, no data sent externally)
          </p>
        </div>
      </div>
    </div>
  );
};

export default ProviderSettings;
