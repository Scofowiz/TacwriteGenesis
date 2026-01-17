/**
 * GrowthRoadmap Component - T201
 * 
 * Personalized writing career growth roadmap with milestones and goals.
 */

import React, { useState } from 'react';

interface Milestone {
  id: string;
  title: string;
  description: string;
  status: 'completed' | 'current' | 'upcoming' | 'locked';
  dueDate?: string;
  tasks: {
    id: string;
    title: string;
    completed: boolean;
  }[];
  resources?: string[];
}

interface Phase {
  id: string;
  name: string;
  icon: string;
  description: string;
  milestones: Milestone[];
}

export const GrowthRoadmap: React.FC = () => {
  const [expandedMilestone, setExpandedMilestone] = useState<string | null>(null);

  const phases: Phase[] = [
    {
      id: 'foundation',
      name: 'Foundation',
      icon: '🏗️',
      description: 'Build your writing fundamentals',
      milestones: [
        {
          id: 'craft-basics',
          title: 'Master Craft Basics',
          description: 'Complete foundational writing courses and establish daily practice',
          status: 'completed',
          tasks: [
            { id: 't1', title: 'Complete grammar refresher module', completed: true },
            { id: 't2', title: 'Finish POV workshop', completed: true },
            { id: 't3', title: 'Establish 500 words/day habit', completed: true },
          ],
        },
        {
          id: 'first-draft',
          title: 'Complete First Draft',
          description: 'Finish your first complete manuscript draft',
          status: 'completed',
          tasks: [
            { id: 't4', title: 'Outline complete story arc', completed: true },
            { id: 't5', title: 'Write 60,000+ words', completed: true },
            { id: 't6', title: 'Complete "The End" on first draft', completed: true },
          ],
        },
      ],
    },
    {
      id: 'refinement',
      name: 'Refinement',
      icon: '✨',
      description: 'Develop your unique voice and polish your work',
      milestones: [
        {
          id: 'voice-development',
          title: 'Develop Unique Voice',
          description: 'Identify and strengthen your distinctive writing style',
          status: 'current',
          dueDate: '2 weeks',
          tasks: [
            { id: 't7', title: 'Complete style analysis session', completed: true },
            { id: 't8', title: 'Identify signature techniques', completed: false },
            { id: 't9', title: 'Practice voice consistency exercises', completed: false },
          ],
          resources: ['Voice Workshop Series', 'Style Guide Templates'],
        },
        {
          id: 'revision-mastery',
          title: 'Master Revision',
          description: 'Learn professional-level self-editing techniques',
          status: 'upcoming',
          dueDate: '1 month',
          tasks: [
            { id: 't10', title: 'Complete developmental edit pass', completed: false },
            { id: 't11', title: 'Perform line-edit revision', completed: false },
            { id: 't12', title: 'Final polish and proofread', completed: false },
          ],
        },
      ],
    },
    {
      id: 'publication',
      name: 'Publication',
      icon: '📚',
      description: 'Prepare for and achieve publication',
      milestones: [
        {
          id: 'query-ready',
          title: 'Query-Ready Manuscript',
          description: 'Prepare professional submission materials',
          status: 'upcoming',
          tasks: [
            { id: 't13', title: 'Polish query letter', completed: false },
            { id: 't14', title: 'Write compelling synopsis', completed: false },
            { id: 't15', title: 'Research target agents/publishers', completed: false },
          ],
        },
        {
          id: 'first-publication',
          title: 'First Publication',
          description: 'Achieve your first publication milestone',
          status: 'locked',
          tasks: [
            { id: 't16', title: 'Secure representation or acceptance', completed: false },
            { id: 't17', title: 'Complete editorial process', completed: false },
            { id: 't18', title: 'Launch day celebration! 🎉', completed: false },
          ],
        },
      ],
    },
    {
      id: 'career',
      name: 'Career Growth',
      icon: '🚀',
      description: 'Build a sustainable writing career',
      milestones: [
        {
          id: 'author-platform',
          title: 'Build Author Platform',
          description: 'Establish your author presence and reader base',
          status: 'locked',
          tasks: [
            { id: 't19', title: 'Launch author website', completed: false },
            { id: 't20', title: 'Grow newsletter to 1,000 subscribers', completed: false },
            { id: 't21', title: 'Establish social media presence', completed: false },
          ],
        },
        {
          id: 'sustainable-income',
          title: 'Sustainable Writing Income',
          description: 'Generate consistent income from your writing',
          status: 'locked',
          tasks: [
            { id: 't22', title: 'Multiple published works', completed: false },
            { id: 't23', title: 'Diversified income streams', completed: false },
            { id: 't24', title: 'Full-time writing feasibility', completed: false },
          ],
        },
      ],
    },
  ];

  const getStatusColor = (status: Milestone['status']) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 dark:bg-green-900/30 border-green-300 dark:border-green-700';
      case 'current':
        return 'bg-purple-100 dark:bg-purple-900/30 border-purple-300 dark:border-purple-700 ring-2 ring-purple-400';
      case 'upcoming':
        return 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800';
      case 'locked':
        return 'bg-gray-100 dark:bg-gray-800 border-gray-200 dark:border-gray-700 opacity-60';
    }
  };

  const getStatusBadge = (status: Milestone['status']) => {
    switch (status) {
      case 'completed':
        return <span className="px-2 py-0.5 bg-green-500 text-white text-xs font-medium rounded-full">✓ Complete</span>;
      case 'current':
        return <span className="px-2 py-0.5 bg-purple-500 text-white text-xs font-medium rounded-full animate-pulse">In Progress</span>;
      case 'upcoming':
        return <span className="px-2 py-0.5 bg-blue-500 text-white text-xs font-medium rounded-full">Up Next</span>;
      case 'locked':
        return <span className="px-2 py-0.5 bg-gray-400 text-white text-xs font-medium rounded-full">🔒 Locked</span>;
    }
  };

  const totalTasks = phases.flatMap(p => p.milestones).flatMap(m => m.tasks).length;
  const completedTasks = phases.flatMap(p => p.milestones).flatMap(m => m.tasks).filter(t => t.completed).length;
  const progressPercent = Math.round((completedTasks / totalTasks) * 100);

  return (
    <div className="max-w-5xl mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          🗺️ Your Growth Roadmap
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Your personalized path to writing success.
        </p>
      </div>

      {/* Overall Progress */}
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-xl p-6 mb-8 text-white">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="text-lg font-semibold">Overall Progress</div>
            <div className="text-purple-200 text-sm">{completedTasks} of {totalTasks} tasks completed</div>
          </div>
          <div className="text-4xl font-bold">{progressPercent}%</div>
        </div>
        <div className="w-full bg-purple-400/30 rounded-full h-3">
          <div 
            className="bg-white rounded-full h-3 transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Phases */}
      <div className="space-y-8">
        {phases.map((phase, phaseIdx) => (
          <div key={phase.id}>
            {/* Phase Header */}
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-xl">
                {phase.icon}
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Phase {phaseIdx + 1}: {phase.name}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{phase.description}</p>
              </div>
            </div>

            {/* Milestones */}
            <div className="ml-5 pl-5 border-l-2 border-gray-200 dark:border-gray-700 space-y-4">
              {phase.milestones.map((milestone, mIdx) => (
                <div
                  key={milestone.id}
                  className={`
                    relative rounded-xl border p-5 transition-all cursor-pointer
                    ${getStatusColor(milestone.status)}
                    ${expandedMilestone === milestone.id ? 'shadow-lg' : 'shadow-sm'}
                  `}
                  onClick={() => setExpandedMilestone(
                    expandedMilestone === milestone.id ? null : milestone.id
                  )}
                >
                  {/* Connection dot */}
                  <div className={`
                    absolute -left-[27px] w-4 h-4 rounded-full border-2 border-white dark:border-gray-900
                    ${milestone.status === 'completed' ? 'bg-green-500' :
                      milestone.status === 'current' ? 'bg-purple-500' :
                      milestone.status === 'upcoming' ? 'bg-blue-400' : 'bg-gray-400'}
                  `} />

                  {/* Milestone Header */}
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold text-gray-900 dark:text-white">
                          {milestone.title}
                        </h4>
                        {getStatusBadge(milestone.status)}
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {milestone.description}
                      </p>
                      {milestone.dueDate && (
                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          Target: {milestone.dueDate}
                        </div>
                      )}
                    </div>
                    <button className="text-gray-400 hover:text-gray-600 p-1">
                      {expandedMilestone === milestone.id ? '▲' : '▼'}
                    </button>
                  </div>

                  {/* Task Progress Bar */}
                  <div className="mb-2">
                    <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                      <span>Tasks</span>
                      <span>{milestone.tasks.filter(t => t.completed).length}/{milestone.tasks.length}</span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-1.5">
                      <div
                        className={`h-1.5 rounded-full ${
                          milestone.status === 'completed' ? 'bg-green-500' :
                          milestone.status === 'current' ? 'bg-purple-500' :
                          'bg-blue-400'
                        }`}
                        style={{ 
                          width: `${(milestone.tasks.filter(t => t.completed).length / milestone.tasks.length) * 100}%` 
                        }}
                      />
                    </div>
                  </div>

                  {/* Expanded Content */}
                  {expandedMilestone === milestone.id && (
                    <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-600">
                      <div className="space-y-2 mb-4">
                        {milestone.tasks.map(task => (
                          <div
                            key={task.id}
                            className="flex items-center gap-3 text-sm"
                          >
                            <div className={`
                              w-5 h-5 rounded flex items-center justify-center
                              ${task.completed 
                                ? 'bg-green-500 text-white' 
                                : 'border-2 border-gray-300 dark:border-gray-500'
                              }
                            `}>
                              {task.completed && '✓'}
                            </div>
                            <span className={task.completed ? 'text-gray-500 line-through' : 'text-gray-700 dark:text-gray-300'}>
                              {task.title}
                            </span>
                          </div>
                        ))}
                      </div>

                      {milestone.resources && milestone.resources.length > 0 && (
                        <div>
                          <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
                            Helpful Resources
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {milestone.resources.map((resource, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 text-xs rounded-full cursor-pointer hover:bg-purple-200 dark:hover:bg-purple-800/50"
                              >
                                📚 {resource}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {milestone.status === 'current' && (
                        <button className="mt-4 w-full py-2 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors">
                          Continue Working →
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Motivation Footer */}
      <div className="mt-12 text-center p-6 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-xl border border-amber-200 dark:border-amber-800">
        <div className="text-3xl mb-2">✨</div>
        <p className="text-gray-700 dark:text-gray-300 font-medium">
          "Every writer you admire started exactly where you are now. Keep going!"
        </p>
      </div>
    </div>
  );
};

export default GrowthRoadmap;
