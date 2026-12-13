import React from 'react';
import { SubtopicDetail } from '../types';

interface SubtopicHoverCardProps {
  detail: SubtopicDetail;
  anchorRect: DOMRect;
}

export const hasSubtopicSupportingInfo = (detail?: SubtopicDetail): detail is SubtopicDetail => {
  if (!detail) return false;
  return Boolean(
    detail.event || detail.demand || detail.criteria || detail.unit || detail.warfightingFunction
  );
};

export const findSubtopicDetail = (
  subtopicDetails: SubtopicDetail[] | undefined,
  subtopicText: string
): SubtopicDetail | undefined => {
  if (!subtopicDetails || subtopicDetails.length === 0) return undefined;
  const target = subtopicText.trim().toLowerCase();
  return subtopicDetails.find((d) => d.subtopic.trim().toLowerCase() === target);
};

export const SubtopicHoverCard: React.FC<SubtopicHoverCardProps> = ({ detail, anchorRect }) => {
  if (!hasSubtopicSupportingInfo(detail) || typeof window === 'undefined') {
    return null;
  }

  const cardWidth = 340;
  const left = Math.max(8, Math.min(anchorRect.left, window.innerWidth - cardWidth - 12));
  const openAbove = anchorRect.bottom + 210 > window.innerHeight && anchorRect.top > 210;
  const top = openAbove ? Math.max(8, anchorRect.top - 8) : anchorRect.bottom + 6;

  return (
    <div
      role="tooltip"
      style={{
        position: 'fixed',
        top,
        left,
        transform: openAbove ? 'translateY(-100%)' : 'none',
        width: `${cardWidth}px`,
        maxWidth: 'calc(100vw - 16px)',
        background: '#020617',
        border: '1px solid #38bdf8',
        borderRadius: '8px',
        padding: '0.75rem 0.9rem',
        boxShadow: '0 12px 28px rgba(0, 0, 0, 0.55)',
        zIndex: 9999,
        pointerEvents: 'none',
        color: '#f8fafc',
        fontSize: '0.78rem',
        lineHeight: 1.45,
      }}
    >
      <div style={{ fontWeight: 700, color: '#2dd4bf', marginBottom: '0.45rem', fontSize: '0.82rem' }}>
        {detail.subtopic}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
        {detail.event && (
          <div>
            <span style={{ color: '#94a3b8', fontWeight: 600 }}>Event / Exercise: </span>
            <span style={{ color: '#e2e8f0' }}>{detail.event}</span>
          </div>
        )}
        {detail.demand && (
          <div>
            <span style={{ color: '#94a3b8', fontWeight: 600 }}>Event-Specific Demand: </span>
            <span style={{ color: '#e2e8f0' }}>{detail.demand}</span>
          </div>
        )}
        {detail.criteria && (
          <div>
            <span style={{ color: '#94a3b8', fontWeight: 600 }}>Observation Criteria: </span>
            <span style={{ color: '#e2e8f0' }}>{detail.criteria}</span>
          </div>
        )}
        {(detail.unit || detail.warfightingFunction) && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.15rem', paddingTop: '0.3rem', borderTop: '1px solid #1e293b' }}>
            {detail.unit && (
              <div>
                <span style={{ color: '#94a3b8', fontWeight: 600 }}>Assessed Unit: </span>
                <span style={{ color: '#38bdf8' }}>{detail.unit}</span>
              </div>
            )}
            {detail.warfightingFunction && (
              <div>
                <span style={{ color: '#94a3b8', fontWeight: 600 }}>WFF: </span>
                <span style={{ color: '#38bdf8' }}>{detail.warfightingFunction}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
