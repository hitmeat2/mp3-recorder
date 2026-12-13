import React, { useState } from 'react';
import { Bookmark, Sparkles, HelpCircle, CheckSquare, RefreshCw, ChevronDown, ChevronRight, Tag, Info } from 'lucide-react';
import { MarkerCategory, InterviewMarker, SubtopicDetail } from '../types';
import { SubtopicHoverCard, findSubtopicDetail, hasSubtopicSupportingInfo } from './SubtopicHoverCard';
import { isMobileVariant } from '../utils/appVariant';

interface MarkerBarProps {
  sessionId: string;
  elapsedMs: number;
  formatTime: (ms: number) => string;
  onAddMarker: (marker: InterviewMarker) => void;
  subtopics?: string[];
  subtopicDetails?: SubtopicDetail[];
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
  subtopics = [],
  subtopicDetails,
  disabled,
}) => {
  const isMobile = isMobileVariant();
  const [quickNote, setQuickNote] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<MarkerCategory>('key_quote');
  const [subtopicsOpen, setSubtopicsOpen] = useState(true);
  const [hoveredSubtopic, setHoveredSubtopic] = useState<{ detail: SubtopicDetail; rect: DOMRect } | null>(null);

  const handleCreateMarker = (cat?: MarkerCategory) => {
    if (disabled) return;
    const activeCategory = cat || selectedCategory;

    const marker: InterviewMarker = {
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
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

  const handleSelectSubtopic = (subtopic: string) => {
    if (disabled) return;

    const marker: InterviewMarker = {
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sessionId,
      timestampMs: elapsedMs,
      timestampFormatted: formatTime(elapsedMs),
      category: 'key_topic',
      note: subtopic,
      createdAt: new Date().toISOString(),
    };

    onAddMarker(marker);
  };

  return (
    <div style={{ background: '#1e293b', padding: isMobile ? '1rem' : '1.25rem', borderRadius: '8px', border: '1px solid #334155' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          In-Flight Timeline Markers
        </span>
        <span style={{ fontSize: '0.85rem', color: '#38bdf8', fontFamily: 'monospace' }}>
          Current: {formatTime(elapsedMs)}
        </span>
      </div>

      {/* Category One-Click Buttons */}
      <div
        style={
          isMobile
            ? { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.5rem', marginBottom: '0.75rem' }
            : { display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }
        }
      >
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
              justifyContent: isMobile ? 'center' : 'flex-start',
              gap: '0.35rem',
              background: cat.bg,
              border: `1px solid ${cat.border}`,
              color: cat.color,
              padding: isMobile ? '0.65rem 0.7rem' : '0.45rem 0.75rem',
              borderRadius: '6px',
              fontSize: isMobile ? '0.85rem' : '0.8rem',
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

      {/* Subtopics quick-tag buttons (just above Optional note input, collapsible, expanded by default) */}
      {subtopics.length > 0 && (
        <div style={{ marginBottom: '0.75rem', paddingTop: '0.65rem', borderTop: '1px solid #334155' }}>
          <button
            type="button"
            onClick={() => setSubtopicsOpen((prev) => !prev)}
            aria-expanded={subtopicsOpen}
            aria-label="Toggle subtopics section"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
              background: 'transparent',
              border: 'none',
              padding: 0,
              fontSize: '0.75rem',
              fontWeight: 600,
              color: '#94a3b8',
              marginBottom: subtopicsOpen ? '0.45rem' : 0,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              cursor: 'pointer',
            }}
          >
            {subtopicsOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            Subtopics (Tag as Key Topic) ({subtopics.length})
          </button>
          {subtopicsOpen && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {subtopics.map((sub, idx) => {
                const detail = findSubtopicDetail(subtopicDetails, sub);
                const hasInfo = hasSubtopicSupportingInfo(detail);
                return (
                  <div key={`${sub}_${idx}`} style={{ display: 'inline-flex', alignItems: 'stretch', gap: '0.25rem' }}>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleSelectSubtopic(sub)}
                      onMouseEnter={(e) => {
                        if (!isMobile && hasInfo && detail) {
                          setHoveredSubtopic({ detail, rect: e.currentTarget.getBoundingClientRect() });
                        }
                      }}
                      onMouseLeave={() => {
                        if (!isMobile) setHoveredSubtopic(null);
                      }}
                      onFocus={(e) => {
                        if (!isMobile && hasInfo && detail) {
                          setHoveredSubtopic({ detail, rect: e.currentTarget.getBoundingClientRect() });
                        }
                      }}
                      onBlur={() => {
                        if (!isMobile) setHoveredSubtopic(null);
                      }}
                      title={hasInfo ? undefined : `Tag Key Topic marker: ${sub}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        background: 'rgba(45, 212, 191, 0.12)',
                        border: '1px solid rgba(45, 212, 191, 0.4)',
                        color: '#2dd4bf',
                        padding: isMobile ? '0.5rem 0.75rem' : '0.35rem 0.65rem',
                        borderRadius: '6px',
                        fontSize: isMobile ? '0.82rem' : '0.8rem',
                        fontWeight: 500,
                        cursor: disabled ? 'not-allowed' : 'pointer',
                        opacity: disabled ? 0.6 : 1,
                      }}
                    >
                      <Tag size={12} />
                      {sub}
                    </button>
                    {isMobile && hasInfo && detail && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const rect = e.currentTarget.getBoundingClientRect();
                          setHoveredSubtopic((prev) =>
                            prev?.detail.subtopic === detail.subtopic ? null : { detail, rect }
                          );
                        }}
                        aria-label={`Inspect ${sub} details`}
                        title="Tap to view CSV supporting details"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: 'rgba(45, 212, 191, 0.18)',
                          border: '1px solid rgba(45, 212, 191, 0.45)',
                          color: '#2dd4bf',
                          borderRadius: '6px',
                          padding: '0 0.55rem',
                          cursor: 'pointer',
                        }}
                      >
                        <Info size={14} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {hoveredSubtopic && (
            <SubtopicHoverCard detail={hoveredSubtopic.detail} anchorRect={hoveredSubtopic.rect} />
          )}
        </div>
      )}

      {/* Optional Note input */}
      <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '0.5rem' }}>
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
            padding: isMobile ? '0.65rem 0.75rem' : '0.55rem 0.75rem',
            color: '#f8fafc',
            fontSize: '0.85rem',
          }}
        />
        <button
          type="button"
          disabled={disabled}
          onClick={() => handleCreateMarker()}
          style={{
            width: isMobile ? '100%' : undefined,
            background: '#334155',
            color: '#f8fafc',
            border: 'none',
            borderRadius: '6px',
            padding: isMobile ? '0.7rem 1rem' : '0.55rem 1rem',
            fontSize: isMobile ? '0.9rem' : '0.85rem',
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
