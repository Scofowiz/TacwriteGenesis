/**
 * Onboarding Flow - T214
 * 
 * First-time user onboarding wizard.
 */

import React, { useState } from 'react';

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  component: React.FC<StepProps>;
}

interface StepProps {
  onNext: () => void;
  onBack?: () => void;
  data: OnboardingData;
  setData: (data: Partial<OnboardingData>) => void;
}

interface OnboardingData {
  name: string;
  writingGoals: string[];
  experienceLevel: 'beginner' | 'intermediate' | 'advanced';
  primaryGenre: string;
  dailyWordGoal: number;
  aiProvider?: string;
  preferredTheme: 'light' | 'dark' | 'system';
  enableAnalytics: boolean;
}

interface OnboardingProps {
  onComplete: (data: OnboardingData) => void;
  onSkip: () => void;
}

// Step Components
const WelcomeStep: React.FC<StepProps> = ({ onNext, data, setData }) => (
  <div className="text-center max-w-lg mx-auto">
    <div className="text-6xl mb-6">✨</div>
    <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
      Welcome to TacWrite
    </h1>
    <p className="text-gray-600 dark:text-gray-400 mb-8">
      Your AI-powered writing companion. Let's get you set up for success.
    </p>
    
    <div className="mb-8">
      <label className="block text-left text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
        What should we call you?
      </label>
      <input
        type="text"
        value={data.name}
        onChange={(e) => setData({ name: e.target.value })}
        placeholder="Your name"
        className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-800 dark:text-white"
        autoFocus
      />
    </div>
    
    <button
      onClick={onNext}
      disabled={!data.name.trim()}
      className="w-full py-4 bg-purple-600 text-white font-semibold rounded-xl hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
    >
      Let's Begin →
    </button>
  </div>
);

const GoalsStep: React.FC<StepProps> = ({ onNext, onBack, data, setData }) => {
  const goals = [
    { id: 'novel', icon: '📚', label: 'Write a novel' },
    { id: 'short-stories', icon: '📝', label: 'Write short stories' },
    { id: 'blog', icon: '💻', label: 'Blog posts & articles' },
    { id: 'poetry', icon: '🌸', label: 'Poetry' },
    { id: 'screenplay', icon: '🎬', label: 'Screenwriting' },
    { id: 'journaling', icon: '📓', label: 'Personal journaling' },
    { id: 'academic', icon: '🎓', label: 'Academic writing' },
    { id: 'professional', icon: '💼', label: 'Professional/Business' },
  ];

  const toggleGoal = (goalId: string) => {
    const current = data.writingGoals || [];
    if (current.includes(goalId)) {
      setData({ writingGoals: current.filter(g => g !== goalId) });
    } else {
      setData({ writingGoals: [...current, goalId] });
    }
  };

  return (
    <div className="max-w-lg mx-auto">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2 text-center">
        What brings you to TacWrite?
      </h2>
      <p className="text-gray-600 dark:text-gray-400 mb-6 text-center">
        Select all that apply. We'll customize your experience.
      </p>
      
      <div className="grid grid-cols-2 gap-3 mb-8">
        {goals.map(goal => (
          <button
            key={goal.id}
            onClick={() => toggleGoal(goal.id)}
            className={`
              p-4 rounded-xl border-2 text-left transition-all
              ${data.writingGoals?.includes(goal.id)
                ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                : 'border-gray-200 dark:border-gray-700 hover:border-purple-300'
              }
            `}
          >
            <span className="text-2xl block mb-1">{goal.icon}</span>
            <span className="text-sm font-medium text-gray-900 dark:text-white">
              {goal.label}
            </span>
          </button>
        ))}
      </div>
      
      <div className="flex gap-3">
        <button
          onClick={onBack}
          className="flex-1 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800"
        >
          ← Back
        </button>
        <button
          onClick={onNext}
          disabled={!data.writingGoals?.length}
          className="flex-1 py-3 bg-purple-600 text-white font-semibold rounded-xl hover:bg-purple-700 disabled:opacity-50"
        >
          Continue →
        </button>
      </div>
    </div>
  );
};

