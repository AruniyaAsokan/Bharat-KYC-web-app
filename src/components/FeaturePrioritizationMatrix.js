import React, { useState } from 'react';
import { BarChart3, Users, Clock, DollarSign, Shield, Zap } from 'lucide-react';

const FeaturePrioritizationMatrix = () => {
  const [selectedView, setSelectedView] = useState('matrix');

  const features = [
    {
      id: 'voice-assistant',
      name: 'AI Voice Assistant',
      impact: 9,
      effort: 6,
      userValue: 9,
      techComplexity: 7,
      category: 'Accessibility',
      description: 'Voice-guided KYC process for low-literacy users',
      estimatedDays: 15,
      dependencies: ['Speech API', 'Multi-language TTS']
    },
    {
      id: 'offline-sync',
      name: 'Offline Data Sync',
      impact: 8,
      effort: 8,
      userValue: 9,
      techComplexity: 8,
      category: 'Core',
      description: 'Complete offline functionality with smart sync',
      estimatedDays: 20,
      dependencies: ['IndexedDB', 'Background Sync']
    },
    {
      id: 'smart-document-guidance',
      name: 'AI Document Guidance',
      impact: 8,
      effort: 5,
      userValue: 8,
      techComplexity: 6,
      category: 'AI/ML',
      description: 'Real-time document capture guidance using AI',
      estimatedDays: 12,
      dependencies: ['Computer Vision API', 'ML Models']
    },
    {
      id: 'progressive-web-app',
      name: 'PWA Optimization',
      impact: 7,
      effort: 4,
      userValue: 7,
      techComplexity: 4,
      category: 'Performance',
      description: 'App-like experience with offline capabilities',
      estimatedDays: 8,
      dependencies: ['Service Worker', 'Web App Manifest']
    },
    {
      id: 'biometric-auth',
      name: 'Biometric Authentication',
      impact: 6,
      effort: 9,
      userValue: 6,
      techComplexity: 9,
      category: 'Security',
      description: 'Fingerprint and face unlock for app access',
      estimatedDays: 25,
      dependencies: ['WebAuthn API', 'Biometric Hardware']
    },
    {
      id: 'regional-language-support',
      name: 'Extended Language Support',
      impact: 9,
      effort: 6,
      userValue: 9,
      techComplexity: 5,
      category: 'Localization',
      description: 'Support for 15+ Indian regional languages',
      estimatedDays: 18,
      dependencies: ['Translation Service', 'Font Support']
    },
    {
      id: 'smart-retry-logic',
      name: 'Intelligent Retry System',
      impact: 7,
      effort: 3,
      userValue: 8,
      techComplexity: 4,
      category: 'UX',
      description: 'Smart retry with exponential backoff and user guidance',
      estimatedDays: 5,
      dependencies: ['Network Detection', 'Queue Management']
    },
    {
      id: 'video-kyc',
      name: 'Video KYC Integration',
      impact: 8,
      effort: 10,
      userValue: 7,
      techComplexity: 9,
      category: 'Compliance',
      description: 'Live video verification with agent',
      estimatedDays: 30,
      dependencies: ['WebRTC', 'Video Infrastructure']
    }
  ];

  const getQuadrant = (impact, effort) => {
    if (impact >= 7 && effort <= 6) return 'quick-wins';
    if (impact >= 7 && effort > 6) return 'major-projects';
    if (impact < 7 && effort <= 6) return 'fill-ins';
    return 'thankless-tasks';
  };

  const quadrantColors = {
    'quick-wins': 'bg-green-100 border-green-300',
    'major-projects': 'bg-blue-100 border-blue-300',
    'fill-ins': 'bg-yellow-100 border-yellow-300',
    'thankless-tasks': 'bg-red-100 border-red-300'
  };

  const quadrantLabels = {
    'quick-wins': 'Quick Wins',
    'major-projects': 'Major Projects',
    'fill-ins': 'Fill-ins',
    'thankless-tasks': 'Thankless Tasks'
  };

  const renderMatrix = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 h-96">
        {/* Quick Wins - High Impact, Low Effort */}
        <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4">
          <h3 className="font-bold text-green-800 mb-3 flex items-center">
            <Zap className="w-4 h-4 mr-2" />
            Quick Wins
          </h3>
          <div className="space-y-2">
            {features.filter(f => getQuadrant(f.impact, f.effort) === 'quick-wins').map(feature => (
              <div key={feature.id} className="bg-white p-2 rounded border text-sm">
                <div className="font-semibold">{feature.name}</div>
                <div className="text-xs text-gray-600">{feature.estimatedDays} days</div>
              </div>
            ))}
          </div>
        </div>

        {/* Major Projects - High Impact, High Effort */}
        <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
          <h3 className="font-bold text-blue-800 mb-3 flex items-center">
            <BarChart3 className="w-4 h-4 mr-2" />
            Major Projects
          </h3>
          <div className="space-y-2">
            {features.filter(f => getQuadrant(f.impact, f.effort) === 'major-projects').map(feature => (
              <div key={feature.id} className="bg-white p-2 rounded border text-sm">
                <div className="font-semibold">{feature.name}</div>
                <div className="text-xs text-gray-600">{feature.estimatedDays} days</div>
              </div>
            ))}
          </div>
        </div>

        {/* Fill-ins - Low Impact, Low Effort */}
        <div className="bg-yellow-50 border-2 border-yellow-200 rounded-lg p-4">
          <h3 className="font-bold text-yellow-800 mb-3 flex items-center">
            <Clock className="w-4 h-4 mr-2" />
            Fill-ins
          </h3>
          <div className="space-y-2">
            {features.filter(f => getQuadrant(f.impact, f.effort) === 'fill-ins').map(feature => (
              <div key={feature.id} className="bg-white p-2 rounded border text-sm">
                <div className="font-semibold">{feature.name}</div>
                <div className="text-xs text-gray-600">{feature.estimatedDays} days</div>
              </div>
            ))}
          </div>
        </div>

        {/* Thankless Tasks - Low Impact, High Effort */}
        <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4">
          <h3 className="font-bold text-red-800 mb-3 flex items-center">
            <Shield className="w-4 h-4 mr-2" />
            Thankless Tasks
          </h3>
          <div className="space-y-2">
            {features.filter(f => getQuadrant(f.impact, f.effort) === 'thankless-tasks').map(feature => (
              <div key={feature.id} className="bg-white p-2 rounded border text-sm">
                <div className="font-semibold">{feature.name}</div>
                <div className="text-xs text-gray-600">{feature.estimatedDays} days</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white p-4 rounded-lg border">
        <h3 className="font-bold mb-3">Recommended Development Sequence</h3>
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-green-500 rounded"></div>
            <span className="text-sm">Phase 1: Quick Wins (Smart Retry, PWA, Document Guidance)</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-blue-500 rounded"></div>
            <span className="text-sm">Phase 2: Major Projects (Voice Assistant, Language Support)</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-blue-700 rounded"></div>
            <span className="text-sm">Phase 3: Core Infrastructure (Offline Sync)</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-yellow-500 rounded"></div>
            <span className="text-sm">Phase 4: Fill-ins (as time permits)</span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderDetailedView = () => (
    <div className="space-y-4">
      {features.sort((a, b) => (b.impact * b.userValue) - (a.impact * a.userValue)).map(feature => (
        <div key={feature.id} className="bg-white border rounded-lg p-4">
          <div className="flex justify-between items-start mb-3">
            <div>
              <h3 className="font-bold text-lg">{feature.name}</h3>
              <p className="text-sm text-gray-600">{feature.description}</p>
              <span className="inline-block mt-1 px-2 py-1 bg-gray-100 text-xs rounded">
                {feature.category}
              </span>
            </div>
            <div className={`px-3 py-1 rounded-full text-xs font-semibold ${
              quadrantColors[getQuadrant(feature.impact, feature.effort)]
            }`}>
              {quadrantLabels[getQuadrant(feature.impact, feature.effort)]}
            </div>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{feature.impact}</div>
              <div className="text-xs text-gray-600">Impact</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{feature.effort}</div>
              <div className="text-xs text-gray-600">Effort</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{feature.userValue}</div>
              <div className="text-xs text-gray-600">User Value</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{feature.estimatedDays}</div>
              <div className="text-xs text-gray-600">Days</div>
            </div>
          </div>
          
          <div className="text-sm text-gray-600">
            <strong>Dependencies:</strong> {feature.dependencies.join(', ')}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Feature Prioritization Matrix</h1>
        <p className="text-gray-600">Strategic feature planning for Bharat KYC App</p>
        
        <div className="mt-4 flex space-x-2">
          <button
            onClick={() => setSelectedView('matrix')}
            className={`px-4 py-2 rounded-lg ${
              selectedView === 'matrix' 
                ? 'bg-blue-600 text-white' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Matrix View
          </button>
          <button
            onClick={() => setSelectedView('detailed')}
            className={`px-4 py-2 rounded-lg ${
              selectedView === 'detailed' 
                ? 'bg-blue-600 text-white' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Detailed View
          </button>
        </div>
      </div>

      {selectedView === 'matrix' ? renderMatrix() : renderDetailedView()}
    </div>
  );
};

export default FeaturePrioritizationMatrix;
