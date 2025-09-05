import { useState, useEffect } from 'react';

class AnalyticsTracker {
  constructor() {
    this.events = [];
    this.sessionId = Date.now().toString();
    this.userId = localStorage.getItem('kyc_user_id') || this.generateUserId();
    this.startTime = Date.now();
    this.isOnline = navigator.onLine;
    
    // Store user ID for future sessions
    localStorage.setItem('kyc_user_id', this.userId);
    
    // Listen for online/offline events
    window.addEventListener('online', () => {
      this.isOnline = true;
      this.flushEvents();
    });
    
    window.addEventListener('offline', () => {
      this.isOnline = false;
    });
    
    // Auto-flush events every 30 seconds when online
    setInterval(() => {
      if (this.isOnline && this.events.length > 0) {
        this.flushEvents();
      }
    }, 30000);
  }

  generateUserId() {
    return 'user_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
  }

  track(eventName, properties = {}) {
    const event = {
      eventName,
      properties: {
        ...properties,
        timestamp: Date.now(),
        sessionId: this.sessionId,
        userId: this.userId,
        userAgent: navigator.userAgent,
        url: window.location.href,
        referrer: document.referrer,
        screenResolution: `${screen.width}x${screen.height}`,
        viewportSize: `${window.innerWidth}x${window.innerHeight}`,
        connectionType: navigator.connection?.effectiveType || 'unknown',
        isOnline: navigator.onLine
      }
    };

    this.events.push(event);
    
    // Store in localStorage for offline persistence
    this.persistEvents();
    
    // Try to send immediately if online and it's a critical event
    if (this.isOnline && this.isCriticalEvent(eventName)) {
      this.flushEvents();
    }
  }

  isCriticalEvent(eventName) {
    const criticalEvents = [
      'kyc_started',
      'kyc_completed',
      'kyc_failed',
      'document_upload_failed',
      'face_verification_failed',
      'app_crash'
    ];
    return criticalEvents.includes(eventName);
  }

  persistEvents() {
    try {
      localStorage.setItem('kyc_analytics_events', JSON.stringify(this.events));
    } catch (error) {
      console.warn('Failed to persist analytics events:', error);
    }
  }

  loadPersistedEvents() {
    try {
      const stored = localStorage.getItem('kyc_analytics_events');
      if (stored) {
        this.events = JSON.parse(stored);
      }
    } catch (error) {
      console.warn('Failed to load persisted events:', error);
      this.events = [];
    }
  }

  async flushEvents() {
    if (this.events.length === 0) return;

    const eventsToSend = [...this.events];
    
    try {
      // In a real app, this would be your analytics endpoint
      const response = await fetch('/api/analytics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          events: eventsToSend,
          metadata: {
            appVersion: '1.0.0',
            platform: 'web',
            deviceType: this.getDeviceType()
          }
        })
      });

      if (response.ok) {
        // Clear sent events
        this.events = [];
        localStorage.removeItem('kyc_analytics_events');
      }
    } catch (error) {
      console.warn('Failed to send analytics events:', error);
      // Events remain in queue for retry
    }
  }

  getDeviceType() {
    const userAgent = navigator.userAgent;
    if (/tablet|ipad|playbook|silk/i.test(userAgent)) {
      return 'tablet';
    }
    if (/mobile|iphone|ipod|android|blackberry|opera|mini|windows\sce|palm|smartphone|iemobile/i.test(userAgent)) {
      return 'mobile';
    }
    return 'desktop';
  }

  // Success Metrics Tracking
  trackKYCFunnel(step, status, metadata = {}) {
    this.track('kyc_funnel', {
      step,
      status, // 'started', 'completed', 'failed', 'abandoned'
      ...metadata
    });
  }

  trackPerformance(metric, value, context = {}) {
    this.track('performance_metric', {
      metric,
      value,
      context
    });
  }

  trackError(error, context = {}) {
    this.track('error', {
      message: error.message,
      stack: error.stack,
      context
    });
  }

  trackUserBehavior(action, element, metadata = {}) {
    this.track('user_behavior', {
      action, // 'click', 'scroll', 'focus', 'input'
      element,
      ...metadata
    });
  }

  // Digital Literacy Metrics
  trackLiteracyHelp(helpType, step) {
    this.track('literacy_help', {
      helpType, // 'voice', 'video', 'call', 'retry'
      step,
      timestamp: Date.now()
    });
  }

  trackLanguageUsage(language, step) {
    this.track('language_usage', {
      language,
      step
    });
  }

  // Network and Offline Metrics
  trackOfflineUsage(action, queueSize) {
    this.track('offline_usage', {
      action, // 'data_saved', 'sync_attempted', 'sync_completed'
      queueSize
    });
  }

  trackRetryAttempt(operation, attemptNumber, success) {
    this.track('retry_attempt', {
      operation,
      attemptNumber,
      success
    });
  }

  // Session and Engagement Metrics
  getSessionMetrics() {
    const sessionDuration = Date.now() - this.startTime;
    const stepEvents = this.events.filter(e => e.eventName === 'kyc_funnel');
    const completionRate = stepEvents.filter(e => e.properties.status === 'completed').length / Math.max(stepEvents.length, 1);
    
    return {
      sessionDuration,
      eventsCount: this.events.length,
      completionRate,
      stepsCompleted: stepEvents.filter(e => e.properties.status === 'completed').length
    };
  }

  endSession() {
    const metrics = this.getSessionMetrics();
    this.track('session_end', metrics);
    this.flushEvents();
  }
}