const ExperienceStep: React.FC<StepProps> = ({ onNext, onBack, data, setData }) => {
  const levels = [
    { 
      id: 'beginner', 
      icon: '🌱', 
      label: 'Just Starting Out',
      description: 'New to creative writing or looking to build fundamentals'
    },
    { 
      id: 'intermediate', 
      icon: '📖', 
      label: 'Some Experience',
      description: 'Have written stories before, looking to improve'
    },
    { 
      id: 'advanced', 
      icon: '✨', 
      label: 'Experienced Writer',
      description: 'Published or professional, seeking efficiency tools'
    },
  ];

  return (
    <div className="max-w-lg mx-auto">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2 text-center">
        Your Writing Experience
      </h2>
      <p className="text-gray-600 dark:text-gray-400 mb-6 text-center">
        This helps us calibrate AI suggestions and tutorials.
      </p>
      
      <div className="space-y-3 mb-8">
        {levels.map(level => (
          <button
            key={level.id}
            onClick={() => setData({ experienceLevel: level.id as OnboardingData['experienceLevel'] })}
            className={`
              w-full p-4 rounded-xl border-2 text-left transition-all flex items-start gap-4
              ${data.experienceLevel === level.id
                ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                : 'border-gray-200 dark:border-gray-700 hover:border-purple-300'
              }
            `}
          >
            <span className="text-3xl">{level.icon}</span>
            <div>
              <div className="font-medium text-gray-900 dark:text-white">{level.label}</div>
              <div className="text-sm text-gray-500 dark:text-gray-400">{level.description}</div>
            </div>
          </button>
        ))}
      </div>
      
      <div className="flex gap-3">
        <button onClick={onBack} className="flex-1 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-xl">
          ← Back
        </button>
        <button
          onClick={onNext}
          disabled={!data.experienceLevel}
          className="flex-1 py-3 bg-purple-600 text-white font-semibold rounded-xl disabled:opacity-50"
        >
          Continue →
        </button>
      </div>
    </div>
  );
};

