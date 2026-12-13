import React, { useState, useEffect, useRef } from 'react';
import { Download, CloudUpload, CheckCircle, RotateCcw, Volume2, FileText, Copy, Check } from 'lucide-react';
import { ActiveSessionRecord, MarkerCategory } from '../types';
import { storageService } from '../services/storageService';
import { osdkService, UploadResult } from '../services/osdkService';
import { buildTranscriberPrompt } from '../utils/transcriberPrompt';
import { isMobileVariant } from '../utils/appVariant';
import { ActiveMarkersList } from './ActiveMarkersList';

interface ReviewPanelProps {
  sessionId: string;
  onStartNew: () => void;
}

export const ReviewPanel: React.FC<ReviewPanelProps> = ({
  sessionId,
  onStartNew,
}) => {
  const isMobile = isMobileVariant();
  const [session, setSession] = useState<ActiveSessionRecord | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [format, setFormat] = useState<string>('mp3');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [promptCopied, setPromptCopied] = useState(false);
  const isSyncDisabled: boolean = true; // Disabled in standalone mode

  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const loadSession = async () => {
      const db = await storageService.getDB();
      const tx = db.transaction('sessions', 'readonly');
      const req = tx.objectStore('sessions').get(sessionId);

      req.onsuccess = async () => {
        const s = req.result as ActiveSessionRecord;
        if (s) {
          setSession(s);
          const assembled = await storageService.assembleAudioBlob(sessionId);
          if (assembled) {
            setFormat(assembled.format);
            setAudioBlob(assembled.blob);
            const url = URL.createObjectURL(assembled.blob);
            setAudioUrl(url);
          }
        }
      };
    };

    loadSession();

    return () => {
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [sessionId]);

  const handleMarkerClick = (timestampMs: number) => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.currentTime = timestampMs / 1000;
      audioPlayerRef.current.play();
    }
  };

  const handleUpdateMarker = async (id: string, note: string) => {
    if (!session) return;
    const updatedSession: ActiveSessionRecord = {
      ...session,
      markers: session.markers.map((m) => (m.id === id ? { ...m, note } : m)),
    };
    setSession(updatedSession);
    await storageService.saveSession(updatedSession);
  };

  const handleUpdateMarkerCategory = async (id: string, category: MarkerCategory) => {
    if (!session) return;
    const updatedSession: ActiveSessionRecord = {
      ...session,
      markers: session.markers.map((m) => (m.id === id ? { ...m, category } : m)),
    };
    setSession(updatedSession);
    await storageService.saveSession(updatedSession);
  };

  const getFormattedFileBase = (): string => {
    if (!session) return 'interview';
    const date = new Date(session.startedAt);
    const pad = (n: number) => n.toString().padStart(2, '0');
    const timestampStr = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}_${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;

    const customSlug = (session.metadata.outputFileName || '')
      .trim()
      .replace(/\.(mp3|webm|json)$/i, '')
      .replace(/[^a-z0-9_-]/gi, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '');

    if (customSlug) {
      return `${timestampStr}_${customSlug}`;
    }

    const titleSlug = (session.metadata.title || 'interview')
      .replace(/[^a-z0-9_-]/gi, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '') || 'interview';
    return `${timestampStr}_${titleSlug}`;
  };

  const handleDownloadAudio = () => {
    if (!audioBlob || !session) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(audioBlob);
    a.download = `${getFormattedFileBase()}.${format}`;
    a.click();
  };

  const handleDownloadMetadataJSON = () => {
    if (!session) return;
    const filename = `${getFormattedFileBase()}.${format}`;
    const sortedMarkers = [...session.markers].sort((a, b) => a.timestampMs - b.timestampMs);
    const exportData = {
      recordedAt: new Date(session.startedAt).toISOString(),
      audioFileName: filename,
      durationMs: session.durationMs,
      format,
      session: session.metadata,
      markers: sortedMarkers,
    };
    const jsonBlob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(jsonBlob);
    a.download = `${getFormattedFileBase()}_metadata.json`;
    a.click();
  };

  const getSessionPromptText = (): string => {
    const base = getFormattedFileBase();
    return buildTranscriberPrompt(`${base}.${format}`, `${base}_metadata.json`);
  };

  const handleCopyPrompt = async () => {
    const promptText = getSessionPromptText();
    try {
      await navigator.clipboard.writeText(promptText);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = promptText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setPromptCopied(true);
    window.setTimeout(() => setPromptCopied(false), 2000);
  };

  const handleDownloadPrompt = () => {
    if (!session) return;
    const promptBlob = new Blob([getSessionPromptText()], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(promptBlob);
    a.download = `${getFormattedFileBase()}_prompt.txt`;
    a.click();
  };

  const handleSyncToFoundry = async () => {
    if (!session || !audioBlob) return;
    setIsUploading(true);
    try {
      const filename = `${getFormattedFileBase()}.${format}`;
      const res = await osdkService.uploadInterviewToFoundry(
        session.metadata,
        session.markers,
        audioBlob,
        filename
      );
      setUploadResult(res);
    } catch (err: any) {
      setUploadResult({
        success: false,
        mediaFileRid: '',
        ontologySessionId: '',
        error: err.message,
      });
    } finally {
      setIsUploading(false);
    }
  };

  if (!session) {
    return (
      <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
        Loading finalized interview session...
      </div>
    );
  }

  const { metadata, markers } = session;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? '1rem' : '1.5rem' }}>
      {/* Session Title Card */}
      <div style={{ background: '#1e293b', padding: isMobile ? '1rem' : '1.5rem', borderRadius: '8px', border: '1px solid #334155' }}>
        <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'stretch' : 'flex-start', gap: isMobile ? '0.75rem' : '1rem' }}>
          <div>
            <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: '#10b981', fontWeight: 600, letterSpacing: '0.05em' }}>
              Finalized Recording
            </div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#f8fafc', marginTop: '0.2rem' }}>
              {metadata.title}
            </h2>
            <div style={{ fontSize: '0.9rem', color: '#cbd5e1', marginTop: '0.35rem' }}>
              Event: <strong>{metadata.eventName}</strong> | Topic: <strong>{metadata.topic}</strong> | Location: <strong>{metadata.location}</strong>
            </div>
            <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '0.25rem' }}>
              Duration: <strong>{(session.durationMs / 1000).toFixed(1)}s</strong> | Format: <strong>{format.toUpperCase()}</strong> | File Size: <strong>{audioBlob ? (audioBlob.size / 1024).toFixed(1) : 0} KB</strong>
            </div>
            <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '0.25rem', fontFamily: 'monospace' }}>
              File: <span style={{ color: '#38bdf8' }}>{getFormattedFileBase()}.{format}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartNew}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              background: '#334155',
              color: '#f8fafc',
              border: 'none',
              borderRadius: '6px',
              padding: '0.5rem 0.85rem',
              fontSize: '0.85rem',
              fontWeight: 500,
              cursor: 'pointer'
            }}
          >
            <RotateCcw size={16} /> New Interview
          </button>
        </div>

        {/* Audio Player */}
        {audioUrl && (
          <div style={{ marginTop: '1.5rem', background: '#0f172a', padding: '1rem', borderRadius: '8px', border: '1px solid #334155' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#94a3b8', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
              <Volume2 size={16} color="#38bdf8" /> Playback & Timeline Scrub:
            </div>
            <audio
              ref={audioPlayerRef}
              src={audioUrl}
              controls
              style={{ width: '100%', outline: 'none' }}
            />
          </div>
        )}
      </div>

      {/* Participants & Markers Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(320px, 1fr))', gap: isMobile ? '1rem' : '1.5rem' }}>
        {/* Participants */}
        <div style={{ background: '#1e293b', padding: isMobile ? '1rem' : '1.25rem', borderRadius: '8px', border: '1px solid #334155' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#f8fafc', marginBottom: '1rem' }}>
            Session Participants ({metadata.participants.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {metadata.participants.map((p) => (
              <div key={p.id} style={{ padding: '0.65rem 0.85rem', background: '#0f172a', borderRadius: '6px', border: '1px solid #334155' }}>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#f8fafc' }}>{p.name}</div>
                <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                  {p.role.toUpperCase()} {p.title && `• ${p.title}`} {p.organization && `• ${p.organization}`}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Markers timeline navigation */}
        <div style={{ background: '#1e293b', padding: isMobile ? '1rem' : '1.25rem', borderRadius: '8px', border: '1px solid #334155' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#f8fafc', marginBottom: '0.35rem' }}>
            Timeline Markers ({markers.length})
          </h3>
          <p style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '1rem' }}>
            Click any marker below to seek audio playback, click its category badge to change type, or click the edit icon to update its note.
          </p>
          <ActiveMarkersList
            markers={markers}
            subtopicDetails={metadata.subtopicDetails}
            onMarkerClick={handleMarkerClick}
            onUpdateMarker={handleUpdateMarker}
            onUpdateMarkerCategory={handleUpdateMarkerCategory}
          />
        </div>
      </div>

        {/* Recorder & Media Set Sync */}
      <div style={{ background: '#1e293b', padding: isMobile ? '1rem' : '1.5rem', borderRadius: '8px', border: '1px solid #334155' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#f8fafc', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <CloudUpload size={18} color="#38bdf8" /> Recorder & Media Set Sync
        </h3>
        <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '1.25rem' }}>
          This function is currently disabled. Only the MP3 and JSON downloads are available to transcribe the interview in GENAI or another AI platform.
        </p>

        {uploadResult && uploadResult.success && (
          <div style={{ background: 'rgba(16, 185, 129, 0.15)', border: '1px solid #10b981', color: '#6ee7b7', padding: '1rem', borderRadius: '8px', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600, fontSize: '0.95rem' }}>
              <CheckCircle size={18} /> Successfully Synced!
            </div>
            <div style={{ fontSize: '0.85rem', marginTop: '0.4rem', color: '#cbd5e1' }}>
              <div>Media File RID: <code style={{ color: '#38bdf8' }}>{uploadResult.mediaFileRid}</code></div>
              <div>Ontology Object RID: <code style={{ color: '#38bdf8' }}>{uploadResult.ontologySessionId}</code></div>
              <div>AIP Pipeline Job: <code style={{ color: '#38bdf8' }}>{uploadResult.aipPipelineExecutionId}</code></div>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', flexWrap: 'wrap', gap: '0.75rem' }}>
          <button
            type="button"
            disabled={isSyncDisabled || isUploading || (uploadResult?.success ?? false)}
            onClick={handleSyncToFoundry}
            title={isSyncDisabled ? 'Direct sync is disabled in standalone mode. Use MP3 or JSON metadata download.' : undefined}
            style={{
              width: isMobile ? '100%' : undefined,
              justifyContent: 'center',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: isSyncDisabled ? '#1e293b' : uploadResult?.success ? '#10b981' : '#2563eb',
              color: isSyncDisabled ? '#64748b' : '#fff',
              border: isSyncDisabled ? '1px solid #334155' : 'none',
              borderRadius: '6px',
              padding: '0.65rem 1.25rem',
              fontWeight: 600,
              fontSize: '0.9rem',
              cursor: isSyncDisabled ? 'not-allowed' : isUploading || uploadResult?.success ? 'default' : 'pointer',
              opacity: isSyncDisabled ? 0.6 : isUploading ? 0.7 : 1,
            }}
          >
            <CloudUpload size={18} color={isSyncDisabled ? '#64748b' : undefined} />
            {isSyncDisabled
              ? 'Sync (Disabled)'
              : isUploading
                ? 'Uploading to Foundry...'
                : uploadResult?.success
                  ? 'Synced to Foundry AIP'
                  : 'Sync to Palantir Foundry'}
          </button>

          <button
            type="button"
            onClick={handleDownloadAudio}
            style={{
              width: isMobile ? '100%' : undefined,
              justifyContent: 'center',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: '#0f172a',
              border: '1px solid #334155',
              color: '#f8fafc',
              borderRadius: '6px',
              padding: '0.65rem 1rem',
              fontWeight: 500,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            <Download size={16} /> Download {format.toUpperCase()}
          </button>

          <button
            type="button"
            onClick={handleDownloadMetadataJSON}
            style={{
              width: isMobile ? '100%' : undefined,
              justifyContent: 'center',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: '#0f172a',
              border: '1px solid #334155',
              color: '#f8fafc',
              borderRadius: '6px',
              padding: '0.65rem 1rem',
              fontWeight: 500,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            <FileText size={16} /> Export JSON Metadata
          </button>

          <button
            type="button"
            onClick={handleCopyPrompt}
            style={{
              width: isMobile ? '100%' : undefined,
              justifyContent: 'center',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: promptCopied ? 'rgba(16, 185, 129, 0.15)' : '#0f172a',
              border: promptCopied ? '1px solid #10b981' : '1px solid #334155',
              color: promptCopied ? '#6ee7b7' : '#f8fafc',
              borderRadius: '6px',
              padding: '0.65rem 1rem',
              fontWeight: 500,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            {promptCopied ? <Check size={16} /> : <Copy size={16} />}
            {promptCopied ? 'Copied AI Prompt!' : 'Copy AI Prompt'}
          </button>

          <button
            type="button"
            onClick={handleDownloadPrompt}
            style={{
              width: isMobile ? '100%' : undefined,
              justifyContent: 'center',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: '#0f172a',
              border: '1px solid #334155',
              color: '#f8fafc',
              borderRadius: '6px',
              padding: '0.65rem 1rem',
              fontWeight: 500,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            <Download size={16} /> Download AI Prompt
          </button>
        </div>
      </div>
    </div>
  );
};
