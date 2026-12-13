import React, { useEffect } from 'react';
import { HelpCircle, X } from 'lucide-react';

interface UserGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UserGuideModal: React.FC<UserGuideModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sectionTitleStyle: React.CSSProperties = {
    fontSize: '0.95rem',
    fontWeight: 700,
    color: '#38bdf8',
    marginBottom: '0.5rem',
    marginTop: '1.15rem',
  };

  const bodyTextStyle: React.CSSProperties = {
    fontSize: '0.84rem',
    color: '#cbd5e1',
    lineHeight: 1.55,
  };

  const cardStyle: React.CSSProperties = {
    background: '#0f172a',
    border: '1px solid #334155',
    borderRadius: '8px',
    padding: '0.85rem 1rem',
    marginTop: '0.5rem',
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="userGuideModalTitle"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(2, 6, 23, 0.78)',
        zIndex: 10000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '760px',
          maxHeight: '85vh',
          background: '#1e293b',
          border: '1px solid #38bdf8',
          borderRadius: '10px',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.65)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '1rem 1.25rem',
            borderBottom: '1px solid #334155',
            background: '#0f172a',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <HelpCircle size={18} color="#38bdf8" />
            <h2 id="userGuideModalTitle" style={{ fontSize: '1.05rem', fontWeight: 700, color: '#f8fafc' }}>
              Standalone — New User Guide
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close New User Guide"
            title="Close"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: '0.25rem',
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div style={{ padding: '1.15rem 1.35rem', overflowY: 'auto' }}>
          <p style={bodyTextStyle}>
            The <strong style={{ color: '#f8fafc' }}>C2IA MP3 Recorder</strong> is an easy-to-use, browser-based recording
            app built for capturing interviews, meetings, and operational debriefs:
          </p>
          <ul style={{ ...bodyTextStyle, paddingLeft: '1.25rem', marginTop: '0.45rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <li><strong style={{ color: '#f8fafc' }}>Safe from loss:</strong> Audio saves to browser storage every 2 seconds for instant crash recovery.</li>
            <li><strong style={{ color: '#f8fafc' }}>Searchable:</strong> Tag quotes, follow-ups, action items, topic shifts, and pre-loaded <code style={{ color: '#2dd4bf' }}>Key Topic</code> subtopics live.</li>
            <li><strong style={{ color: '#f8fafc' }}>Ready for AI Transcription:</strong> Exports timestamp-leading MP3 audio, ordered JSON metadata, and a tailored AI transcriber prompt for GENAI or other AI platforms.</li>
          </ul>

          {/* Step 1 */}
          <h3 style={sectionTitleStyle}>Step 1: Fill Out Pre-Interview Details &amp; Optional Setup (Cogwheel)</h3>
          <div style={cardStyle}>
            <ol style={{ ...bodyTextStyle, paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <li><strong style={{ color: '#f8fafc' }}>Event Name &amp; Topic:</strong> Enter the overarching event/exercise and subject matter.</li>
              <li><strong style={{ color: '#f8fafc' }}>Location / Venue &amp; Participants:</strong> Confirm venue, <strong style={{ color: '#f8fafc' }}>Lead Observer</strong>, <strong style={{ color: '#f8fafc' }}>Primary Respondent</strong>, and add extra respondents if needed.</li>
              <li>
                <strong style={{ color: '#f8fafc' }}>Optional Setup (Cogwheel ⚙️):</strong>
                <ul style={{ paddingLeft: '1.1rem', marginTop: '0.25rem', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                  <li><strong style={{ color: '#e2e8f0' }}>Custom Output File Name:</strong> Overrides the <code style={{ color: '#38bdf8' }}>&lt;Title&gt;</code> portion; the recording timestamp <code style={{ color: '#38bdf8' }}>&lt;YYYYMMDD_HHMMSS&gt;_</code> always leads.</li>
                  <li><strong style={{ color: '#e2e8f0' }}>Subtopics (`*`-Delineated) or Import CSV:</strong> Paste subtopics separated by <code style={{ color: '#38bdf8' }}>*</code>, or import a Learning Demands CSV (<code style={{ color: '#2dd4bf' }}>Short Description</code>, <code style={{ color: '#2dd4bf' }}>Event / Exercise</code>, <code style={{ color: '#2dd4bf' }}>Event-Specific Demand</code>, <code style={{ color: '#2dd4bf' }}>Observation Criteria</code>, <code style={{ color: '#2dd4bf' }}>Assessed Unit</code>, <code style={{ color: '#2dd4bf' }}>Warfighting Function</code>). Quoted commas are preserved and extra columns are dropped.</li>
                </ul>
              </li>
            </ol>
            <pre
              style={{
                marginTop: '0.65rem',
                padding: '0.6rem 0.75rem',
                background: '#020617',
                border: '1px solid #334155',
                borderRadius: '6px',
                fontSize: '0.72rem',
                color: '#94a3b8',
                overflowX: 'auto',
                lineHeight: 1.4,
              }}
            >
{`Short Description,Event / Exercise,Event-Specific Demand,Observation Criteria,Assessed Unit,Warfighting Function
"Satellite Relay Setup, Primary Link",Exercise Iron Compass,"Did the team establish primary SATCOM link within 15 minutes, including backup power?","Link verified green on network status log, generator load confirmed",3rd Signal Detachment,Command and Control`}
            </pre>
          </div>

          {/* Step 2 */}
          <h3 style={sectionTitleStyle}>Step 2: Live Recording Console &amp; In-Flight Markers</h3>
          <div style={cardStyle}>
            <p style={{ ...bodyTextStyle, marginBottom: '0.5rem' }}>
              Click <strong style={{ color: '#f8fafc' }}>Start Interview</strong> and allow microphone access. Watch the input meter (keep levels in the green 30%–70% range) and use quick markers as people speak:
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.4rem', fontSize: '0.8rem', color: '#cbd5e1' }}>
              <div><strong style={{ color: '#fbbf24' }}>Key Quote:</strong> Crucial statement or direct quote</div>
              <div><strong style={{ color: '#38bdf8' }}>Follow-up:</strong> Unclear point to revisit later</div>
              <div><strong style={{ color: '#a855f7' }}>Action Item:</strong> Deliverable, owner, or deadline</div>
              <div><strong style={{ color: '#10b981' }}>Topic Shift:</strong> Move to next agenda subject</div>
              <div><strong style={{ color: '#2dd4bf' }}>Key Topic (Subtopics):</strong> Repeatable CSV / subtopic pills</div>
              <div><strong style={{ color: '#94a3b8' }}>Bookmark:</strong> General timestamped note</div>
            </div>
            <p style={{ ...bodyTextStyle, marginTop: '0.55rem' }}>
              <strong style={{ color: '#f8fafc' }}>Pro Tips:</strong> Hover over any CSV-backed subtopic pill or <code style={{ color: '#2dd4bf' }}>Key Topic</code> marker (or tap its <strong style={{ color: '#2dd4bf' }}>i</strong> icon on Mobile Standalone) to view its demand and criteria. Click any marker&apos;s category badge to change its type, or click the <strong style={{ color: '#f8fafc' }}>Pencil</strong> icon to edit its note during or after recording.
            </p>
          </div>

          {/* Step 3 */}
          <h3 style={sectionTitleStyle}>Step 3: Review, Playback &amp; AI Export</h3>
          <div style={cardStyle}>
            <ul style={{ ...bodyTextStyle, paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
              <li><strong style={{ color: '#f8fafc' }}>Jump to Moments:</strong> Click any marker in the timeline list to seek audio playback straight to that second.</li>
              <li><strong style={{ color: '#f8fafc' }}>Download MP3 &amp; JSON:</strong> Saves <code style={{ color: '#38bdf8' }}>&lt;YYYYMMDD_HHMMSS&gt;_&lt;Title|CustomName&gt;.mp3</code> and ordered <code style={{ color: '#38bdf8' }}>_metadata.json</code> (including <code style={{ color: '#38bdf8' }}>session.subtopicDetails</code>).</li>
              <li><strong style={{ color: '#f8fafc' }}>Copy / Download AI Prompt:</strong> Grabs the ready-to-paste transcriber LLM prompt (<code style={{ color: '#38bdf8' }}>_prompt.txt</code>) enforcing marker priorities for GENAI or other AI platforms.</li>
            </ul>
          </div>

          {/* Crash Recovery */}
          <h3 style={sectionTitleStyle}>Crash Recovery</h3>
          <p style={bodyTextStyle}>
            If your browser tab closes unexpectedly mid-interview, reopen the app and click <strong style={{ color: '#f59e0b' }}>Recover &amp; Review</strong> on the amber banner to assemble all 2-second slices and markers saved up to the crash point.
          </p>
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '0.75rem 1.25rem',
            borderTop: '1px solid #334155',
            background: '#0f172a',
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              background: '#2563eb',
              color: '#ffffff',
              border: 'none',
              borderRadius: '6px',
              padding: '0.45rem 1rem',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