// React Hook for Analytics
export const useAnalytics = () => {
  const [analytics] = useState(() => new AnalyticsTracker());

  useEffect(() => {
    // Load any persisted events on mount
    analytics.loadPersistedEvents();

    // Track session start
    analytics.track('session_start', {
      timestamp: Date.now()
    });

    // Cleanup on unmount
    return () => {
      analytics.endSession();
    };
  }, [analytics]);

  return analytics;
};

// Success Metrics Dashboard Component
export const SuccessMetricsDashboard = ({ analytics }) => {
  const [metrics, setMetrics] = useState({
    completionRate: 0,
    averageTime: 0,
    dropoffPoints: [],
    errorRate: 0,
    offlineUsage: 0,
    literacyHelpUsage: 0
  });

  useEffect(() => {
    // In a real app, this would fetch from your analytics API
    const calculateMetrics = () => {
      const events = analytics.events;
      const funnelEvents = events.filter(e => e.eventName === 'kyc_funnel');
      const errorEvents = events.filter(e => e.eventName === 'error');
      const offlineEvents = events.filter(e => e.eventName === 'offline_usage');
      const helpEvents = events.filter(e => e.eventName === 'literacy_help');

      setMetrics({
        completionRate: funnelEvents.filter(e => e.properties.status === 'completed').length / Math.max(funnelEvents.length, 1) * 100,
        averageTime: analytics.getSessionMetrics().sessionDuration / 1000 / 60, // minutes
        errorRate: errorEvents.length / Math.max(events.length, 1) * 100,
        offlineUsage: offlineEvents.length,
        literacyHelpUsage: helpEvents.length
      });
    };

    calculateMetrics();
    const interval = setInterval(calculateMetrics, 5000);
    return () => clearInterval(interval);
  }, [analytics]);

  return (
    <div className="bg-white p-6 rounded-lg shadow-lg">
      <h3 className="text-xl font-bold mb-4">Success Metrics Dashboard</h3>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="text-center p-4 bg-green-50 rounded-lg">
          <div className="text-2xl font-bold text-green-600">{metrics.completionRate.toFixed(1)}%</div>
          <div className="text-sm text-gray-600">Completion Rate</div>
        </div>
        <div className="text-center p-4 bg-blue-50 rounded-lg">
          <div className="text-2xl font-bold text-blue-600">{metrics.averageTime.toFixed(1)}m</div>
          <div className="text-sm text-gray-600">Avg. Time</div>
        </div>
        <div className="text-center p-4 bg-red-50 rounded-lg">
          <div className="text-2xl font-bold text-red-600">{metrics.errorRate.toFixed(1)}%</div>
          <div className="text-sm text-gray-600">Error Rate</div>
        </div>
        <div className="text-center p-4 bg-yellow-50 rounded-lg">
          <div className="text-2xl font-bold text-yellow-600">{metrics.offlineUsage}</div>
          <div className="text-sm text-gray-600">Offline Events</div>
        </div>
        <div className="text-center p-4 bg-purple-50 rounded-lg">
          <div className="text-2xl font-bold text-purple-600">{metrics.literacyHelpUsage}</div>
          <div className="text-sm text-gray-600">Help Requests</div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsTracker;