const PreferencesStep: React.FC<StepProps> = ({ onNext, onBack, data, setData }) => (
  <div className="max-w-lg mx-auto">
    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2 text-center">
      Your Preferences
    </h2>
    <p className="text-gray-600 dark:text-gray-400 mb-6 text-center">
      Customize your writing environment.
    </p>
    
    <div className="space-y-6 mb-8">
      {/* Daily Goal */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Daily writing goal
        </label>
        <div className="flex items-center gap-4">
          <input
            type="range"
            min="100"
            max="5000"
            step="100"
            value={data.dailyWordGoal}
            onChange={(e) => setData({ dailyWordGoal: parseInt(e.target.value) })}
            className="flex-1"
          />
          <span className="w-24 text-right font-medium text-gray-900 dark:text-white">
            {data.dailyWordGoal} words
          </span>
        </div>
      </div>
      
      {/* Theme */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Appearance
        </label>
        <div className="flex gap-2">
          {[
            { id: 'light', label: '☀️ Light' },
            { id: 'dark', label: '🌙 Dark' },
            { id: 'system', label: '💻 System' },
          ].map(theme => (
            <button
              key={theme.id}
              onClick={() => setData({ preferredTheme: theme.id as OnboardingData['preferredTheme'] })}
              className={`
                flex-1 py-3 rounded-xl border-2 font-medium transition-all
                ${data.preferredTheme === theme.id
                  ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300'
                  : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300'
                }
              `}
            >
              {theme.label}
            </button>
          ))}
        </div>
      </div>
      
      {/* Analytics */}
      <label className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-800 rounded-xl cursor-pointer">
        <input
          type="checkbox"
          checked={data.enableAnalytics}
          onChange={(e) => setData({ enableAnalytics: e.target.checked })}
          className="w-5 h-5 rounded"
        />
        <div>
          <div className="font-medium text-gray-900 dark:text-white">Enable writing analytics</div>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            Track your progress, streaks, and patterns
          </div>
        </div>
      </label>
    </div>
    
    <div className="flex gap-3">
      <button onClick={onBack} className="flex-1 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-xl">
        ← Back
      </button>
      <button onClick={onNext} className="flex-1 py-3 bg-purple-600 text-white font-semibold rounded-xl">
        Continue →
      </button>
    </div>
  </div>
);

const CompleteStep: React.FC<StepProps & { onComplete: () => void }> = ({ data, onComplete }) => (
  <div className="text-center max-w-lg mx-auto">
    <div className="text-6xl mb-6">🎉</div>
    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
      You're All Set, {data.name}!
    </h2>
    <p className="text-gray-600 dark:text-gray-400 mb-8">
      Your writing journey begins now. Here's what's waiting for you:
    </p>
    
    <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-6 mb-8 text-left">
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <span className="text-green-500">✓</span>
          <span className="text-gray-700 dark:text-gray-300">AI-powered writing assistance</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-green-500">✓</span>
          <span className="text-gray-700 dark:text-gray-300">Real-time collaboration</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-green-500">✓</span>
          <span className="text-gray-700 dark:text-gray-300">Daily goal of {data.dailyWordGoal} words</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-green-500">✓</span>
          <span className="text-gray-700 dark:text-gray-300">Progress tracking & analytics</span>
        </div>
      </div>
    </div>
    
    <button
      onClick={onComplete}
      className="w-full py-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold rounded-xl hover:from-purple-700 hover:to-indigo-700 shadow-lg"
    >
      Start Writing ✨
    </button>
  </div>
);

// Main Onboarding Component
export const Onboarding: React.FC<OnboardingProps> = ({ onComplete, onSkip }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [data, setData] = useState<OnboardingData>({
    name: '',
    writingGoals: [],
    experienceLevel: 'intermediate',
    primaryGenre: '',
    dailyWordGoal: 500,
    preferredTheme: 'system',
    enableAnalytics: true
  });

  const updateData = (partial: Partial<OnboardingData>) => {
    setData(prev => ({ ...prev, ...partial }));
  };

  const steps: OnboardingStep[] = [
    { id: 'welcome', title: 'Welcome', description: 'Get started', component: WelcomeStep },
    { id: 'goals', title: 'Goals', description: 'Writing goals', component: GoalsStep },
    { id: 'experience', title: 'Experience', description: 'Your level', component: ExperienceStep },
    { id: 'preferences', title: 'Preferences', description: 'Customize', component: PreferencesStep },
  ];

  const handleComplete = () => {
    onComplete(data);
  };

  const CurrentStepComponent = currentStep < steps.length 
    ? steps[currentStep].component 
    : (props: StepProps) => <CompleteStep {...props} onComplete={handleComplete} />;

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-white dark:from-gray-900 dark:to-gray-800 flex flex-col">
      {/* Skip button */}
      <div className="absolute top-4 right-4">
        <button
          onClick={onSkip}
          className="text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
        >
          Skip for now
        </button>
      </div>

      {/* Progress */}
      <div className="pt-12 pb-8 px-6">
        <div className="max-w-lg mx-auto">
          <div className="flex items-center justify-between mb-2">
            {steps.map((step, idx) => (
              <React.Fragment key={step.id}>
                <div className={`
                  w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium
                  ${idx < currentStep 
                    ? 'bg-purple-600 text-white' 
                    : idx === currentStep 
                      ? 'bg-purple-600 text-white ring-4 ring-purple-200 dark:ring-purple-900'
                      : 'bg-gray-200 dark:bg-gray-700 text-gray-500'
                  }
                `}>
                  {idx < currentStep ? '✓' : idx + 1}
                </div>
                {idx < steps.length - 1 && (
                  <div className={`flex-1 h-1 mx-2 rounded ${
                    idx < currentStep ? 'bg-purple-600' : 'bg-gray-200 dark:bg-gray-700'
                  }`} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex items-center px-6 pb-12">
        <div className="w-full">
          <CurrentStepComponent
            data={data}
            setData={updateData}
            onNext={() => setCurrentStep(prev => prev + 1)}
            onBack={currentStep > 0 ? () => setCurrentStep(prev => prev - 1) : undefined}
          />
        </div>
      </div>
    </div>
  );
};

export default Onboarding;
