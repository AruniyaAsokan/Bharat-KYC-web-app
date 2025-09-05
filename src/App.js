import React, { useState, useEffect, useRef } from 'react';
import { Camera, Upload, CheckCircle, AlertTriangle, Wifi, WifiOff, User, FileText, Shield, ChevronRight, Home, RefreshCw, Mic, MicOff, Volume2, VolumeX, HelpCircle, Phone, MessageCircle, Smartphone, Download, CloudOff } from 'lucide-react';

const KYCApp = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [aiAssistantActive, setAiAssistantActive] = useState(false);
  const [kycData, setKycData] = useState({
    selectedLanguage: 'en',
    kycType: '',
    documents: {},
    faceAuth: false,
    personalInfo: {},
    offlineQueue: [],
    sessionId: Date.now().toString()
  });
  const [loading, setLoading] = useState(false);
  const [showLiteracyHelper, setShowLiteracyHelper] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [offlineMode, setOfflineMode] = useState(false);
  const audioRef = useRef(null);

  useEffect(() => {
    const handleOnlineStatus = () => {
      const online = navigator.onLine;
      setIsOnline(online);
      
      if (online && kycData.offlineQueue.length > 0) {
        processOfflineQueue();
      }
      
      if (!online) {
        setOfflineMode(true);
        showNotification('Working in offline mode. Data will sync when online.', 'info');
      }
    };
    
    window.addEventListener('online', handleOnlineStatus);
    window.addEventListener('offline', handleOnlineStatus);
    return () => {
      window.removeEventListener('online', handleOnlineStatus);
      window.removeEventListener('offline', handleOnlineStatus);
    };
  }, [kycData.offlineQueue]);

  const steps = [
    { id: 'language', title: 'Select Language', icon: <Home />, voicePrompt: 'Please select your preferred language' },
    { id: 'kycType', title: 'KYC Type', icon: <Shield />, voicePrompt: 'Choose how you want to verify your identity' },
    { id: 'documents', title: 'Upload Documents', icon: <FileText />, voicePrompt: 'Upload clear photos of your documents' },
    { id: 'faceAuth', title: 'Face Verification', icon: <User />, voicePrompt: 'Position your face in the camera for verification' },
    { id: 'review', title: 'Review & Submit', icon: <CheckCircle />, voicePrompt: 'Review your information before submitting' }
  ];

  const languages = [
    { code: 'en', name: 'English', nativeName: 'English' },
    { code: 'hi', name: 'Hindi', nativeName: 'हिंदी' },
    { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
    { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
    { code: 'bn', name: 'Bengali', nativeName: 'বাংলা' },
    { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી' }
  ];

  const kycTypes = [
    { id: 'digilocker', name: 'DigiLocker', description: 'Quick verification using DigiLocker', icon: <Shield className="w-6 h-6" />, size: '2MB', time: '2 mins' },
    { id: 'documents', name: 'Document Upload', description: 'Upload Aadhaar, PAN, DL, or Voter ID', icon: <Upload className="w-6 h-6" />, size: '5MB', time: '5 mins' },
    { id: 'hybrid', name: 'Complete KYC', description: 'Document + Face verification', icon: <User className="w-6 h-6" />, size: '8MB', time: '8 mins' }
  ];

  const documentTypes = [
    { id: 'aadhaar', name: 'Aadhaar Card', required: true, tips: 'Keep card flat, ensure all text is visible' },
    { id: 'pan', name: 'PAN Card', required: true, tips: 'Avoid shadows, capture all corners' },
    { id: 'dl', name: 'Driving License', required: false, tips: 'Good lighting needed for both sides' },
    { id: 'voter', name: 'Voter ID', required: false, tips: 'Clean the card surface before photo' }
  ];

  // LLM Feature 1: AI-Powered Document Guidance
  const getAIGuidance = (documentType, error = null) => {
    const guidanceMap = {
      aadhaar: {
        pre: "Place your Aadhaar card on a flat, well-lit surface. Make sure all 12 digits and your photo are clearly visible.",
        error: "The photo is blurry. Try cleaning the card and ensuring good lighting.",
        success: "Perfect! Your Aadhaar card is clearly captured."
      },
      pan: {
        pre: "Position your PAN card straight and ensure the 10-character PAN number is fully visible.",
        error: "Some text appears cut off. Please capture the complete card within the frame.",
        success: "Great! Your PAN card details are clearly visible."
      },
      common: {
        lighting: "Move to a brighter area or turn on more lights",
        blur: "Hold the phone steady for 2 seconds after pressing capture",
        angle: "Keep the phone directly above the document"
      }
    };
    
    return error ? guidanceMap[documentType]?.error : guidanceMap[documentType]?.pre;
  };

  // LLM Feature 2: Voice Assistant
  const playVoiceInstruction = (text) => {
    if (!audioEnabled) return;
    
    // Simulate text-to-speech (in real app, use Web Speech API or service)
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = kycData.selectedLanguage === 'hi' ? 'hi-IN' : 'en-IN';
    speechSynthesis.speak(utterance);
  };

  // LLM Feature 3: Literacy Helper
  const LiteracyHelper = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end z-50">
      <div className="bg-white rounded-t-lg p-4 w-full max-h-96 overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-lg">Need Help? 📚</h3>
          <button onClick={() => setShowLiteracyHelper(false)} className="text-gray-500">✕</button>
        </div>
        
        <div className="space-y-4">
          <div className="flex items-center space-x-3 p-3 bg-blue-50 rounded-lg">
            <Volume2 className="w-6 h-6 text-blue-600" />
            <div>
              <p className="font-semibold">Voice Instructions</p>
              <p className="text-sm text-gray-600">Listen to step-by-step guidance</p>
            </div>
            <button 
              onClick={() => {
                playVoiceInstruction(steps[currentStep].voicePrompt);
                setShowLiteracyHelper(false);
              }}
              className="px-3 py-1 bg-blue-600 text-white rounded text-sm"
            >
              Play
            </button>
          </div>
          
          <div className="flex items-center space-x-3 p-3 bg-green-50 rounded-lg">
            <Phone className="w-6 h-6 text-green-600" />
            <div>
              <p className="font-semibold">Call for Help</p>
              <p className="text-sm text-gray-600">Speak with our assistant</p>
            </div>
            <button className="px-3 py-1 bg-green-600 text-white rounded text-sm">
              Call Now
            </button>
          </div>
          
          <div className="flex items-center space-x-3 p-3 bg-purple-50 rounded-lg">
            <MessageCircle className="w-6 h-6 text-purple-600" />
            <div>
              <p className="font-semibold">Video Tutorial</p>
              <p className="text-sm text-gray-600">Watch how to complete this step</p>
            </div>
            <button className="px-3 py-1 bg-purple-600 text-white rounded text-sm">
              Watch
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // Offline Queue Processing
  const processOfflineQueue = async () => {
    if (kycData.offlineQueue.length === 0) return;
    
    setLoading(true);
    try {
      // Process queued items
      for (const item of kycData.offlineQueue) {
        await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API call
      }
      
      updateKycData('offlineQueue', []);
      showNotification('All offline data synced successfully!', 'success');
    } catch (error) {
      showNotification('Sync failed. Will retry automatically.', 'error');
    }
    setLoading(false);
  };

  const showNotification = (message, type = 'info') => {
    // In real app, use toast library
    console.log(`${type.toUpperCase()}: ${message}`);
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
      if (audioEnabled) {
        playVoiceInstruction(`Moving to ${steps[currentStep + 1].title}`);
      }
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const updateKycData = (field, value) => {
    setKycData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const simulateFileUpload = async (docType) => {
    setLoading(true);
    
    if (!isOnline) {
      // Add to offline queue
      const queueItem = {
        type: 'document',
        docType,
        timestamp: Date.now()
      };
      
      updateKycData('offlineQueue', [...kycData.offlineQueue, queueItem]);
      updateKycData('documents', {
        ...kycData.documents,
        [docType]: { uploaded: true, verified: false, offline: true }
      });
      
      showNotification('Document saved offline. Will upload when online.', 'info');
      setLoading(false);
      return;
    }
    
    // Simulate upload with retry logic
    const uploadWithRetry = async (attempts = 3) => {
      try {
        await new Promise((resolve, reject) => {
          setTimeout(() => {
            if (Math.random() > 0.7 && attempts > 1) {
              reject(new Error('Network error'));
            } else {
              resolve();
            }
          }, 2000);
        });
        
        updateKycData('documents', {
          ...kycData.documents,
          [docType]: { uploaded: true, verified: Math.random() > 0.3 }
        });
        
        setRetryCount(0);
      } catch (error) {
        if (attempts > 1) {
          setRetryCount(4 - attempts);
          return uploadWithRetry(attempts - 1);
        } else {
          throw error;
        }
      }
    };
    
    try {
      await uploadWithRetry();
    } catch (error) {
      showNotification('Upload failed after retries. Try again.', 'error');
    }
    
    setLoading(false);
  };

  const simulateFaceAuth = () => {
    setLoading(true);
    
    // AI guidance for face verification
    if (audioEnabled) {
      playVoiceInstruction("Keep your face in the center circle. Look straight at the camera. Don't move for 3 seconds.");
    }
    
    setTimeout(() => {
      const success = Math.random() > 0.2;
      updateKycData('faceAuth', success);
      
      if (!success && audioEnabled) {
        playVoiceInstruction("Face verification failed. Please try again with better lighting and keep your face steady.");
      }
      
      setLoading(false);
    }, 3000);
  };

  const renderLanguageSelection = () => (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Select Your Language</h2>
        <p className="text-gray-600">अपनी भाषा चुनें / Choose your language</p>
        
        {/* Voice instruction button */}
        <button
          onClick={() => playVoiceInstruction("Please select your preferred language from the options below")}
          className="mt-2 flex items-center justify-center space-x-2 mx-auto px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm"
        >
          <Volume2 className="w-4 h-4" />
          <span>Listen</span>
        </button>
      </div>
      
      <div className="grid grid-cols-1 gap-3">
        {languages.map((lang) => (
          <button
            key={lang.code}
            onClick={() => {
              updateKycData('selectedLanguage', lang.code);
              playVoiceInstruction(`${lang.nativeName} selected`);
              nextStep();
            }}
            className={`p-4 border-2 rounded-lg text-left transition-all ${
              kycData.selectedLanguage === lang.code
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="font-semibold text-lg">{lang.nativeName}</div>
            <div className="text-sm text-gray-600">{lang.name}</div>
          </button>
        ))}
      </div>
    </div>
  );

  const renderKycTypeSelection = () => (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Choose KYC Method</h2>
        <p className="text-gray-600">Select how you want to verify your identity</p>
        
        {/* Bandwidth indicator */}
        <div className="mt-2 flex items-center justify-center space-x-2 text-sm text-gray-500">
          <Wifi className={`w-4 h-4 ${isOnline ? 'text-green-600' : 'text-red-600'}`} />
          <span>{isOnline ? 'Good Connection' : 'Offline Mode'}</span>
        </div>
      </div>
      
      <div className="space-y-3">
        {kycTypes.map((type) => (
          <button
            key={type.id}
            onClick={() => {
              updateKycData('kycType', type.id);
              nextStep();
            }}
            disabled={!isOnline && type.id === 'digilocker'}
            className={`w-full p-4 border-2 rounded-lg text-left transition-all flex items-center space-x-4 ${
              kycData.kycType === type.id
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 hover:border-gray-300'
            } ${!isOnline && type.id === 'digilocker' ? 'opacity-50' : ''}`}
          >
            <div className="text-blue-600">{type.icon}</div>
            <div className="flex-1">
              <div className="font-semibold">{type.name}</div>
              <div className="text-sm text-gray-600">{type.description}</div>
              <div className="text-xs text-gray-500 mt-1">
                📊 ~{type.size} • ⏱️ ~{type.time}
                {!isOnline && type.id === 'digilocker' && ' • ❌ Needs internet'}
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-gray-400" />
          </button>
        ))}
      </div>
    </div>
  );

  const renderDocumentUpload = () => (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Upload Documents</h2>
        <p className="text-gray-600">Please upload clear photos of your documents</p>
        
        {offlineMode && (
          <div className="mt-2 p-2 bg-yellow-100 text-yellow-800 rounded-lg text-sm flex items-center justify-center space-x-1">
            <CloudOff className="w-4 h-4" />
            <span>Documents will be uploaded when online</span>
          </div>
        )}
      </div>
      
      <div className="space-y-4">
        {documentTypes.map((doc) => (
          <div key={doc.id} className="border rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-semibold">{doc.name}</h3>
                <p className="text-sm text-gray-600">
                  {doc.required ? 'Required' : 'Optional'}
                </p>
              </div>
              {kycData.documents[doc.id] && (
                <div className="flex items-center space-x-2">
                  {kycData.documents[doc.id].verified ? (
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  ) : kycData.documents[doc.id].offline ? (
                    <Download className="w-5 h-5 text-blue-600" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-yellow-600" />
                  )}
                  <span className="text-sm">
                    {kycData.documents[doc.id].verified 
                      ? 'Verified' 
                      : kycData.documents[doc.id].offline 
                      ? 'Saved offline' 
                      : 'Processing'}
                  </span>
                </div>
              )}
            </div>
            
            {/* AI Guidance */}
            <div className="mb-3 p-2 bg-blue-50 rounded text-sm text-blue-800">
              💡 <strong>Tip:</strong> {getAIGuidance(doc.id)}
            </div>
            
            <div className="flex space-x-2">
              <button
                onClick={() => simulateFileUpload(doc.id)}
                disabled={loading}
                className="flex-1 flex items-center justify-center space-x-2 py-2 px-3 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 text-sm"
              >
                <Camera className="w-4 h-4" />
                <span>Take Photo</span>
              </button>
              <button
                onClick={() => simulateFileUpload(doc.id)}
                disabled={loading}
                className="flex-1 flex items-center justify-center space-x-2 py-2 px-3 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 text-sm"
              >
                <Upload className="w-4 h-4" />
                <span>Upload</span>
              </button>
            </div>
            
            {retryCount > 0 && (
              <div className="mt-2 text-xs text-gray-600">
                Retrying... Attempt {retryCount}/3
              </div>
            )}
          </div>
        ))}
      </div>
      
      <button
        onClick={nextStep}
        disabled={!Object.keys(kycData.documents).length}
        className="w-full py-3 px-4 bg-blue-600 text-white rounded-lg disabled:bg-gray-300 disabled:cursor-not-allowed hover:bg-blue-700"
      >
        Continue to Face Verification
      </button>
    </div>
  );

  const renderFaceAuth = () => (
    <div className="space-y-6 text-center">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Face Verification</h2>
        <p className="text-gray-600">Position your face in the circle and follow instructions</p>
      </div>
      
      {/* AI Guidance for Face Auth */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-lg">
        <div className="text-sm text-blue-800 mb-2">
          🤖 <strong>AI Assistant:</strong>
        </div>
        <div className="text-sm text-gray-700">
          "Keep your face centered, remove glasses if wearing any, and ensure good lighting"
        </div>
        <button
          onClick={() => playVoiceInstruction("Keep your face in the center circle. Look straight at the camera. Don't move for 3 seconds.")}
          className="mt-2 text-xs text-blue-600 flex items-center justify-center space-x-1 mx-auto"
        >
          <Volume2 className="w-3 h-3" />
          <span>Play Audio Guide</span>
        </button>
      </div>
      
      <div className="relative mx-auto w-48 h-48 border-4 border-dashed border-blue-300 rounded-full flex items-center justify-center">
        {loading ? (
          <RefreshCw className="w-12 h-12 text-blue-600 animate-spin" />
        ) : kycData.faceAuth ? (
          <CheckCircle className="w-16 h-16 text-green-600" />
        ) : (
          <User className="w-16 h-16 text-gray-400" />
        )}
      </div>
      
      {!kycData.faceAuth && !loading && (
        <button
          onClick={simulateFaceAuth}
          className="py-3 px-6 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Start Face Verification
        </button>
      )}
      
      {kycData.faceAuth && (
        <div className="space-y-4">
          <div className="text-green-600 font-semibold">Face verification successful! ✅</div>
          <button
            onClick={nextStep}
            className="py-3 px-6 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            Continue to Review
          </button>
        </div>
      )}
    </div>
  );

  const renderReview = () => (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Review Your Information</h2>
        <p className="text-gray-600">Please verify all information before submitting</p>
      </div>
      
      <div className="space-y-4">
        <div className="border rounded-lg p-4">
          <h3 className="font-semibold mb-2">KYC Method</h3>
          <p className="text-gray-600 capitalize">{kycData.kycType} verification</p>
        </div>
        
        <div className="border rounded-lg p-4">
          <h3 className="font-semibold mb-2">Documents</h3>
          <div className="space-y-2">
            {Object.entries(kycData.documents).map(([docType, docData]) => (
              <div key={docType} className="flex justify-between items-center">
                <span className="capitalize">{docType}</span>
                <div className="flex items-center space-x-2">
                  {docData.verified ? (
                    <CheckCircle className="w-4 h-4 text-green-600" />
                  ) : docData.offline ? (
                    <Download className="w-4 h-4 text-blue-600" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-yellow-600" />
                  )}
                  <span className="text-sm">
                    {docData.verified 
                      ? 'Verified' 
                      : docData.offline 
                      ? 'Queued' 
                      : 'Pending'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
        
        <div className="border rounded-lg p-4">
          <h3 className="font-semibold mb-2">Face Verification</h3>
          <div className="flex items-center space-x-2">
            {kycData.faceAuth ? (
              <>
                <CheckCircle className="w-4 h-4 text-green-600" />
                <span>Completed</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 text-yellow-600" />
                <span>Pending</span>
              </>
            )}
          </div>
        </div>
        
        {kycData.offlineQueue.length > 0 && (
          <div className="border rounded-lg p-4 bg-yellow-50">
            <h3 className="font-semibold mb-2 text-yellow-800">Offline Items</h3>
            <p className="text-sm text-yellow-700">
              {kycData.offlineQueue.length} items will be processed when online
            </p>
          </div>
        )}
      </div>
      
      <div className="space-y-3">
        <button
          onClick={() => {
            playVoiceInstruction("Your KYC application has been submitted successfully!");
            alert('KYC submitted successfully! You will receive confirmation shortly.');
          }}
          className="w-full py-3 px-4 bg-green-600 text-white rounded-lg hover:bg-green-700"
        >
          Submit KYC Application
        </button>
        <button
          onClick={() => setCurrentStep(0)}
          className="w-full py-3 px-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
        >
          Start Over
        </button>
      </div>
    </div>
  );

  const renderCurrentStep = () => {
    switch (steps[currentStep].id) {
      case 'language': return renderLanguageSelection();
      case 'kycType': return renderKycTypeSelection();
      case 'documents': return renderDocumentUpload();
      case 'faceAuth': return renderFaceAuth();
      case 'review': return renderReview();
      default: return renderLanguageSelection();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-md mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold text-blue-600">Bharat KYC</h1>
            <div className="flex items-center space-x-3">
              {/* Audio toggle */}
              <button
                onClick={() => setAudioEnabled(!audioEnabled)}
                className={`p-1 rounded ${audioEnabled ? 'text-blue-600' : 'text-gray-400'}`}
              >
                {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              
              {/* Help button */}
              <button
                onClick={() => setShowLiteracyHelper(true)}
                className="p-1 rounded text-blue-600"
              >
                <HelpCircle className="w-4 h-4" />
              </button>
              
              {/* Connection status */}
              <div className="flex items-center space-x-1">
                {isOnline ? (
                  <Wifi className="w-4 h-4 text-green-600" />
                ) : (
                  <WifiOff className="w-4 h-4 text-red-600" />
                )}
                <span className="text-xs text-gray-600">
                  {isOnline ? 'Online' : 'Offline'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="bg-white border-b">
        <div className="max-w-md mx-auto px-4 py-3">
          <div className="flex items-center justify-between mb-2">
            {steps.map((step, index) => (
              <div
                key={step.id}
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm ${
                  index <= currentStep
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-600'
                }`}
              >
                {index < currentStep ? <CheckCircle className="w-4 h-4" /> : index + 1}
              </div>
            ))}
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-gray-800">{steps[currentStep].title}</p>
            <p className="text-xs text-gray-600">Step {currentStep + 1} of {steps.length}</p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-md mx-auto px-4 py-6">
        {renderCurrentStep()}
      </div>

      {/* Navigation */}
      {currentStep > 0 && currentStep < steps.length - 1 && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4">
          <div className="max-w-md mx-auto flex justify-between">
            <button
              onClick={prevStep}
              className="py-2 px-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Back
            </button>
            <button
              onClick={nextStep}
              className="py-2 px-6 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Loading Overlay */}
      {loading && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg flex items-center space-x-3">
            <RefreshCw className="w-6 h-6 text-blue-600 animate-spin" />
            <span>Processing...</span>
          </div>
        </div>
      )}

      {/* Literacy Helper Modal */}
      {showLiteracyHelper && <LiteracyHelper />}
    </div>
  );
};

export default KYCApp;