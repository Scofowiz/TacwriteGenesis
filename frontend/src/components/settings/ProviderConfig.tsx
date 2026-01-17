/**
 * Provider Configuration UI (T094)
 * 
 * Allows users to configure AI providers with their own API keys (BYoK).
 * Supports OpenAI, Anthropic, and Ollama (local) providers.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { storeKey, retrieveKey, deleteKey, listProviders, hasKey } from '@/services/ai/key-vault';
import { providerManager } from '@/services/ai/provider-manager';
import type { ProviderType, ProviderConfig } from '@/services/ai/provider-interface';

interface ProviderStatus {
  type: ProviderType;
  configured: boolean;
  healthy: boolean;
  lastChecked?: Date;
}

interface ProviderFormData {
  type: ProviderType;
  apiKey: string;
  baseUrl?: string;
  modelId?: string;
}

const DEFAULT_MODELS: Record<ProviderType, string[]> = {
  openai: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'],
  anthropic: ['claude-3-5-sonnet-20241022', 'claude-3-5-haiku-20241022', 'claude-3-opus-20240229'],
  local: ['llama3.2', 'llama3.1', 'mistral', 'codellama', 'phi3'],
};

const PROVIDER_INFO: Record<ProviderType, { name: string; description: string; docsUrl: string }> = {
  openai: {
    name: 'OpenAI',
    description: 'GPT-4, GPT-4o, and GPT-3.5 models',
    docsUrl: 'https://platform.openai.com/api-keys',
  },
  anthropic: {
    name: 'Anthropic',
    description: 'Claude 3.5 Sonnet, Opus, and Haiku models',
    docsUrl: 'https://console.anthropic.com/settings/keys',
  },
  local: {
    name: 'Ollama (Local)',
    description: 'Run models locally with Ollama',
    docsUrl: 'https://ollama.ai/download',
  },
};

export function ProviderConfig(): React.ReactElement {
  const [providers, setProviders] = useState<ProviderStatus[]>([]);
  const [editingProvider, setEditingProvider] = useState<ProviderType | null>(null);
  const [formData, setFormData] = useState<ProviderFormData>({
    type: 'openai',
    apiKey: '',
    baseUrl: '',
    modelId: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);

  // Load provider status
  const loadProviderStatus = useCallback(async () => {
    const configuredProviders = await listProviders();
    
    const statusList: ProviderStatus[] = await Promise.all(
      (['openai', 'anthropic', 'local'] as ProviderType[]).map(async (type) => {
        const configured = configuredProviders.includes(type);
        let healthy = false;
        
        if (configured) {
          const provider = providerManager.getProvider(type);
          if (provider) {
            healthy = provider.getHealthStatus().healthy;
          }
        }
        
        return {
          type,
          configured,
          healthy,
          lastChecked: new Date(),
        };
      })
    );
    
    setProviders(statusList);
  }, []);

  useEffect(() => {
    loadProviderStatus();
  }, [loadProviderStatus]);

  // Start editing a provider
  const handleEdit = async (type: ProviderType) => {
    setEditingProvider(type);
    setError(null);
    setTestResult(null);
    
    // Try to load existing config
    const existingKey = await retrieveKey(type);
    
    setFormData({
      type,
      apiKey: existingKey || '',
      baseUrl: type === 'local' ? 'http://localhost:11434' : '',
      modelId: DEFAULT_MODELS[type][0],
    });
  };

  // Cancel editing
  const handleCancel = () => {
    setEditingProvider(null);
    setFormData({
      type: 'openai',
      apiKey: '',
      baseUrl: '',
      modelId: '',
    });
    setError(null);
    setTestResult(null);
  };

  // Save provider configuration
  const handleSave = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Store the API key securely
      if (formData.apiKey) {
        await storeKey(formData.type, formData.apiKey);
      }
      
      // Register with provider manager
      const config: ProviderConfig = {
        type: formData.type,
        apiKey: formData.apiKey,
        baseUrl: formData.baseUrl,
        defaultModel: formData.modelId,
      };
      
      await providerManager.registerProvider(config);
      
      // Reload status
      await loadProviderStatus();
      
      // Close form
      setEditingProvider(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save configuration');
    } finally {
      setIsLoading(false);
    }
  };

  // Test provider connection
  const handleTest = async () => {
    setIsLoading(true);
    setError(null);
    setTestResult(null);
    
    try {
      // Create temporary config for testing
      const config: ProviderConfig = {
        type: formData.type,
        apiKey: formData.apiKey,
        baseUrl: formData.baseUrl,
        defaultModel: formData.modelId,
      };
      
      // Register temporarily and test
      await providerManager.registerProvider(config);
      const provider = providerManager.getProvider(formData.type);
      
      if (!provider) {
        throw new Error('Failed to create provider');
      }
      
      // Quick health check with test completion
      const testResponse = await provider.complete('Hello', {
        maxTokens: 10,
        temperature: 0.1,
      });
      
      if (testResponse) {
        setTestResult('success');
      } else {
        throw new Error('No response from provider');
      }
    } catch (err) {
      setTestResult('error');
      setError(err instanceof Error ? err.message : 'Connection test failed');
    } finally {
      setIsLoading(false);
    }
  };

  // Remove provider configuration
  const handleRemove = async (type: ProviderType) => {
    if (!confirm(`Remove ${PROVIDER_INFO[type].name} configuration? Your API key will be deleted.`)) {
      return;
    }
    
    setIsLoading(true);
    
    try {
      await deleteKey(type);
      providerManager.unregisterProvider(type);
      await loadProviderStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove configuration');
    } finally {
      setIsLoading(false);
    }
  };

  // Render provider card
  const renderProviderCard = (status: ProviderStatus) => {
    const info = PROVIDER_INFO[status.type];
    
    return (
      <div
        key={status.type}
        className="rounded-lg border border-gray-200 dark:border-gray-700 p-4 hover:border-blue-300 dark:hover:border-blue-600 transition-colors"
      >
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                {info.name}
              </h3>
              {status.configured && (
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                    status.healthy
                      ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                      : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                  }`}
                >
                  {status.healthy ? 'Connected' : 'Configured'}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {info.description}
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            {status.configured ? (
              <>
                <button
                  onClick={() => handleEdit(status.type)}
                  className="px-3 py-1.5 text-sm text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-md transition-colors"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleRemove(status.type)}
                  className="px-3 py-1.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md transition-colors"
                >
                  Remove
                </button>
              </>
            ) : (
              <button
                onClick={() => handleEdit(status.type)}
                className="px-3 py-1.5 text-sm bg-blue-600 text-white hover:bg-blue-700 rounded-md transition-colors"
              >
                Configure
              </button>
            )}
          </div>
        </div>
        
        {status.type !== 'local' && (
          <a
            href={info.docsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center text-xs text-blue-600 dark:text-blue-400 hover:underline"
          >
            Get API Key →
          </a>
        )}
      </div>
    );
  };

  // Render configuration form
  const renderForm = () => {
    if (!editingProvider) return null;
    
    const info = PROVIDER_INFO[editingProvider];
    const isLocal = editingProvider === 'local';
    
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full mx-4 p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Configure {info.name}
          </h2>
          
          <div className="space-y-4">
            {!isLocal && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  API Key
                </label>
                <input
                  type="password"
                  value={formData.apiKey}
                  onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                  placeholder={editingProvider === 'openai' ? 'sk-...' : 'sk-ant-...'}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Your API key is stored encrypted on your device
                </p>
              </div>
            )}
            
            {isLocal && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Ollama URL
                </label>
                <input
                  type="url"
                  value={formData.baseUrl}
                  onChange={(e) => setFormData({ ...formData, baseUrl: e.target.value })}
                  placeholder="http://localhost:11434"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            )}
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Default Model
              </label>
              <select
                value={formData.modelId}
                onChange={(e) => setFormData({ ...formData, modelId: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {DEFAULT_MODELS[editingProvider].map((model) => (
                  <option key={model} value={model}>
                    {model}
                  </option>
                ))}
              </select>
            </div>
            
            {error && (
              <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
              </div>
            )}
            
            {testResult === 'success' && (
              <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md">
                <p className="text-sm text-green-600 dark:text-green-400">
                  ✓ Connection successful!
                </p>
              </div>
            )}
          </div>
          
          <div className="mt-6 flex items-center justify-between">
            <button
              onClick={handleTest}
              disabled={isLoading || (!isLocal && !formData.apiKey)}
              className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Testing...' : 'Test Connection'}
            </button>
            
            <div className="flex items-center gap-2">
              <button
                onClick={handleCancel}
                disabled={isLoading}
                className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={isLoading || (!isLocal && !formData.apiKey)}
                className="px-4 py-2 text-sm bg-blue-600 text-white hover:bg-blue-700 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          AI Providers
        </h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Configure your AI providers to enable intelligent writing assistance.
          Your API keys are encrypted and stored locally on your device.
        </p>
      </div>
      
      <div className="space-y-4">
        {providers.map(renderProviderCard)}
      </div>
      
      <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
        <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Provider Priority
        </h3>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          When multiple providers are configured, TacWrite will automatically
          fall back to the next available provider if one fails.
        </p>
        <div className="mt-2 flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
          <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">1. OpenAI</span>
          <span>→</span>
          <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">2. Anthropic</span>
          <span>→</span>
          <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">3. Ollama</span>
        </div>
      </div>
      
      {renderForm()}
    </div>
  );
}

export default ProviderConfig;
