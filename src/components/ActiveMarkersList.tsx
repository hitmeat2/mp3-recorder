import React, { useState } from 'react';
import { Sparkles, HelpCircle, CheckSquare, RefreshCw, Bookmark, Trash2, Pencil, Check, X, Tag, Info } from 'lucide-react';
import { InterviewMarker, MarkerCategory, SubtopicDetail } from '../types';
import { SubtopicHoverCard, findSubtopicDetail, hasSubtopicSupportingInfo } from './SubtopicHoverCard';
import { isMobileVariant } from '../utils/appVariant';

interface ActiveMarkersListProps {
  markers: InterviewMarker[];
  subtopicDetails?: SubtopicDetail[];
  onDeleteMarker?: (id: string) => void;
  onUpdateMarker?: (id: string, note: string) => void;
  onUpdateMarkerCategory?: (id: string, category: MarkerCategory) => void;
  onMarkerClick?: (timestampMs: number) => void;
}

const CATEGORY_OPTIONS: Array<{
  category: MarkerCategory;
  badgeLabel: string;
  buttonLabel: string;
  icon: React.ReactNode;
  color: string;
  bg: string;
  border: string;
}> = [
  {
    category: 'key_quote',
    badgeLabel: 'Quote',
    buttonLabel: 'Key Quote',
    icon: <Sparkles size={12} />,
    color: '#fbbf24',
    bg: 'rgba(251, 191, 36, 0.15)',
    border: 'rgba(251, 191, 36, 0.45)',
  },
  {
    category: 'follow_up',
    badgeLabel: 'Follow-up',
    buttonLabel: 'Follow-up',
    icon: <HelpCircle size={12} />,
    color: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.15)',
    border: 'rgba(56, 189, 248, 0.45)',
  },
  {
    category: 'action_item',
    badgeLabel: 'Action',
    buttonLabel: 'Action Item',
    icon: <CheckSquare size={12} />,
    color: '#a855f7',
    bg: 'rgba(168, 85, 247, 0.15)',
    border: 'rgba(168, 85, 247, 0.45)',
  },
  {
    category: 'topic_change',
    badgeLabel: 'Topic Shift',
    buttonLabel: 'Topic Shift',
    icon: <RefreshCw size={12} />,
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.15)',
    border: 'rgba(16, 185, 129, 0.45)',
  },
  {
    category: 'custom',
    badgeLabel: 'Note',
    buttonLabel: 'Note / Bookmark',
    icon: <Bookmark size={12} />,
    color: '#94a3b8',
    bg: 'rgba(148, 163, 184, 0.15)',
    border: 'rgba(148, 163, 184, 0.45)',
  },
  {
    category: 'key_topic',
    badgeLabel: 'Key Topic',
    buttonLabel: 'Key Topic',
    icon: <Tag size={12} />,
    color: '#2dd4bf',
    bg: 'rgba(45, 212, 191, 0.15)',
    border: 'rgba(45, 212, 191, 0.45)',
  },
];

const getCategoryBadge = (category: MarkerCategory) => {
  const found = CATEGORY_OPTIONS.find((opt) => opt.category === category);
  if (found) {
    return { label: found.badgeLabel, icon: found.icon, color: found.color, bg: found.bg, border: found.border };
  }
  return { label: 'Note', icon: <Bookmark size={12} />, color: '#94a3b8', bg: 'rgba(148, 163, 184, 0.15)', border: 'rgba(148, 163, 184, 0.45)' };
};

