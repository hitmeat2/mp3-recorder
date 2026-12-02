import React, { useState } from 'react';
import { Bookmark, Sparkles, HelpCircle, CheckSquare, RefreshCw } from 'lucide-react';
import { MarkerCategory, InterviewMarker } from '../types';

interface MarkerBarProps {
  sessionId: string;
  elapsedMs: number;
  formatTime: (ms: number) => string;
  onAddMarker: (marker: InterviewMarker) => void;
  disabled?: boolean;
}

const CATEGORIES: Array<{
  category: MarkerCategory;
  label: string;
  icon: React.ReactNode;
  color: string;
  border: string;
  bg: string;
}> = [
  {
    category: 'key_quote',
    label: 'Key Quote',
    icon: <Sparkles size={14} />,
    color: '#fbbf24',
    border: 'rgba(251, 191, 36, 0.4)',
    bg: 'rgba(251, 191, 36, 0.12)',
  },
  {
    category: 'follow_up',
    label: 'Follow-up',
    icon: <HelpCircle size={14} />,
    color: '#38bdf8',
    border: 'rgba(56, 189, 248, 0.4)',
    bg: 'rgba(56, 189, 248, 0.12)',
  },
  {
    category: 'action_item',
    label: 'Action Item',
    icon: <CheckSquare size={14} />,
    color: '#a855f7',
    border: 'rgba(168, 85, 247, 0.4)',
    bg: 'rgba(168, 85, 247, 0.12)',
  },
  {
    category: 'topic_change',
    label: 'Topic Shift',
    icon: <RefreshCw size={14} />,
    color: '#10b981',
    border: 'rgba(16, 185, 129, 0.4)',
    bg: 'rgba(16, 185, 129, 0.12)',
  },
  {
    category: 'custom',
    label: 'Note / Bookmark',
    icon: <Bookmark size={14} />,
    color: '#94a3b8',
    border: 'rgba(148, 163, 184, 0.4)',
    bg: 'rgba(148, 163, 184, 0.12)',
  },
];

export const MarkerBar: React.FC<MarkerBarProps> = ({
  sessionId,
  elapsedMs,
  formatTime,
  onAddMarker,
  disabled,
}) => {
  const [quickNote, setQuickNote] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<MarkerCategory>('key_quote');

  const handleCreateMarker = (cat?: MarkerCategory) => {
    if (disabled) return;
    const activeCategory = cat || selectedCategory;

    const marker: InterviewMarker = {
      id: `m_${Date.now()}`,
      sessionId,
      timestampMs: elapsedMs,
      timestampFormatted: formatTime(elapsedMs),
      category: activeCategory,
      note: quickNote.trim(),
      createdAt: new Date().toISOString(),
    };

    onAddMarker(marker);
    setQuickNote('');
  };

  return (
    <div style={{ background: '#1e293b', padding: '1.25rem', borderRadius: '8px', border: '1px solid #334155' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          In-Flight Timeline Markers
        </span>
        <span style={{ fontSize: '0.85rem', color: '#38bdf8', fontFamily: 'monospace' }}>
          Current: {formatTime(elapsedMs)}
        </span>
      </div>

      {/* Category One-Click Buttons */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
        {CATEGORIES.map((cat) => (
          <button
            key={cat.category}
            type="button"
            disabled={disabled}
            onClick={() => {
              setSelectedCategory(cat.category);
              handleCreateMarker(cat.category);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              background: cat.bg,
              border: `1px solid ${cat.border}`,
              color: cat.color,
              padding: '0.45rem 0.75rem',
              borderRadius: '6px',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: disabled ? 'not-allowed' : 'pointer',
              opacity: disabled ? 0.6 : 1,
              transition: 'transform 0.1s ease',
            }}
          >
            {cat.icon}
            {cat.label}
          </button>
        ))}
      </div>

      {/* Optional Note input */}
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <input
          id="quickMarkerNote"
          name="quickMarkerNote"
          aria-label="Optional note for next marker"
          type="text"
          placeholder="Optional note for next marker (or press any button above)..."
          disabled={disabled}
          value={quickNote}
          onChange={(e) => setQuickNote(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleCreateMarker();
            }
          }}
          style={{
            flex: 1,
            background: '#0f172a',
            border: '1px solid #334155',
            borderRadius: '6px',
            padding: '0.55rem 0.75rem',
            color: '#f8fafc',
            fontSize: '0.85rem',
          }}
        />
        <button
          type="button"
          disabled={disabled}
          onClick={() => handleCreateMarker()}
          style={{
            background: '#334155',
            color: '#f8fafc',
            border: 'none',
            borderRadius: '6px',
            padding: '0.55rem 1rem',
            fontSize: '0.85rem',
            fontWeight: 500,
            cursor: disabled ? 'not-allowed' : 'pointer',
          }}
        >
          Tag Marker
        </button>
      </div>
    </div>
  );
};
