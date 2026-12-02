import React, { useState, useEffect } from 'react';
import { Mic, CheckCircle2, ChevronRight, Layers } from 'lucide-react';
import { InterviewMetadata, ActiveSessionRecord } from './types';
import { storageService } from './services/storageService';
import { MetadataForm } from './components/MetadataForm';
import { RecorderHUD } from './components/RecorderHUD';
import { ReviewPanel } from './components/ReviewPanel';
import { RecoveryBanner } from './components/RecoveryBanner';

type Step = 'metadata' | 'recording' | 'review';

export const App: React.FC = () => {
  const [step, setStep] = useState<Step>('metadata');
  const [activeMetadata, setActiveMetadata] = useState<InterviewMetadata | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [recoveredSession, setRecoveredSession] = useState<ActiveSessionRecord | null>(null);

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
    <div style={{ maxWidth: '960px', margin: '0 auto', padding: '2rem 1rem' }}>
      {/* App Header */}
      <header style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #334155', paddingBottom: '1.25rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{ background: '#2563eb', padding: '0.5rem', borderRadius: '8px', display: 'flex' }}>
              <Mic size={22} color="#ffffff" />
            </div>
            <div>
              <h1 style={{ fontSize: '1.4rem', fontWeight: 700, letterSpacing: '-0.02em', color: '#f8fafc' }}>
                MP3 Interview Transcriber
              </h1>
              <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
                Palantir OSDK Workspace • AIP Speech-to-Text Pipeline
              </p>
            </div>
          </div>
        </div>

        {/* Wizard Step Indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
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
      <footer style={{ marginTop: '3rem', paddingTop: '1.25rem', borderTop: '1px solid #1e293b', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: '#64748b' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <Layers size={14} /> Palantir Foundry OSDK Ready • IndexedDB Crash-Resilient Architecture
        </div>
        <div>
          Choice A: Web Worker LAME MP3 + 2s Slices
        </div>
      </footer>
    </div>
  );
};
