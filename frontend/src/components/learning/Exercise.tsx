/**
 * Exercise Component - T194
 * 
 * Interactive exercise component for lessons.
 */

import React, { useState } from 'react';

interface ExerciseProps {
  lessonId: string;
  onComplete: (score: number) => void;
  onBack: () => void;
}

interface ExerciseQuestion {
  id: string;
  type: 'multiple-choice' | 'fill-blank' | 'identify' | 'writing';
  question: string;
  options?: string[];
  correctAnswer?: string | string[];
  hint?: string;
}

interface ExerciseData {
  title: string;
  instructions: string;
  questions: ExerciseQuestion[];
}

// Mock exercise data - in real app, would come from backend
const MOCK_EXERCISES: Record<string, ExerciseData> = {
  default: {
    title: "Practice Exercise",
    instructions: "Complete the following questions to test your understanding.",
    questions: [
      {
        id: "q1",
        type: "multiple-choice",
        question: "Which of the following is a complete sentence?",
        options: [
          "Running through the park.",
          "The dog ran through the park.",
          "When the dog ran.",
          "Running and jumping."
        ],
        correctAnswer: "The dog ran through the park.",
        hint: "A complete sentence needs both a subject and a predicate."
      },
      {
        id: "q2",
        type: "identify",
        question: "In the sentence 'The talented writer finished her novel,' what is the simple subject?",
        options: ["The talented writer", "writer", "finished", "novel"],
        correctAnswer: "writer",
        hint: "The simple subject is just the main noun, without modifiers."
      },
      {
        id: "q3",
        type: "multiple-choice",
        question: "Which sentence uses the comma correctly?",
        options: [
          "I went to the store, and bought milk.",
          "After the movie, we went home.",
          "The dog, ran fast.",
          "She said hello, to her friend."
        ],
        correctAnswer: "After the movie, we went home.",
        hint: "Use a comma after an introductory phrase."
      },
      {
        id: "q4",
        type: "fill-blank",
        question: "She _____ (write/writes) every morning before work.",
        correctAnswer: "writes",
        hint: "Match the verb to the singular subject."
      },
      {
        id: "q5",
        type: "writing",
        question: "Rewrite this telling sentence to show instead: 'He was very angry.'",
        hint: "Use actions, dialogue, or physical descriptions instead of naming the emotion."
      }
    ]
  }
};

