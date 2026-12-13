import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Square, Mic, AlertCircle, Settings } from 'lucide-react';
import { InterviewMetadata, InterviewMarker, MarkerCategory, RecordingStatus, EncoderChoice, ActiveSessionRecord, StoredAudioChunk } from '../types';
import { audioRecorder } from '../services/audioRecorder';
import { storageService } from '../services/storageService';
import { WaveformVisualizer } from './WaveformVisualizer';
import { MarkerBar } from './MarkerBar';
import { ActiveMarkersList } from './ActiveMarkersList';
import { isMobileVariant } from '../utils/appVariant';

interface RecorderHUDProps {
  metadata: InterviewMetadata;
  onFinishInterview: (sessionId: string, durationMs: number) => void;
  onCancel: () => void;
}

export const RecorderHUD: React.FC<RecorderHUDProps> = ({
  metadata,
  onFinishInterview,
  onCancel,
}) => {
  const isMobile = isMobileVariant();
  const [status, setStatus] = useState<RecordingStatus>('idle');
  const [encoderMode, setEncoderMode] = useState<EncoderChoice>('mp3_worker');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [chunkCount, setChunkCount] = useState(0);
  const [volumeLevel, setVolumeLevel] = useState(0);
  const [markers, setMarkers] = useState<InterviewMarker[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showWaveform, setShowWaveform] = useState(true);

  const startTimeRef = useRef<number | null>(null);
  const accumulatedMsRef = useRef<number>(0);
  const sessionRecordRef = useRef<ActiveSessionRecord | null>(null);
  const wakeLockRef = useRef<any>(null);

  const requestWakeLock = async () => {
    try {
      const wl = (navigator as any).wakeLock;
      if (wl && typeof wl.request === 'function' && !wakeLockRef.current) {
        wakeLockRef.current = await wl.request('screen');
        wakeLockRef.current?.addEventListener?.('release', () => {
          wakeLockRef.current = null;
        });
      }
    } catch {
      // Ignore if Wake Lock is unsupported or denied
    }
  };

  const releaseWakeLock = async () => {
    try {
      if (wakeLockRef.current) {
        await wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
    } catch {
      wakeLockRef.current = null;
    }
  };

  // Time formatter
  const formatTime = (ms: number): string => {
    const totalSec = Math.floor(ms / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getCurrentElapsedMs = (): number => {
    if (startTimeRef.current && status === 'recording') {
      return accumulatedMsRef.current + (Date.now() - startTimeRef.current);
    }
    return accumulatedMsRef.current;
  };

  // Start recording
  const handleStart = async () => {
    setErrorMsg(null);
    try {
      accumulatedMsRef.current = 0;
      setElapsedMs(0);

      // 1. Create active session record in IndexedDB
      const activeSession: ActiveSessionRecord = {
        sessionId: metadata.sessionId,
        status: 'recording',
        metadata,
        markers: [],
        startedAt: Date.now(),
        durationMs: 0,
        format: encoderMode === 'mp3_worker' ? 'mp3' : 'webm',
        chunkCount: 0,
      };
      sessionRecordRef.current = activeSession;
      await storageService.saveSession(activeSession);

      // 2. Start audio pipeline with chunk handler
      await audioRecorder.start(encoderMode, {
        onChunk: async (chunkBuffer: ArrayBuffer, chunkIndex: number, isFinal: boolean) => {
          setChunkCount((prev) => prev + 1);

          const storedChunk: StoredAudioChunk = {
            sessionId: metadata.sessionId,
            chunkIndex,
            data: chunkBuffer,
            timestampMs: Date.now(),
            isFinal,
          };
          await storageService.saveChunk(storedChunk);

          if (sessionRecordRef.current) {
            sessionRecordRef.current.chunkCount = chunkIndex + 1;
            sessionRecordRef.current.durationMs = getCurrentElapsedMs();
            await storageService.saveSession(sessionRecordRef.current);
          }
        },
        onError: (err) => {
          setErrorMsg(err.message);
        },
      });

      startTimeRef.current = Date.now();
      setStatus('recording');
      void requestWakeLock();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to access audio hardware');
      void releaseWakeLock();
    }
  };

  // Pause
  const handlePause = () => {
    audioRecorder.pause();
    if (startTimeRef.current) {
      accumulatedMsRef.current += Date.now() - startTimeRef.current;
      startTimeRef.current = null;
    }
    setElapsedMs(accumulatedMsRef.current);
    setStatus('paused');
    void releaseWakeLock();
  };

  // Resume
  const handleResume = () => {
    audioRecorder.resume();
    startTimeRef.current = Date.now();
    setStatus('recording');
    void requestWakeLock();
  };

  // Stop / End interview
  const handleEndInterview = async () => {
    if (!window.confirm('Are you sure you want to conclude and finalize this interview recording?')) {
      return;
    }

    const finalMs = getCurrentElapsedMs();
    setStatus('stopped');
    void releaseWakeLock();
    await audioRecorder.stop();
    await storageService.markSessionCompleted(metadata.sessionId, finalMs);

    onFinishInterview(metadata.sessionId, finalMs);
  };

  // Add in-flight marker
  const handleAddMarker = async (marker: InterviewMarker) => {
    const currentMs = getCurrentElapsedMs();
    const accurateMarker: InterviewMarker = {
      ...marker,
      timestampMs: currentMs,
      timestampFormatted: formatTime(currentMs),
    };

    const nextMarkers = [...markers, accurateMarker];
    setMarkers(nextMarkers);

    if (sessionRecordRef.current) {
      sessionRecordRef.current.markers = nextMarkers;
      sessionRecordRef.current.durationMs = currentMs;
      await storageService.saveSession(sessionRecordRef.current);
    }
  };

  // Update marker note
  const handleUpdateMarker = async (id: string, note: string) => {
    setMarkers((prev) => prev.map((m) => (m.id === id ? { ...m, note } : m)));

    if (sessionRecordRef.current) {
      sessionRecordRef.current.markers = sessionRecordRef.current.markers.map((m) =>
        m.id === id ? { ...m, note } : m
      );
      await storageService.saveSession(sessionRecordRef.current);
    }
  };

  // Update marker category
  const handleUpdateMarkerCategory = async (id: string, category: MarkerCategory) => {
    setMarkers((prev) => prev.map((m) => (m.id === id ? { ...m, category } : m)));

    if (sessionRecordRef.current) {
      sessionRecordRef.current.markers = sessionRecordRef.current.markers.map((m) =>
        m.id === id ? { ...m, category } : m
      );
      await storageService.saveSession(sessionRecordRef.current);
    }
  };

  // Remove marker
  const handleDeleteMarker = async (id: string) => {
    setMarkers((prev) => prev.filter((m) => m.id !== id));

    if (sessionRecordRef.current) {
      sessionRecordRef.current.markers = sessionRecordRef.current.markers.filter((m) => m.id !== id);
      await storageService.saveSession(sessionRecordRef.current);
    }
  };

  // Live timer & volume meter interval during active recording
  useEffect(() => {
    if (status !== 'recording') return;

    const timer = window.setInterval(() => {
      if (startTimeRef.current) {
        const live = accumulatedMsRef.current + (Date.now() - startTimeRef.current);
        setElapsedMs(live);
      }
    }, 100);

    const volumeTimer = window.setInterval(() => {
      setVolumeLevel(audioRecorder.getVolumeLevel());
    }, 100);

    return () => {
      clearInterval(timer);
      clearInterval(volumeTimer);
    };
  }, [status]);

  // Teardown audio hardware strictly when unmounting
  useEffect(() => {
    return () => {
      void releaseWakeLock();
      audioRecorder.stop();
    };
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? '1rem' : '1.5rem' }}>
      {/* Session Metadata Header */}
      <div
        style={{
          background: '#1e293b',
          padding: isMobile ? '1rem' : '1.25rem 1.5rem',
          borderRadius: '8px',
          border: '1px solid #334155',
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          justifyContent: 'space-between',
          alignItems: isMobile ? 'stretch' : 'center',
          gap: '0.75rem',
        }}
      >
        <div>
          <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: '#94a3b8', letterSpacing: '0.05em' }}>Active Session</div>
          <h2 style={{ fontSize: isMobile ? '1.1rem' : '1.25rem', fontWeight: 700, color: '#f8fafc' }}>{metadata.title}</h2>
          <div style={{ fontSize: '0.85rem', color: '#cbd5e1', marginTop: '0.2rem' }}>
            Event: <strong>{metadata.eventName}</strong> | Location: <strong>{metadata.location}</strong>
          </div>
        </div>

        {/* Status Pill */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: isMobile ? 'space-between' : 'flex-end', gap: '0.75rem' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.35rem 0.75rem',
            borderRadius: '9999px',
            fontSize: '0.8rem',
            fontWeight: 700,
            background: status === 'recording' ? 'rgba(239, 68, 68, 0.15)' : status === 'paused' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(100, 116, 139, 0.15)',
            color: status === 'recording' ? '#f87171' : status === 'paused' ? '#fbbf24' : '#94a3b8',
            border: `1px solid ${status === 'recording' ? '#ef4444' : status === 'paused' ? '#f59e0b' : '#64748b'}`,
          }}>
            <span style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: status === 'recording' ? '#ef4444' : status === 'paused' ? '#f59e0b' : '#64748b',
              animation: status === 'recording' ? 'pulse 1.5s infinite' : 'none'
            }} />
            {status === 'recording' ? 'LIVE RECORDING' : status === 'paused' ? 'PAUSED' : 'READY'}
          </div>

          {status === 'idle' && (
            <button
              type="button"
              onClick={onCancel}
              style={{ background: 'transparent', border: '1px solid #475569', color: '#94a3b8', padding: '0.35rem 0.75rem', borderRadius: '6px', fontSize: '0.8rem', cursor: 'pointer' }}
            >
              Cancel / Back
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #ef4444', color: '#fca5a5', padding: '1rem', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={20} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Primary Recording Console */}
      <div style={{ background: '#1e293b', padding: isMobile ? '1rem' : '1.75rem', borderRadius: '8px', border: '1px solid #334155' }}>
        {/* Encoder Selector (only configurable before starting) */}
        {status === 'idle' && (
          <div
            style={{
              display: 'flex',
              flexDirection: isMobile ? 'column' : 'row',
              alignItems: isMobile ? 'stretch' : 'center',
              justifyContent: 'space-between',
              gap: '0.65rem',
              paddingBottom: '1.1rem',
              marginBottom: '1.1rem',
              borderBottom: '1px solid #334155',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#94a3b8', fontSize: '0.85rem' }}>
              <Settings size={16} /> Encoder Pipeline:
            </div>
            <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={() => setEncoderMode('mp3_worker')}
                style={{
                  background: encoderMode === 'mp3_worker' ? '#2563eb' : '#0f172a',
                  color: '#fff',
                  border: '1px solid #334155',
                  padding: isMobile ? '0.55rem 0.75rem' : '0.35rem 0.75rem',
                  borderRadius: '6px',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Choice A: Web Worker LAME (Direct MP3)
              </button>
              <button
                type="button"
                onClick={() => setEncoderMode('native_fallback')}
                style={{
                  background: encoderMode === 'native_fallback' ? '#2563eb' : '#0f172a',
                  color: '#fff',
                  border: '1px solid #334155',
                  padding: isMobile ? '0.55rem 0.75rem' : '0.35rem 0.75rem',
                  borderRadius: '6px',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Choice B: Rollback (Native MediaRecorder)
              </button>
            </div>
          </div>
        )}

        {/* Big Timer */}
        <div style={{ textAlign: 'center', margin: isMobile ? '0.65rem 0' : '1rem 0' }}>
          <div style={{ fontFamily: 'monospace', fontSize: isMobile ? '2.65rem' : '3.5rem', fontWeight: 700, letterSpacing: '0.05em', color: status === 'recording' ? '#38bdf8' : '#f8fafc' }}>
            {formatTime(elapsedMs)}
          </div>
          <div style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
            Persistent Slices: <strong>{chunkCount}</strong> (2s cadence via IndexedDB)
          </div>
        </div>

        {/* Live Audio Meter & Waveform */}
        <div style={{ marginBottom: isMobile ? '1rem' : '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', fontSize: '0.8rem', color: '#94a3b8' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Mic size={14} /> Input Meter</span>
            <span>{volumeLevel}% {volumeLevel > 90 && <strong style={{ color: '#ef4444' }}>CLIPPING</strong>}</span>
          </div>

          {/* Level bar */}
          <div style={{ width: '100%', height: '8px', background: '#0f172a', borderRadius: '9999px', overflow: 'hidden', marginBottom: '0.75rem' }}>
            <div style={{
              width: `${volumeLevel}%`,
              height: '100%',
              background: volumeLevel > 90 ? '#ef4444' : volumeLevel > 70 ? '#f59e0b' : '#10b981',
              transition: 'width 0.1s ease',
            }} />
          </div>

          {isMobile && (
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: showWaveform ? '0.5rem' : 0 }}>
              <button
                type="button"
                onClick={() => setShowWaveform((prev) => !prev)}
                style={{
                  background: 'transparent',
                  border: '1px solid #334155',
                  color: '#94a3b8',
                  borderRadius: '6px',
                  padding: '0.3rem 0.7rem',
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                }}
              >
                {showWaveform ? 'Hide Waveform' : 'Show Waveform'}
              </button>
            </div>
          )}

          {/* Canvas Waveform */}
          {(!isMobile || showWaveform) && (
            <WaveformVisualizer isRecording={status === 'recording'} isPaused={status === 'paused'} />
          )}
        </div>

        {/* Transport Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: isMobile ? '0.65rem' : '1rem', flexWrap: 'wrap' }}>
          {status === 'idle' && (
            <button
              type="button"
              onClick={handleStart}
              style={{
                width: isMobile ? '100%' : undefined,
                justifyContent: 'center',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: '#ef4444',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                padding: isMobile ? '0.95rem 1.5rem' : '0.85rem 2rem',
                fontSize: '1.1rem',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(239, 68, 68, 0.4)'
              }}
            >
              <Mic size={22} /> Start Interview
            </button>
          )}

          {status === 'recording' && (
            <>
              <button
                type="button"
                onClick={handlePause}
                style={{
                  flex: isMobile ? 1 : undefined,
                  justifyContent: 'center',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: '#f59e0b',
                  color: '#1e293b',
                  border: 'none',
                  borderRadius: '8px',
                  padding: isMobile ? '0.9rem 1rem' : '0.75rem 1.5rem',
                  fontSize: '1rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <Pause size={20} /> Pause
              </button>

              <button
                type="button"
                onClick={handleEndInterview}
                style={{
                  flex: isMobile ? 1 : undefined,
                  justifyContent: 'center',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: '#dc2626',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: isMobile ? '0.9rem 1rem' : '0.75rem 1.5rem',
                  fontSize: '1rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <Square size={20} /> End Interview
              </button>
            </>
          )}

          {status === 'paused' && (
            <>
              <button
                type="button"
                onClick={handleResume}
                style={{
                  flex: isMobile ? 1 : undefined,
                  justifyContent: 'center',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: '#10b981',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: isMobile ? '0.9rem 1rem' : '0.75rem 1.5rem',
                  fontSize: '1rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <Play size={20} /> Resume
              </button>

              <button
                type="button"
                onClick={handleEndInterview}
                style={{
                  flex: isMobile ? 1 : undefined,
                  justifyContent: 'center',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: '#dc2626',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: isMobile ? '0.9rem 1rem' : '0.75rem 1.5rem',
                  fontSize: '1rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <Square size={20} /> End Interview
              </button>
            </>
          )}
        </div>
      </div>

      {/* In-Flight Marker Bar & Markers Feed */}
      <MarkerBar
        sessionId={metadata.sessionId}
        elapsedMs={elapsedMs}
        formatTime={formatTime}
        onAddMarker={handleAddMarker}
        subtopics={metadata.subtopics}
        subtopicDetails={metadata.subtopicDetails}
        disabled={status !== 'recording' && status !== 'paused'}
      />

      <div style={{ background: '#1e293b', padding: isMobile ? '1rem' : '1.25rem', borderRadius: '8px', border: '1px solid #334155' }}>
        <h4 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#f8fafc', marginBottom: '0.75rem' }}>
          Chronological Markers ({markers.length})
        </h4>
        <ActiveMarkersList
          markers={markers}
          subtopicDetails={metadata.subtopicDetails}
          onUpdateMarker={handleUpdateMarker}
          onUpdateMarkerCategory={handleUpdateMarkerCategory}
          onDeleteMarker={handleDeleteMarker}
        />
      </div>
    </div>
  );
};