export const ActiveMarkersList: React.FC<ActiveMarkersListProps> = ({
  markers,
  subtopicDetails,
  onDeleteMarker,
  onUpdateMarker,
  onUpdateMarkerCategory,
  onMarkerClick,
}) => {
  const isMobile = isMobileVariant();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [hoveredDetail, setHoveredDetail] = useState<{ detail: SubtopicDetail; rect: DOMRect } | null>(null);

  if (markers.length === 0) {
    return (
      <div style={{ padding: '1.5rem', textAlign: 'center', color: '#64748b', fontSize: '0.85rem', border: '1px dashed #334155', borderRadius: '8px' }}>
        No markers added yet. Tap any category button during the interview to bookmark key moments.
      </div>
    );
  }

  const sortedMarkers = [...markers].sort((a, b) => a.timestampMs - b.timestampMs);

  const startEditing = (e: React.MouseEvent, marker: InterviewMarker) => {
    e.stopPropagation();
    setEditingId(marker.id);
    setDraftNote(marker.note || '');
  };

  const saveEditing = (e: React.SyntheticEvent, id: string) => {
    e.stopPropagation();
    if (onUpdateMarker) {
      onUpdateMarker(id, draftNote.trim());
    }
    setEditingId(null);
    setDraftNote('');
  };

  const cancelEditing = (e: React.SyntheticEvent) => {
    e.stopPropagation();
    setEditingId(null);
    setDraftNote('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '280px', overflowY: 'auto' }}>
      {sortedMarkers.map((marker) => {
        const badge = getCategoryBadge(marker.category);
        const isEditing = editingId === marker.id;
        const isPickingCategory = editingCategoryId === marker.id;
        const markerSubtopicDetail =
          marker.category === 'key_topic' ? findSubtopicDetail(subtopicDetails, marker.note) : undefined;
        const showHoverDetail = hasSubtopicSupportingInfo(markerSubtopicDetail);

        return (
          <div
            key={marker.id}
            onClick={() => !isEditing && !isPickingCategory && onMarkerClick && onMarkerClick(marker.timestampMs)}
            onMouseEnter={(e) => {
              if (!isMobile && showHoverDetail && markerSubtopicDetail) {
                setHoveredDetail({ detail: markerSubtopicDetail, rect: e.currentTarget.getBoundingClientRect() });
              }
            }}
            onMouseLeave={() => {
              if (!isMobile) setHoveredDetail(null);
            }}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
              padding: '0.65rem 0.85rem',
              background: '#0f172a',
              borderRadius: '6px',
              border: isEditing || isPickingCategory ? '1px solid #38bdf8' : '1px solid #334155',
              cursor: !isEditing && !isPickingCategory && onMarkerClick ? 'pointer' : 'default',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0, flex: 1 }}>
                <span style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: '0.8rem', color: '#38bdf8', background: '#1e293b', padding: '0.2rem 0.4rem', borderRadius: '4px', flexShrink: 0 }}>
                  {marker.timestampFormatted}
                </span>

                {onUpdateMarkerCategory ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingCategoryId((prev) => (prev === marker.id ? null : marker.id));
                    }}
                    aria-expanded={isPickingCategory}
                    aria-label="Change marker category"
                    title="Click to change marker category"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      color: badge.color,
                      background: badge.bg,
                      border: isPickingCategory ? `1px solid ${badge.color}` : '1px solid transparent',
                      padding: '0.15rem 0.45rem',
                      borderRadius: '4px',
                      flexShrink: 0,
                      cursor: 'pointer',
                    }}
                  >
                    {badge.icon}
                    {badge.label}
                  </button>
                ) : (
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: badge.color,
                    background: badge.bg,
                    padding: '0.15rem 0.45rem',
                    borderRadius: '4px',
                    flexShrink: 0,
                  }}>
                    {badge.icon}
                    {badge.label}
                  </span>
                )}

                {isEditing ? (
                  <input
                    id={`editMarkerNote_${marker.id}`}
                    name={`editMarkerNote_${marker.id}`}
                    aria-label="Edit marker note"
                    type="text"
                    autoFocus
                    value={draftNote}
                    placeholder="Enter marker note..."
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setDraftNote(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        saveEditing(e, marker.id);
                      } else if (e.key === 'Escape') {
                        e.preventDefault();
                        cancelEditing(e);
                      }
                    }}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      background: '#1e293b',
                      border: '1px solid #38bdf8',
                      borderRadius: '4px',
                      padding: '0.25rem 0.5rem',
                      color: '#f8fafc',
                      fontSize: '0.85rem',
                    }}
                  />
                ) : (
                  <span style={{ fontSize: '0.85rem', color: '#f8fafc', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {marker.note || <em style={{ color: '#64748b' }}>No notes</em>}
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', flexShrink: 0 }}>
                {isMobile && showHoverDetail && markerSubtopicDetail && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const rect = e.currentTarget.getBoundingClientRect();
                      setHoveredDetail((prev) =>
                        prev?.detail.subtopic === markerSubtopicDetail.subtopic ? null : { detail: markerSubtopicDetail, rect }
                      );
                    }}
                    style={{ background: 'transparent', border: 'none', color: '#2dd4bf', cursor: 'pointer', padding: '0.35rem' }}
                    title="View subtopic supporting info"
                    aria-label="Inspect subtopic details"
                  >
                    <Info size={15} />
                  </button>
                )}
                {isEditing ? (
                  <>
                    <button
                      type="button"
                      onClick={(e) => saveEditing(e, marker.id)}
                      style={{ background: 'transparent', border: 'none', color: '#10b981', cursor: 'pointer', padding: '0.2rem' }}
                      title="Save note"
                      aria-label="Save marker note"
                    >
                      <Check size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={cancelEditing}
                      style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '0.2rem' }}
                      title="Cancel"
                      aria-label="Cancel editing marker note"
                    >
                      <X size={14} />
                    </button>
                  </>
                ) : (
                  <>
                    {onUpdateMarker && (
                      <button
                        type="button"
                        onClick={(e) => startEditing(e, marker)}
                        style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '0.2rem' }}
                        title="Edit note"
                        aria-label="Edit marker note"
                      >
                        <Pencil size={14} />
                      </button>
                    )}
                    {onDeleteMarker && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteMarker(marker.id);
                        }}
                        style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', padding: '0.2rem' }}
                        title="Remove marker"
                        aria-label="Remove marker"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {isPickingCategory && onUpdateMarkerCategory && (
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '0.35rem',
                  paddingTop: '0.45rem',
                  borderTop: '1px solid #1e293b',
                }}
              >
                {CATEGORY_OPTIONS.map((opt) => {
                  const isCurrent = marker.category === opt.category;
                  return (
                    <button
                      key={opt.category}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateMarkerCategory(marker.id, opt.category);
                        setEditingCategoryId(null);
                      }}
                      aria-label={`Set category to ${opt.buttonLabel}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        color: opt.color,
                        background: opt.bg,
                        border: isCurrent ? `1px solid ${opt.color}` : `1px solid ${opt.border}`,
                        padding: '0.2rem 0.5rem',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        opacity: isCurrent ? 1 : 0.85,
                      }}
                    >
                      {opt.icon}
                      {opt.buttonLabel}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
      {hoveredDetail && (
        <SubtopicHoverCard detail={hoveredDetail.detail} anchorRect={hoveredDetail.rect} />
      )}
    </div>
  );
};