export const Exercise: React.FC<ExerciseProps> = ({
  lessonId,
  onComplete,
  onBack
}) => {
  const exercise = MOCK_EXERCISES[lessonId] || MOCK_EXERCISES.default;
  
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showHint, setShowHint] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<Record<string, boolean>>({});

  const question = exercise.questions[currentQuestion];
  const totalQuestions = exercise.questions.length;
  const isLastQuestion = currentQuestion === totalQuestions - 1;

  const handleAnswer = (answer: string) => {
    setAnswers(prev => ({ ...prev, [question.id]: answer }));
    setShowHint(false);
  };

  const handleNext = () => {
    if (isLastQuestion) {
      calculateResults();
    } else {
      setCurrentQuestion(prev => prev + 1);
      setShowHint(false);
    }
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(prev => prev - 1);
      setShowHint(false);
    }
  };

  const calculateResults = () => {
    let correct = 0;
    const newFeedback: Record<string, boolean> = {};

    exercise.questions.forEach(q => {
      const userAnswer = answers[q.id];
      let isCorrect = false;

      if (q.type === 'writing') {
        // Writing exercises always get credit for completion
        isCorrect = userAnswer && userAnswer.length > 20;
      } else if (q.correctAnswer) {
        if (Array.isArray(q.correctAnswer)) {
          isCorrect = q.correctAnswer.includes(userAnswer);
        } else {
          isCorrect = userAnswer?.toLowerCase() === q.correctAnswer.toLowerCase();
        }
      }

      if (isCorrect) correct++;
      newFeedback[q.id] = isCorrect;
    });

    const finalScore = Math.round((correct / totalQuestions) * 100);
    setScore(finalScore);
    setFeedback(newFeedback);
    setShowResults(true);
  };

  const handleRetry = () => {
    setAnswers({});
    setCurrentQuestion(0);
    setShowResults(false);
    setFeedback({});
  };

  const handleFinish = () => {
    onComplete(score);
  };

  // Results Screen
  if (showResults) {
    return (
      <div className="max-w-2xl mx-auto p-8">
        <div className="text-center mb-8">
          <div className={`
            inline-flex items-center justify-center w-24 h-24 rounded-full mb-4
            ${score >= 80 
              ? 'bg-green-100 text-green-600' 
              : score >= 60 
                ? 'bg-yellow-100 text-yellow-600' 
                : 'bg-red-100 text-red-600'
            }
          `}>
            <span className="text-4xl font-bold">{score}%</span>
          </div>
          
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            {score >= 80 
              ? '🎉 Excellent Work!' 
              : score >= 60 
                ? '👍 Good Effort!' 
                : '📚 Keep Practicing!'}
          </h2>
          
          <p className="text-gray-600 dark:text-gray-400">
            You got {Object.values(feedback).filter(Boolean).length} out of {totalQuestions} questions correct.
          </p>
        </div>

        {/* Question Review */}
        <div className="space-y-4 mb-8">
          {exercise.questions.map((q, idx) => (
            <div 
              key={q.id}
              className={`
                p-4 rounded-lg border
                ${feedback[q.id] 
                  ? 'border-green-200 bg-green-50 dark:bg-green-900/20 dark:border-green-800' 
                  : 'border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800'
                }
              `}
            >
              <div className="flex items-start gap-3">
                <span className={`
                  flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-sm
                  ${feedback[q.id] 
                    ? 'bg-green-500 text-white' 
                    : 'bg-red-500 text-white'
                  }
                `}>
                  {feedback[q.id] ? '✓' : '✗'}
                </span>
                
                <div className="flex-1">
                  <p className="font-medium text-gray-900 dark:text-white text-sm">
                    Question {idx + 1}: {q.question}
                  </p>
                  
                  <p className="text-sm mt-1">
                    <span className="text-gray-500 dark:text-gray-400">Your answer: </span>
                    <span className={feedback[q.id] ? 'text-green-600' : 'text-red-600'}>
                      {answers[q.id] || '(no answer)'}
                    </span>
                  </p>
                  
                  {!feedback[q.id] && q.correctAnswer && (
                    <p className="text-sm mt-1">
                      <span className="text-gray-500 dark:text-gray-400">Correct answer: </span>
                      <span className="text-green-600 font-medium">
                        {Array.isArray(q.correctAnswer) ? q.correctAnswer[0] : q.correctAnswer}
                      </span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center gap-4">
          <button
            onClick={handleRetry}
            className="px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            Try Again
          </button>
          
          <button
            onClick={handleFinish}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Continue to Lesson
          </button>
        </div>
      </div>
    );
  }

  // Exercise Questions
  return (
    <div className="max-w-2xl mx-auto p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <button
          onClick={onBack}
          className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
        >
          ← Back to Lesson
        </button>
        
        <div className="text-sm text-gray-500 dark:text-gray-400">
          Question {currentQuestion + 1} of {totalQuestions}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full mb-8 overflow-hidden">
        <div
          className="h-full bg-blue-500 rounded-full transition-all duration-300"
          style={{ width: `${((currentQuestion + 1) / totalQuestions) * 100}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
          {question.question}
        </h3>

        {/* Multiple Choice */}
        {(question.type === 'multiple-choice' || question.type === 'identify') && question.options && (
          <div className="space-y-3">
            {question.options.map((option, idx) => (
              <button
                key={idx}
                onClick={() => handleAnswer(option)}
                className={`
                  w-full p-4 text-left rounded-lg border transition-colors
                  ${answers[question.id] === option
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30'
                    : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                  }
                `}
              >
                <span className="text-gray-900 dark:text-white">{option}</span>
              </button>
            ))}
          </div>
        )}

        {/* Fill in the Blank */}
        {question.type === 'fill-blank' && (
          <input
            type="text"
            value={answers[question.id] || ''}
            onChange={(e) => handleAnswer(e.target.value)}
            placeholder="Type your answer..."
            className="w-full p-4 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        )}

        {/* Writing Response */}
        {question.type === 'writing' && (
          <textarea
            value={answers[question.id] || ''}
            onChange={(e) => handleAnswer(e.target.value)}
            placeholder="Write your response here..."
            rows={5}
            className="w-full p-4 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        )}

        {/* Hint */}
        {question.hint && (
          <div className="mt-4">
            {showHint ? (
              <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                <p className="text-sm text-yellow-800 dark:text-yellow-200">
                  💡 {question.hint}
                </p>
              </div>
            ) : (
              <button
                onClick={() => setShowHint(true)}
                className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
              >
                Need a hint?
              </button>
            )}
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex justify-between mt-8">
        <button
          onClick={handlePrevious}
          disabled={currentQuestion === 0}
          className="px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Previous
        </button>
        
        <button
          onClick={handleNext}
          disabled={!answers[question.id]}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isLastQuestion ? 'Submit' : 'Next'}
        </button>
      </div>
    </div>
  );
};

export default Exercise;
