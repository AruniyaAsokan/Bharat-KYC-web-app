import CryptoJS from 'crypto-js';

class SecurityManager {
  constructor() {
    this.encryptionKey = this.generateEncryptionKey();
    this.sessionToken = this.generateSessionToken();
    this.deviceFingerprint = this.generateDeviceFingerprint();
    this.securityEvents = [];
    
    // Initialize security monitoring
    this.initializeSecurityMonitoring();
  }

  generateEncryptionKey() {
    // In production, this should be derived from user authentication
    const stored = localStorage.getItem('kyc_encryption_key');
    if (stored) {
      return stored;
    }
    
    const key = CryptoJS.lib.WordArray.random(256/8).toString();
    localStorage.setItem('kyc_encryption_key', key);
    return key;
  }

  generateSessionToken() {
    return CryptoJS.lib.WordArray.random(128/8).toString() + '_' + Date.now();
  }

  generateDeviceFingerprint() {
    const components = [
      navigator.userAgent,
      navigator.language,
      screen.width + 'x' + screen.height,
      new Date().getTimezoneOffset(),
      navigator.platform,
      navigator.cookieEnabled,
      typeof(Storage) !== "undefined"
    ];
    
    return CryptoJS.SHA256(components.join('|')).toString();
  }

  // Data Encryption/Decryption
  encryptData(data) {
    try {
      const jsonString = JSON.stringify(data);
      const encrypted = CryptoJS.AES.encrypt(jsonString, this.encryptionKey).toString();
      return encrypted;
    } catch (error) {
      this.logSecurityEvent('encryption_failed', { error: error.message });
      throw new Error('Data encryption failed');
    }
  }

  decryptData(encryptedData) {
    try {
      const decrypted = CryptoJS.AES.decrypt(encryptedData, this.encryptionKey);
      const jsonString = decrypted.toString(CryptoJS.enc.Utf8);
      return JSON.parse(jsonString);
    } catch (error) {
      this.logSecurityEvent('decryption_failed', { error: error.message });
      throw new Error('Data decryption failed');
    }
  }

  // Secure Storage
  secureStore(key, data) {
    try {
      const encryptedData = this.encryptData(data);
      const storageItem = {
        data: encryptedData,
        timestamp: Date.now(),
        deviceFingerprint: this.deviceFingerprint,
        sessionToken: this.sessionToken
      };
      
      localStorage.setItem(`kyc_secure_${key}`, JSON.stringify(storageItem));
      return true;
    } catch (error) {
      this.logSecurityEvent('secure_storage_failed', { key, error: error.message });
      return false;
    }
  }

  secureRetrieve(key) {
    try {
      const stored = localStorage.getItem(`kyc_secure_${key}`);
      if (!stored) return null;

      const storageItem = JSON.parse(stored);
      
      // Verify device fingerprint
      if (storageItem.deviceFingerprint !== this.deviceFingerprint) {
        this.logSecurityEvent('device_fingerprint_mismatch', { key });
        this.secureRemove(key); // Remove potentially compromised data
        return null;
      }

      // Check if data is too old (24 hours)
      if (Date.now() - storageItem.timestamp > 24 * 60 * 60 * 1000) {
        this.logSecurityEvent('data_expired', { key });
        this.secureRemove(key);
        return null;
      }

      return this.decryptData(storageItem.data);
    } catch (error) {
      this.logSecurityEvent('secure_retrieval_failed', { key, error: error.message });
      return null;
    }
  }

  secureRemove(key) {
    localStorage.removeItem(`kyc_secure_${key}`);
  }

