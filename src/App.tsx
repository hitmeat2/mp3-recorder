import React, { useState, useEffect } from 'react';
import { Mic, CheckCircle2, ChevronRight, Layers } from 'lucide-react';
import { InterviewMetadata, ActiveSessionRecord } from './types';
import { storageService } from './services/storageService';
import { isMobileVariant } from './utils/appVariant';
import { MetadataForm } from './components/MetadataForm';
import { RecorderHUD } from './components/RecorderHUD';
import { ReviewPanel } from './components/ReviewPanel';
import { RecoveryBanner } from './components/RecoveryBanner';

type Step = 'metadata' | 'recording' | 'review';

export const App: React.FC = () => {
  const isMobile = isMobileVariant();
  const [step, setStep] = useState<Step>('metadata');
  const [activeMetadata, setActiveMetadata] = useState<InterviewMetadata | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [recoveredSession, setRecoveredSession] = useState<ActiveSessionRecord | null>(null);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('mobile-variant', isMobile);
    }
  }, [isMobile]);

  // Check for unsaved crashed session on startup
  useEffect(() => {
    const checkUnsavedSession = async () => {
      try {
        const session = await storageService.getActiveUnsavedSession();
        if (session) {
          setRecoveredSession(session);
        }
      } catch (err) {
        console.error('Failed to query recovered sessions from IndexedDB:', err);
      }
    };
    checkUnsavedSession();
  }, []);

  const handleMetadataSubmit = (metadata: InterviewMetadata) => {
    setActiveMetadata(metadata);
    setActiveSessionId(metadata.sessionId);
    setStep('recording');
  };

  const handleFinishInterview = (sessionId: string) => {
    setActiveSessionId(sessionId);
    setStep('review');
  };

  const handleRecover = () => {
    if (!recoveredSession) return;
    setActiveSessionId(recoveredSession.sessionId);
    setActiveMetadata(recoveredSession.metadata);
    setRecoveredSession(null);
    setStep('review');
  };

  const handleDiscardRecovery = async () => {
    if (!recoveredSession) return;
    if (window.confirm('Are you sure you want to discard this unsaved recording session?')) {
      await storageService.deleteSession(recoveredSession.sessionId);
      setRecoveredSession(null);
    }
  };

  const handleStartNew = () => {
    setActiveMetadata(null);
    setActiveSessionId(null);
    setStep('metadata');
  };

  return (
    <div style={{ maxWidth: isMobile ? '540px' : '960px', margin: '0 auto', padding: isMobile ? '0.9rem 0.75rem 2rem' : '2rem 1rem' }}>
      {/* App Header */}
      <header
        style={{
          marginBottom: isMobile ? '1.25rem' : '2rem',
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          alignItems: isMobile ? 'stretch' : 'center',
          justifyContent: 'space-between',
          gap: isMobile ? '0.75rem' : '1rem',
          borderBottom: '1px solid #334155',
          paddingBottom: isMobile ? '0.9rem' : '1.25rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{ background: '#2563eb', padding: '0.5rem', borderRadius: '8px', display: 'flex' }}>
              <Mic size={22} color="#ffffff" />
            </div>
            <div>
              <h1 style={{ fontSize: isMobile ? '1.2rem' : '1.4rem', fontWeight: 700, letterSpacing: '-0.02em', color: '#f8fafc' }}>
                C2IA MP3 Recorder
              </h1>
              <p style={{ fontSize: isMobile ? '0.78rem' : '0.85rem', color: '#94a3b8' }}>
                Observer Collection Tool • {isMobile ? 'Mobile Recorder' : 'Speech-to-Text Preparation Recorder'}
              </p>
            </div>
          </div>
        </div>

        {/* Wizard Step Indicator */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: isMobile ? 'space-between' : 'flex-start',
            gap: isMobile ? '0.35rem' : '0.5rem',
            fontSize: isMobile ? '0.78rem' : '0.85rem',
            flexWrap: 'wrap',
          }}
        >
          <span style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.3rem',
            color: step === 'metadata' ? '#38bdf8' : '#10b981',
            fontWeight: step === 'metadata' ? 600 : 400
          }}>
            {step !== 'metadata' ? <CheckCircle2 size={16} /> : <span style={{ width: '18px', height: '18px', borderRadius: '50%', background: '#38bdf8', color: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700 }}>1</span>}
            Metadata
          </span>

          <ChevronRight size={14} color="#64748b" />

          <span style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.3rem',
            color: step === 'recording' ? '#38bdf8' : step === 'review' ? '#10b981' : '#64748b',
            fontWeight: step === 'recording' ? 600 : 400
          }}>
            {step === 'review' ? <CheckCircle2 size={16} /> : <span style={{ width: '18px', height: '18px', borderRadius: '50%', background: step === 'recording' ? '#38bdf8' : '#334155', color: step === 'recording' ? '#0f172a' : '#94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700 }}>2</span>}
            Record HUD
          </span>

          <ChevronRight size={14} color="#64748b" />

          <span style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.3rem',
            color: step === 'review' ? '#38bdf8' : '#64748b',
            fontWeight: step === 'review' ? 600 : 400
          }}>
            <span style={{ width: '18px', height: '18px', borderRadius: '50%', background: step === 'review' ? '#38bdf8' : '#334155', color: step === 'review' ? '#0f172a' : '#94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700 }}>3</span>
            Review & Sync
          </span>
        </div>
      </header>

      {/* Crash Recovery Prompt */}
      {recoveredSession && (
        <RecoveryBanner
          session={recoveredSession}
          onRecover={handleRecover}
          onDiscard={handleDiscardRecovery}
        />
      )}

      {/* Main Flow Views */}
      <main>
        {step === 'metadata' && (
          <MetadataForm
            initialMetadata={activeMetadata || undefined}
            onSubmit={handleMetadataSubmit}
          />
        )}

        {step === 'recording' && activeMetadata && (
          <RecorderHUD
            metadata={activeMetadata}
            onFinishInterview={handleFinishInterview}
            onCancel={() => setStep('metadata')}
          />
        )}

        {step === 'review' && activeSessionId && (
          <ReviewPanel
            sessionId={activeSessionId}
            onStartNew={handleStartNew}
          />
        )}
      </main>

      {/* Footer Info */}
      <footer
        style={{
          marginTop: isMobile ? '2rem' : '3rem',
          paddingTop: '1.25rem',
          borderTop: '1px solid #1e293b',
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          justifyContent: 'space-between',
          alignItems: isMobile ? 'flex-start' : 'center',
          gap: isMobile ? '0.35rem' : '0.75rem',
          fontSize: '0.8rem',
          color: '#64748b',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <Layers size={14} /> AI Voice Recorder Transcription Ready • IndexedDB Crash-Resilient Architecture
        </div>
        <div>
          Choice A: Web Worker LAME MP3 + 2s Slices
        </div>
      </footer>
    </div>
  );
};
