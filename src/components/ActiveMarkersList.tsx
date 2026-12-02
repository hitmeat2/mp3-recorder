import React from 'react';
import { Sparkles, HelpCircle, CheckSquare, RefreshCw, Bookmark, Trash2 } from 'lucide-react';
import { InterviewMarker, MarkerCategory } from '../types';

interface ActiveMarkersListProps {
  markers: InterviewMarker[];
  onDeleteMarker?: (id: string) => void;
  onMarkerClick?: (timestampMs: number) => void;
}

const getCategoryBadge = (category: MarkerCategory) => {
  switch (category) {
    case 'key_quote':
      return { label: 'Quote', icon: <Sparkles size={12} />, color: '#fbbf24', bg: 'rgba(251, 191, 36, 0.15)' };
    case 'follow_up':
      return { label: 'Follow-up', icon: <HelpCircle size={12} />, color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.15)' };
    case 'action_item':
      return { label: 'Action', icon: <CheckSquare size={12} />, color: '#a855f7', bg: 'rgba(168, 85, 247, 0.15)' };
    case 'topic_change':
      return { label: 'Topic Shift', icon: <RefreshCw size={12} />, color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)' };
    default:
      return { label: 'Note', icon: <Bookmark size={12} />, color: '#94a3b8', bg: 'rgba(148, 163, 184, 0.15)' };
  }
};

export const ActiveMarkersList: React.FC<ActiveMarkersListProps> = ({
  markers,
  onDeleteMarker,
  onMarkerClick,
}) => {
  if (markers.length === 0) {
    return (
      <div style={{ padding: '1.5rem', textAlign: 'center', color: '#64748b', fontSize: '0.85rem', border: '1px dashed #334155', borderRadius: '8px' }}>
        No markers added yet. Tap any category button during the interview to bookmark key moments.
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '280px', overflowY: 'auto' }}>
      {markers.map((marker) => {
        const badge = getCategoryBadge(marker.category);
        return (
          <div
            key={marker.id}
            onClick={() => onMarkerClick && onMarkerClick(marker.timestampMs)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.65rem 0.85rem',
              background: '#0f172a',
              borderRadius: '6px',
              border: '1px solid #334155',
              cursor: onMarkerClick ? 'pointer' : 'default',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
              <span style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: '0.8rem', color: '#38bdf8', background: '#1e293b', padding: '0.2rem 0.4rem', borderRadius: '4px' }}>
                {marker.timestampFormatted}
              </span>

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
              }}>
                {badge.icon}
                {badge.label}
              </span>

              <span style={{ fontSize: '0.85rem', color: '#f8fafc', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {marker.note || <em style={{ color: '#64748b' }}>No notes</em>}
              </span>
            </div>

            {onDeleteMarker && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteMarker(marker.id);
                }}
                style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', padding: '0.2rem' }}
                title="Remove marker"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};