  // Input Sanitization
  sanitizeInput(input, type = 'text') {
    if (typeof input !== 'string') {
      input = String(input);
    }

    switch (type) {
      case 'aadhaar':
        // Remove all non-digits and limit to 12 digits
        return input.replace(/\D/g, '').slice(0, 12);
      
      case 'pan':
        // PAN format: 5 letters, 4 digits, 1 letter
        return input.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
      
      case 'phone':
        // Remove all non-digits and limit to 10 digits (Indian mobile)
        return input.replace(/\D/g, '').slice(-10);
      
      case 'name':
        // Allow only letters, spaces, and common Indian name characters
        return input.replace(/[^a-zA-Z\s\u0900-\u097F]/g, '').trim().slice(0, 100);
      
      case 'text':
      default:
        // Basic XSS prevention
        return input
          .replace(/[<>]/g, '')
          .replace(/javascript:/gi, '')
          .replace(/on\w+=/gi, '')
          .trim()
          .slice(0, 1000);
    }
  }

  // Document Security Validation
  validateDocumentSecurity(file) {
    const validations = {
      isValid: true,
      errors: [],
      warnings: []
    };

    // File size validation (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      validations.isValid = false;
      validations.errors.push('File size exceeds 5MB limit');
    }

    // File type validation
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      validations.isValid = false;
      validations.errors.push('Invalid file type. Only JPEG, PNG, and PDF allowed');
    }

    // File name validation
    const suspiciousPatterns = [
      /\.exe$/i, /\.bat$/i, /\.cmd$/i, /\.scr$/i, /\.pif$/i,
      /javascript/i, /<script/i, /vbscript/i
    ];
    
    if (suspiciousPatterns.some(pattern => pattern.test(file.name))) {
      validations.isValid = false;
      validations.errors.push('Suspicious file name detected');
    }

    // Log validation attempt
    this.logSecurityEvent('document_validation', {
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
      isValid: validations.isValid,
      errors: validations.errors
    });

    return validations;
  }

  // Rate Limiting
  checkRateLimit(action, maxAttempts = 5, timeWindow = 300000) { // 5 attempts per 5 minutes
    const key = `rate_limit_${action}`;
    const now = Date.now();
    
    let attempts = this.secureRetrieve(key) || [];
    
    // Remove old attempts outside time window
    attempts = attempts.filter(timestamp => now - timestamp < timeWindow);
    
    if (attempts.length >= maxAttempts) {
      this.logSecurityEvent('rate_limit_exceeded', { action, attempts: attempts.length });
      return false;
    }
    
    attempts.push(now);
    this.secureStore(key, attempts);
    return true;
  }

  // Security Event Logging
  logSecurityEvent(eventType, details = {}) {
    const event = {
      type: eventType,
      timestamp: Date.now(),
      sessionToken: this.sessionToken,
      deviceFingerprint: this.deviceFingerprint,
      userAgent: navigator.userAgent,
      url: window.location.href,
      details
    };

    this.securityEvents.push(event);
    
    // Store critical events immediately
    const criticalEvents = [
      'device_fingerprint_mismatch',
      'rate_limit_exceeded',
      'suspicious_activity',
      'data_tampering_detected'
    ];
    
    if (criticalEvents.includes(eventType)) {
      this.reportSecurityEvent(event);
    }

    // Keep only last 100 events in memory
    if (this.securityEvents.length > 100) {
      this.securityEvents = this.securityEvents.slice(-100);
    }
  }

  async reportSecurityEvent(event) {
    try {
      // In production, send to security monitoring service
      await fetch('/api/security/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Session-Token': this.sessionToken
        },
        body: JSON.stringify(event)
      });
    } catch (error) {
      console.warn('Failed to report security event:', error);
    }
  }

  // Initialize Security Monitoring
  initializeSecurityMonitoring() {
    // Monitor for suspicious activities
    this.monitorConsoleAccess();
    this.monitorDevTools();
    this.monitorPageVisibility();
    this.monitorNetworkChanges();
  }

  monitorConsoleAccess() {
    // Detect if developer tools are open
    let devtools = {open: false, orientation: null};
    
    setInterval(() => {
      if (window.outerHeight - window.innerHeight > 200 || 
          window.outerWidth - window.innerWidth > 200) {
        if (!devtools.open) {
          devtools.open = true;
          this.logSecurityEvent('devtools_opened');
        }
      } else {
        devtools.open = false;
      }
    }, 500);
  }

  monitorDevTools() {
    // Override console methods to detect usage
    const originalLog = console.log;
    console.log = (...args) => {
      this.logSecurityEvent('console_access', { args: args.length });
      return originalLog.apply(console, args);
    };
  }

  monitorPageVisibility() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.logSecurityEvent('page_hidden');
      } else {
        this.logSecurityEvent('page_visible');
      }
    });
  }

  monitorNetworkChanges() {
    window.addEventListener('online', () => {
      this.logSecurityEvent('network_online');
    });
    
    window.addEventListener('offline', () => {
      this.logSecurityEvent('network_offline');
    });
  }

  // Data Integrity Verification
  generateDataHash(data) {
    return CryptoJS.SHA256(JSON.stringify(data)).toString();
  }

  verifyDataIntegrity(data, expectedHash) {
    const currentHash = this.generateDataHash(data);
    const isValid = currentHash === expectedHash;
    
    if (!isValid) {
      this.logSecurityEvent('data_tampering_detected', {
        expectedHash,
        currentHash
      });
    }
    
    return isValid;
  }

  // Secure API Communication
  async secureApiCall(endpoint, data, method = 'POST') {
    try {
      // Add security headers and encrypt sensitive data
      const secureData = {
        ...data,
        sessionToken: this.sessionToken,
        deviceFingerprint: this.deviceFingerprint,
        timestamp: Date.now()
      };

      const response = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'X-Session-Token': this.sessionToken,
          'X-Device-Fingerprint': this.deviceFingerprint,
          'X-Request-Hash': this.generateDataHash(secureData)
        },
        body: JSON.stringify(secureData)
      });

      if (!response.ok) {
        throw new Error(`API call failed: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      this.logSecurityEvent('api_call_failed', {
        endpoint,
        error: error.message
      });
      throw error;
    }
  }

  // Clean up sensitive data
  cleanup() {
    // Clear sensitive data from memory
    this.encryptionKey = null;
    this.sessionToken = null;
    this.securityEvents = [];
    
    // Clear sensitive localStorage items
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('kyc_secure_')) {
        keysToRemove.push(key);
      }
    }
    
    keysToRemove.forEach(key => localStorage.removeItem(key));
    
    this.logSecurityEvent('security_cleanup_completed');
  }

  // Get security status
  getSecurityStatus() {
    const recentEvents = this.securityEvents.filter(
      event => Date.now() - event.timestamp < 300000 // Last 5 minutes
    );
    
    const criticalEvents = recentEvents.filter(event => 
      ['device_fingerprint_mismatch', 'rate_limit_exceeded', 'data_tampering_detected']
        .includes(event.type)
    );

    return {
      isSecure: criticalEvents.length === 0,
      recentEventsCount: recentEvents.length,
      criticalEventsCount: criticalEvents.length,
      deviceFingerprint: this.deviceFingerprint,
      sessionAge: Date.now() - parseInt(this.sessionToken.split('_')[1])
    };
  }
}

// React Hook for Security
export const useSecurity = () => {
  const [securityManager] = useState(() => new SecurityManager());

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      securityManager.cleanup();
    };
  }, [securityManager]);

  return securityManager;
};

// Security Status Component
export const SecurityStatusIndicator = ({ securityManager }) => {
  const [status, setStatus] = useState({ isSecure: true, criticalEventsCount: 0 });

  useEffect(() => {
    const updateStatus = () => {
      setStatus(securityManager.getSecurityStatus());
    };

    updateStatus();
    const interval = setInterval(updateStatus, 10000); // Update every 10 seconds
    return () => clearInterval(interval);
  }, [securityManager]);

  if (status.isSecure) {
    return (
      <div className="flex items-center space-x-2 text-green-600 text-sm">
        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
        <span>Secure</span>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-2 text-red-600 text-sm">
      <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
      <span>Security Alert ({status.criticalEventsCount})</span>
    </div>
  );
};

export default SecurityManager;
