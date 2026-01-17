/**
 * Focus Mode Component - T212
 * 
 * Distraction-free writing mode with minimal UI.
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';

interface FocusModeProps {
  children: React.ReactNode;
  isActive: boolean;
  onToggle: () => void;
  wordCount?: number;
  sessionGoal?: number;
  onSessionComplete?: () => void;
}

interface FocusSettings {
  hideUI: boolean;
  highlightCurrentLine: boolean;
  typewriterMode: boolean;
  ambientSounds: boolean;
  pomodoroTimer: boolean;
  pomodoroMinutes: number;
  showWordCount: boolean;
  showProgress: boolean;
}

export const FocusMode: React.FC<FocusModeProps> = ({
  children,
  isActive,
  onToggle,
  wordCount = 0,
  sessionGoal = 500,
  onSessionComplete
}) => {
  const [settings, setSettings] = useState<FocusSettings>({
    hideUI: true,
    highlightCurrentLine: true,
    typewriterMode: false,
    ambientSounds: false,
    pomodoroTimer: false,
    pomodoroMinutes: 25,
    showWordCount: true,
    showProgress: true
  });

  const [showControls, setShowControls] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [sessionStartWords, setSessionStartWords] = useState(0);
  const [timerActive, setTimerActive] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [ambientSound, setAmbientSound] = useState<'rain' | 'cafe' | 'nature' | 'none'>('none');
  const controlsTimeoutRef = useRef<NodeJS.Timeout>();

  // Session words written
  const sessionWords = wordCount - sessionStartWords;
  const progress = Math.min((sessionWords / sessionGoal) * 100, 100);

  // Start session tracking when focus mode activates
  useEffect(() => {
    if (isActive) {
      setSessionStartWords(wordCount);
      if (settings.pomodoroTimer) {
        setTimerSeconds(settings.pomodoroMinutes * 60);
        setTimerActive(true);
      }
    } else {
      setTimerActive(false);
    }
  }, [isActive]);

  // Pomodoro timer
  useEffect(() => {
    if (!timerActive || timerSeconds <= 0) return;

    const interval = setInterval(() => {
      setTimerSeconds(prev => {
        if (prev <= 1) {
          setTimerActive(false);
          // Timer complete notification
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('Focus Session Complete!', {
              body: `Great work! You wrote ${sessionWords} words.`
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timerActive, sessionWords]);

  // Check session goal
  useEffect(() => {
    if (isActive && sessionWords >= sessionGoal && onSessionComplete) {
      onSessionComplete();
    }
  }, [sessionWords, sessionGoal, isActive, onSessionComplete]);

  // Mouse movement to show controls
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    // Show controls when mouse near top or edges
    const isNearTop = e.clientY < 60;
    const isNearEdge = e.clientX < 60 || e.clientX > window.innerWidth - 60;
    
    if (isNearTop || isNearEdge) {
      setShowControls(true);
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 3000);
    }
  }, []);

  // Escape to exit
  useEffect(() => {
    if (!isActive) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onToggle();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive, onToggle]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!isActive) {
    return <>{children}</>;
  }

  return (
    <div 
      className="fixed inset-0 bg-stone-50 dark:bg-stone-900 z-50"
      onMouseMove={handleMouseMove}
    >
      {/* Ambient Sound Indicator */}
      {settings.ambientSounds && ambientSound !== 'none' && (
        <div className="fixed top-4 left-4 z-50 opacity-30 text-2xl">
          {ambientSound === 'rain' ? '🌧️' : ambientSound === 'cafe' ? '☕' : '🌿'}
        </div>
      )}

      {/* Top Controls - fade in on mouse near top */}
      <div 
        className={`
          fixed top-0 left-0 right-0 h-12 
          flex items-center justify-between px-6
          bg-gradient-to-b from-stone-900/20 to-transparent
          transition-opacity duration-300
          ${showControls ? 'opacity-100' : 'opacity-0'}
        `}
      >
        <div className="flex items-center gap-4">
          {/* Timer */}
          {settings.pomodoroTimer && (
            <div className="flex items-center gap-2 text-white/80">
              <span className="text-xl">⏱️</span>
              <span className="font-mono text-lg">
                {formatTime(timerSeconds)}
              </span>
              <button
                onClick={() => setTimerActive(!timerActive)}
                className="px-2 py-1 bg-white/20 rounded hover:bg-white/30"
              >
                {timerActive ? '⏸' : '▶'}
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-4">
          {/* Settings */}
          <button
            onClick={() => setShowSettings(true)}
            className="p-2 text-white/70 hover:text-white"
          >
            ⚙️
          </button>
          
          {/* Exit */}
          <button
            onClick={onToggle}
            className="px-3 py-1.5 bg-white/20 text-white rounded-lg hover:bg-white/30 text-sm"
          >
            Exit Focus Mode
          </button>
        </div>
      </div>

      {/* Writing Area with typewriter scroll effect */}
      <div 
        className={`
          h-full overflow-auto
          ${settings.typewriterMode ? 'typewriter-mode' : ''}
          ${settings.highlightCurrentLine ? 'highlight-line' : ''}
        `}
        style={{
          paddingTop: '15vh',
          paddingBottom: '40vh'
        }}
      >
        <div className="max-w-2xl mx-auto px-6">
          {children}
        </div>
      </div>

      {/* Bottom Stats - subtle */}
      <div 
        className={`
          fixed bottom-0 left-0 right-0 
          flex items-center justify-center gap-8 py-4
          bg-gradient-to-t from-stone-900/10 to-transparent
          transition-opacity duration-300
          ${showControls ? 'opacity-100' : 'opacity-0 hover:opacity-50'}
        `}
      >
        {/* Session Progress */}
        {settings.showProgress && (
          <div className="flex items-center gap-3">
            <div className="w-32 h-1.5 bg-stone-300 dark:bg-stone-700 rounded-full overflow-hidden">
              <div 
                className="h-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="text-xs text-stone-500 dark:text-stone-500">
              {sessionWords} / {sessionGoal}
            </span>
          </div>
        )}

        {/* Word Count */}
        {settings.showWordCount && (
          <div className="text-sm text-stone-400 dark:text-stone-500">
            {wordCount.toLocaleString()} words
          </div>
        )}
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={() => setShowSettings(false)}
        >
          <div 
            className="bg-white dark:bg-stone-800 rounded-2xl p-6 w-96 shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-stone-900 dark:text-white mb-4">
              Focus Mode Settings
            </h3>

            <div className="space-y-4">
              {/* Typewriter Mode */}
              <label className="flex items-center justify-between">
                <div>
                  <div className="text-stone-900 dark:text-white">Typewriter Mode</div>
                  <div className="text-xs text-stone-500">Keep current line centered</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.typewriterMode}
                  onChange={e => setSettings(prev => ({ ...prev, typewriterMode: e.target.checked }))}
                  className="w-5 h-5 rounded"
                />
              </label>

              {/* Highlight Line */}
              <label className="flex items-center justify-between">
                <div>
                  <div className="text-stone-900 dark:text-white">Highlight Current Line</div>
                  <div className="text-xs text-stone-500">Subtle highlight on active line</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.highlightCurrentLine}
                  onChange={e => setSettings(prev => ({ ...prev, highlightCurrentLine: e.target.checked }))}
                  className="w-5 h-5 rounded"
                />
              </label>

              {/* Pomodoro */}
              <label className="flex items-center justify-between">
                <div>
                  <div className="text-stone-900 dark:text-white">Pomodoro Timer</div>
                  <div className="text-xs text-stone-500">{settings.pomodoroMinutes} minute sessions</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.pomodoroTimer}
                  onChange={e => setSettings(prev => ({ ...prev, pomodoroTimer: e.target.checked }))}
                  className="w-5 h-5 rounded"
                />
              </label>

              {settings.pomodoroTimer && (
                <div className="pl-4">
                  <input
                    type="range"
                    min="5"
                    max="60"
                    step="5"
                    value={settings.pomodoroMinutes}
                    onChange={e => setSettings(prev => ({ ...prev, pomodoroMinutes: parseInt(e.target.value) }))}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-stone-500">
                    <span>5 min</span>
                    <span>60 min</span>
                  </div>
                </div>
              )}

              {/* Ambient Sounds */}
              <div>
                <div className="text-stone-900 dark:text-white mb-2">Ambient Sound</div>
                <div className="flex gap-2">
                  {[
                    { id: 'none', label: '🔇', name: 'Off' },
                    { id: 'rain', label: '🌧️', name: 'Rain' },
                    { id: 'cafe', label: '☕', name: 'Café' },
                    { id: 'nature', label: '🌿', name: 'Nature' }
                  ].map(sound => (
                    <button
                      key={sound.id}
                      onClick={() => {
                        setAmbientSound(sound.id as typeof ambientSound);
                        setSettings(prev => ({ ...prev, ambientSounds: sound.id !== 'none' }));
                      }}
                      className={`
                        flex-1 py-2 rounded-lg text-center transition-colors
                        ${ambientSound === sound.id 
                          ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300'
                          : 'bg-stone-100 dark:bg-stone-700 text-stone-600 dark:text-stone-300'
                        }
                      `}
                    >
                      <div className="text-xl">{sound.label}</div>
                      <div className="text-xs">{sound.name}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Show Stats */}
              <label className="flex items-center justify-between">
                <div className="text-stone-900 dark:text-white">Show Word Count</div>
                <input
                  type="checkbox"
                  checked={settings.showWordCount}
                  onChange={e => setSettings(prev => ({ ...prev, showWordCount: e.target.checked }))}
                  className="w-5 h-5 rounded"
                />
              </label>

              <label className="flex items-center justify-between">
                <div className="text-stone-900 dark:text-white">Show Progress</div>
                <input
                  type="checkbox"
                  checked={settings.showProgress}
                  onChange={e => setSettings(prev => ({ ...prev, showProgress: e.target.checked }))}
                  className="w-5 h-5 rounded"
                />
              </label>
            </div>

            <button
              onClick={() => setShowSettings(false)}
              className="mt-6 w-full py-2.5 bg-stone-900 dark:bg-white text-white dark:text-stone-900 font-medium rounded-lg"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* CSS for special modes */}
      <style>{`
        .typewriter-mode .ProseMirror {
          padding-bottom: 50vh;
        }
        .typewriter-mode .ProseMirror p:focus,
        .typewriter-mode .ProseMirror [contenteditable="true"]:focus {
          scroll-margin-top: 50vh;
        }
        .highlight-line .ProseMirror p.has-focus,
        .highlight-line .ProseMirror .is-editor-focused .ProseMirror-selectednode {
          background: rgba(0, 0, 0, 0.02);
          border-radius: 4px;
          margin: 0 -8px;
          padding: 0 8px;
        }
        .dark .highlight-line .ProseMirror p.has-focus {
          background: rgba(255, 255, 255, 0.02);
        }
      `}</style>
    </div>
  );
};

export default FocusMode;
