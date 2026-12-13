import React from 'react';
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';
import { ActiveSessionRecord } from '../types';
import { isMobileVariant } from '../utils/appVariant';

interface RecoveryBannerProps {
  session: ActiveSessionRecord;
  onRecover: () => void;
  onDiscard: () => void;
}

export const RecoveryBanner: React.FC<RecoveryBannerProps> = ({
  session,
  onRecover,
  onDiscard,
}) => {
  const isMobile = isMobileVariant();
  const dateStr = new Date(session.startedAt).toLocaleString();

  return (
    <div style={{
      background: 'rgba(245, 158, 11, 0.12)',
      border: '1px solid #f59e0b',
      borderRadius: '8px',
      padding: '1rem 1.25rem',
      marginBottom: '1.5rem',
      display: 'flex',
      flexDirection: isMobile ? 'column' : 'row',
      alignItems: isMobile ? 'stretch' : 'center',
      justifyContent: 'space-between',
      gap: '1rem',
      color: '#fef3c7'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <AlertTriangle color="#f59e0b" size={24} />
        <div>
          <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>
            Unsaved Interview Recovered from Browser Storage
          </div>
          <div style={{ fontSize: '0.85rem', color: '#cbd5e1' }}>
            Started: <strong>{dateStr}</strong> | Chunks: <strong>{session.chunkCount}</strong> | Format: <strong>{session.format.toUpperCase()}</strong>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', width: isMobile ? '100%' : 'auto' }}>
        <button
          onClick={onRecover}
          style={{
            flex: isMobile ? 1 : undefined,
            justifyContent: 'center',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            background: '#f59e0b',
            color: '#1e293b',
            border: 'none',
            borderRadius: '6px',
            padding: '0.5rem 0.85rem',
            fontWeight: 600,
            fontSize: '0.85rem',
            cursor: 'pointer'
          }}
        >
          <RotateCcw size={16} /> Recover & Review
        </button>
        <button
          onClick={onDiscard}
          style={{
            flex: isMobile ? 1 : undefined,
            justifyContent: 'center',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            background: 'transparent',
            color: '#ef4444',
            border: '1px solid rgba(239, 68, 68, 0.4)',
            borderRadius: '6px',
            padding: '0.5rem 0.85rem',
            fontWeight: 500,
            fontSize: '0.85rem',
            cursor: 'pointer'
          }}
        >
          <Trash2 size={16} /> Discard
        </button>
      </div>
    </div>
  );
};
