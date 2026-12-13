import React, { useState, useRef } from 'react';
import { User, Users, Calendar, MapPin, Tag, Plus, Trash2, ArrowRight, Settings, X, Upload, FileSpreadsheet, HelpCircle } from 'lucide-react';
import { InterviewMetadata, Participant, SubtopicDetail } from '../types';
import { parseLearningDemandsCsv } from '../utils/csvParser';
import { SubtopicHoverCard, findSubtopicDetail, hasSubtopicSupportingInfo } from './SubtopicHoverCard';
import { UserGuideModal } from './UserGuideModal';
import { isMobileVariant } from '../utils/appVariant';

interface MetadataFormProps {
  initialMetadata?: Partial<InterviewMetadata>;
  onSubmit: (metadata: InterviewMetadata) => void;
}

export const MetadataForm: React.FC<MetadataFormProps> = ({
  initialMetadata,
  onSubmit,
}) => {
  const isMobile = isMobileVariant();
  // Read pre-fill parameters from URL query string (enables dynamic Workshop context binding)
  const queryParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;

  const [eventName, setEventName] = useState(initialMetadata?.eventName || queryParams?.get('eventName') || '');
  const [topic, setTopic] = useState(initialMetadata?.topic || queryParams?.get('topic') || '');
  const [location, setLocation] = useState(initialMetadata?.location || queryParams?.get('location') || 'Pope Hall Room 110 / Virtual');
  const [scheduledStartTime, setScheduledStartTime] = useState(
    initialMetadata?.scheduledStartTime || queryParams?.get('startTime') || new Date().toISOString().slice(0, 16)
  );
  const [description, setDescription] = useState(initialMetadata?.description || queryParams?.get('description') || '');

  // Interviewer(s)
  const [interviewerName, setInterviewerName] = useState(queryParams?.get('interviewerName') || 'Observer');
  const [interviewerTitle, setInterviewerTitle] = useState(queryParams?.get('interviewerTitle') || 'Senior Observer');

  // Primary Interviewee
  const [primaryName, setPrimaryName] = useState(queryParams?.get('primaryName') || '');
  const [primaryTitle, setPrimaryTitle] = useState(queryParams?.get('primaryTitle') || '');
  const [primaryOrg, setPrimaryOrg] = useState(queryParams?.get('primaryOrg') || '');

  // Setup / Output Options
  const [showSetup, setShowSetup] = useState(false);
  const [showUserGuide, setShowUserGuide] = useState(false);
  const [outputFileName, setOutputFileName] = useState(
    initialMetadata?.outputFileName || queryParams?.get('outputFileName') || ''
  );
  const [subtopicsInput, setSubtopicsInput] = useState(
    initialMetadata?.subtopics?.length
      ? initialMetadata.subtopics.map((s) => `* ${s}`).join('\n')
      : queryParams?.get('subtopics') || ''
  );
  const [csvDetails, setCsvDetails] = useState<SubtopicDetail[]>(
    initialMetadata?.subtopicDetails || []
  );
  const [csvFileName, setCsvFileName] = useState<string>('');
  const [csvError, setCsvError] = useState<string | null>(null);
  const [hoveredChip, setHoveredChip] = useState<{ detail: SubtopicDetail; rect: DOMRect } | null>(null);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  // Additional Interviewees
  const [extraInterviewees, setExtraInterviewees] = useState<Array<{ name: string; title: string; org: string }>>([]);

  const parseSubtopics = (raw: string): string[] =>
    raw
      .split('*')
      .map((s) => s.trim())
      .filter(Boolean);

  const parsedSubtopics = parseSubtopics(subtopicsInput);

  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const result = parseLearningDemandsCsv(text);
      setCsvDetails(result.items);
      setCsvFileName(file.name);
      setCsvError(null);
      setSubtopicsInput(result.items.map((item) => `* ${item.subtopic}`).join('\n'));
      if (result.defaultEventName) {
        setEventName(result.defaultEventName);
      }
      if (result.defaultPrimaryOrg) {
        setPrimaryOrg(result.defaultPrimaryOrg);
      }
    } catch (err: any) {
      setCsvError(err?.message || 'Failed to parse CSV file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleClearCsv = () => {
    setCsvDetails([]);
    setCsvFileName('');
    setCsvError(null);
  };

  const sanitizeFileSlug = (val: string): string =>
    val
      .trim()
      .replace(/\.(mp3|webm|json)$/i, '')
      .replace(/[^a-z0-9_-]/gi, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '');

  const customSlugPreview = sanitizeFileSlug(outputFileName);
  const previewStamp = (() => {
    const now = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  })();

  const addInterviewee = () => {
    setExtraInterviewees([...extraInterviewees, { name: '', title: '', org: '' }]);
  };

  const removeInterviewee = (idx: number) => {
    setExtraInterviewees(extraInterviewees.filter((_, i) => i !== idx));
  };

  const updateExtraInterviewee = (idx: number, field: string, val: string) => {
    const updated = [...extraInterviewees];
    (updated[idx] as any)[field] = val;
    setExtraInterviewees(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const participants: Participant[] = [
      {
        id: `p_lead_${Date.now()}`,
        name: interviewerName.trim() || 'Interviewer',
        role: 'interviewer',
        title: interviewerTitle.trim(),
      },
      {
        id: `p_primary_${Date.now()}`,
        name: primaryName.trim() || 'Primary Respondent',
        role: 'respondent',
        title: primaryTitle.trim(),
        organization: primaryOrg.trim(),
      },
      ...extraInterviewees
        .filter((ei) => ei.name.trim().length > 0)
        .map((ei, i) => ({
          id: `p_extra_${Date.now()}_${i}`,
          name: ei.name.trim(),
          role: 'respondent' as const,
          title: ei.title.trim(),
          organization: ei.org.trim(),
        })),
    ];

    const activeSubtopicDetails = parsedSubtopics
      .map((s) => findSubtopicDetail(csvDetails, s))
      .filter((d): d is SubtopicDetail => Boolean(d));

    const sessionId = `interview_${Date.now().toString(36)}`;
    const metadata: InterviewMetadata = {
      sessionId,
      title: eventName ? `${eventName} — ${topic || 'Interview'}` : `Interview Session (${new Date().toLocaleDateString()})`,
      eventName: eventName.trim(),
      topic: topic.trim(),
      description: description.trim(),
      location: location.trim(),
      scheduledStartTime,
      participants,
      ...(outputFileName.trim() ? { outputFileName: outputFileName.trim() } : {}),
      ...(parsedSubtopics.length > 0 ? { subtopics: parsedSubtopics } : {}),
      ...(activeSubtopicDetails.length > 0 ? { subtopicDetails: activeSubtopicDetails } : {}),
    };

    onSubmit(metadata);
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? '1rem' : '1.5rem' }}>
      {/* Session & Event Card */}
      <div style={{ background: '#1e293b', padding: isMobile ? '1rem' : '1.5rem', borderRadius: '8px', border: '1px solid #334155' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#f8fafc' }}>
            <Tag size={18} color="#38bdf8" /> Session & Event Details
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <button
              type="button"
              onClick={() => setShowUserGuide(true)}
              aria-expanded={showUserGuide}
              aria-label="Open New User Guide"
              title="New User Guide"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: showUserGuide ? 'rgba(56, 189, 248, 0.15)' : '#0f172a',
                border: showUserGuide ? '1px solid #38bdf8' : '1px solid #334155',
                color: showUserGuide ? '#38bdf8' : '#94a3b8',
                borderRadius: '6px',
                padding: '0.4rem',
                cursor: 'pointer',
              }}
            >
              <HelpCircle size={16} />
            </button>
            <button
              type="button"
              onClick={() => setShowSetup((prev) => !prev)}
              aria-expanded={showSetup}
              aria-label="Toggle setup options"
              title="Setup & Output Options"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: showSetup ? 'rgba(56, 189, 248, 0.15)' : '#0f172a',
                border: showSetup ? '1px solid #38bdf8' : '1px solid #334155',
                color: showSetup ? '#38bdf8' : '#94a3b8',
                borderRadius: '6px',
                padding: '0.4rem',
                cursor: 'pointer',
              }}
            >
              <Settings size={16} />
            </button>
          </div>
        </div>

        {showSetup && (
          <div style={{ marginBottom: '1.25rem', padding: '1rem', background: '#0f172a', borderRadius: '8px', border: '1px solid #38bdf8' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Settings size={14} /> Setup & Output Options
              </span>
              <button
                type="button"
                onClick={() => setShowSetup(false)}
                aria-label="Close setup options"
                title="Close"
                style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '0.15rem' }}
              >
                <X size={14} />
              </button>
            </div>

            <div>
              <label htmlFor="outputFileName" style={{ display: 'block', fontSize: '0.8rem', color: '#cbd5e1', marginBottom: '0.35rem' }}>
                Custom Output File Name (Optional)
              </label>
              <input
                id="outputFileName"
                name="outputFileName"
                type="text"
                placeholder="Leave blank for default naming (e.g. Site_Alpha_Debrief)"
                value={outputFileName}
                onChange={(e) => setOutputFileName(e.target.value)}
                style={{ width: '100%', padding: '0.6rem 0.8rem', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#f8fafc', fontSize: '0.85rem' }}
              />
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.4rem', fontFamily: 'monospace' }}>
                {customSlugPreview ? (
                  <>
                    Output: <span style={{ color: '#38bdf8' }}>{previewStamp}_{customSlugPreview}.mp3</span> &{' '}
                    <span style={{ color: '#38bdf8' }}>{previewStamp}_{customSlugPreview}_metadata.json</span>
                  </>
                ) : (
                  <>Default: &lt;YYYYMMDD_HHMMSS&gt;_&lt;Title&gt;.mp3 &amp; &lt;YYYYMMDD_HHMMSS&gt;_&lt;Title&gt;_metadata.json (timestamp always leads)</>
                )}
              </div>
            </div>

            <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #1e293b' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.45rem' }}>
                <label htmlFor="subtopicsInput" style={{ display: 'block', fontSize: '0.8rem', color: '#cbd5e1' }}>
                  Subtopics (Paste `*`-Delineated List or Import CSV)
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <input
                    ref={csvInputRef}
                    id="subtopicsCsvInput"
                    name="subtopicsCsvInput"
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleCsvImport}
                    style={{ display: 'none' }}
                    aria-label="Import subtopics CSV file"
                  />
                  <button
                    type="button"
                    onClick={() => csvInputRef.current?.click()}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      background: '#1e293b',
                      border: '1px solid #38bdf8',
                      color: '#38bdf8',
                      borderRadius: '6px',
                      padding: '0.3rem 0.65rem',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <Upload size={13} /> Import CSV
                  </button>
                  {csvDetails.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearCsv}
                      title="Clear imported CSV supporting metadata"
                      aria-label="Clear CSV metadata"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        background: 'transparent',
                        border: '1px solid #334155',
                        color: '#94a3b8',
                        borderRadius: '6px',
                        padding: '0.3rem 0.5rem',
                        fontSize: '0.72rem',
                        cursor: 'pointer',
                      }}
                    >
                      <X size={12} /> Clear CSV
                    </button>
                  )}
                </div>
              </div>

              {csvFileName && !csvError && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: '#2dd4bf', marginBottom: '0.45rem' }}>
                  <FileSpreadsheet size={13} />
                  <span>Loaded <strong>{csvFileName}</strong> ({csvDetails.length} learning demands — hover subtopic chips or Key Topic markers to inspect)</span>
                </div>
              )}

              {csvError && (
                <div style={{ background: 'rgba(239, 68, 68, 0.12)', border: '1px solid #ef4444', color: '#fca5a5', padding: '0.45rem 0.65rem', borderRadius: '6px', fontSize: '0.75rem', marginBottom: '0.45rem' }}>
                  {csvError}
                </div>
              )}

              <textarea
                id="subtopicsInput"
                name="subtopicsInput"
                rows={3}
                placeholder={'Paste subtopics separated by * (e.g.\n* System Architecture\n* Security Controls\n* Deployment Risks)'}
                value={subtopicsInput}
                onChange={(e) => setSubtopicsInput(e.target.value)}
                style={{ width: '100%', padding: '0.6rem 0.8rem', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#f8fafc', fontSize: '0.85rem', resize: 'vertical' }}
              />
              <div style={{ marginTop: '0.4rem' }}>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: parsedSubtopics.length > 0 ? '0.35rem' : 0 }}>
                  {parsedSubtopics.length > 0
                    ? `Parsed Subtopics (${parsedSubtopics.length}):`
                    : 'Delineate each subtopic with an asterisk (*) or import a Learning Demands CSV.'}
                </div>
                {parsedSubtopics.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                    {parsedSubtopics.map((sub, idx) => {
                      const detail = findSubtopicDetail(csvDetails, sub);
                      const hasInfo = hasSubtopicSupportingInfo(detail);
                      return (
                        <span
                          key={`${sub}_${idx}`}
                          onMouseEnter={(e) => {
                            if (!isMobile && hasInfo && detail) {
                              setHoveredChip({ detail, rect: e.currentTarget.getBoundingClientRect() });
                            }
                          }}
                          onMouseLeave={() => {
                            if (!isMobile) setHoveredChip(null);
                          }}
                          onClick={(e) => {
                            if (isMobile && hasInfo && detail) {
                              e.stopPropagation();
                              const rect = e.currentTarget.getBoundingClientRect();
                              setHoveredChip((prev) =>
                                prev?.detail.subtopic === detail.subtopic ? null : { detail, rect }
                              );
                            }
                          }}
                          style={{
                            fontSize: '0.75rem',
                            color: hasInfo ? '#2dd4bf' : '#e2e8f0',
                            background: '#1e293b',
                            border: hasInfo ? '1px solid rgba(45, 212, 191, 0.45)' : '1px solid #334155',
                            borderRadius: '4px',
                            padding: '0.15rem 0.45rem',
                            cursor: hasInfo ? 'help' : 'default',
                          }}
                        >
                          {sub}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
              {hoveredChip && (
                <SubtopicHoverCard detail={hoveredChip.detail} anchorRect={hoveredChip.rect} />
              )}
            </div>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
          <div>
            <label htmlFor="eventName" style={{ display: 'block', fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.35rem' }}>
              Event Name *
            </label>
            <input
              id="eventName"
              name="eventName"
              type="text"
              required
              placeholder="e.g. Annual Executive Review / Project Sprint"
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
              style={{ width: '100%', padding: '0.65rem 0.85rem', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#f8fafc', fontSize: '0.9rem' }}
            />
          </div>

          <div>
            <label htmlFor="topic" style={{ display: 'block', fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.35rem' }}>
              Topic / Subject *
            </label>
            <input
              id="topic"
              name="topic"
              type="text"
              required
              placeholder="e.g. Q4 Data Migration & OSDK Deployment"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              style={{ width: '100%', padding: '0.65rem 0.85rem', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#f8fafc', fontSize: '0.9rem' }}
            />
          </div>

          <div>
            <label htmlFor="location" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.35rem' }}>
              <MapPin size={14} /> Location / Venue
            </label>
            <input
              id="location"
              name="location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              style={{ width: '100%', padding: '0.65rem 0.85rem', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#f8fafc', fontSize: '0.9rem' }}
            />
          </div>

          <div>
            <label htmlFor="scheduledStartTime" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.35rem' }}>
              <Calendar size={14} /> Date & Time
            </label>
            <input
              id="scheduledStartTime"
              name="scheduledStartTime"
              type="datetime-local"
              value={scheduledStartTime}
              onChange={(e) => setScheduledStartTime(e.target.value)}
              style={{ width: '100%', padding: '0.65rem 0.85rem', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#f8fafc', fontSize: '0.9rem' }}
            />
          </div>
        </div>

        <div style={{ marginTop: '1rem' }}>
          <label htmlFor="description" style={{ display: 'block', fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.35rem' }}>
            Context / Description (Optional)
          </label>
          <textarea
            id="description"
            name="description"
            rows={2}
            placeholder="Brief overview or background notes for the interview"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            style={{ width: '100%', padding: '0.65rem 0.85rem', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#f8fafc', fontSize: '0.9rem', resize: 'vertical' }}
          />
        </div>
      </div>

      {/* Participants Card */}
      <div style={{ background: '#1e293b', padding: isMobile ? '1rem' : '1.5rem', borderRadius: '8px', border: '1px solid #334155' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#f8fafc' }}>
          <Users size={18} color="#10b981" /> Participants
        </h3>

        {/* Lead Observer */}
        <div style={{ marginBottom: '1.25rem', paddingBottom: '1.25rem', borderBottom: '1px solid #334155' }}>
          <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#94a3b8', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <User size={16} color="#38bdf8" /> Lead Observer
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label htmlFor="interviewerName" style={{ display: 'block', fontSize: '0.75rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                Observer Name
              </label>
              <input
                id="interviewerName"
                name="interviewerName"
                type="text"
                placeholder="Interviewer Name"
                value={interviewerName}
                onChange={(e) => setInterviewerName(e.target.value)}
                style={{ width: '100%', padding: '0.6rem 0.8rem', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#f8fafc', fontSize: '0.9rem' }}
              />
            </div>
            <div>
              <label htmlFor="interviewerTitle" style={{ display: 'block', fontSize: '0.75rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                Title / Role
              </label>
              <input
                id="interviewerTitle"
                name="interviewerTitle"
                type="text"
                placeholder="Title / Role"
                value={interviewerTitle}
                onChange={(e) => setInterviewerTitle(e.target.value)}
                style={{ width: '100%', padding: '0.6rem 0.8rem', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#f8fafc', fontSize: '0.9rem' }}
              />
            </div>
          </div>
        </div>

        {/* Primary Respondent */}
        <div style={{ marginBottom: '1.25rem' }}>
          <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#94a3b8', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <User size={16} color="#10b981" /> Primary Respondent *
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
            <div>
              <label htmlFor="primaryName" style={{ display: 'block', fontSize: '0.75rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                Full Name *
              </label>
              <input
                id="primaryName"
                name="primaryName"
                type="text"
                required
                placeholder="Full Name *"
                value={primaryName}
                onChange={(e) => setPrimaryName(e.target.value)}
                style={{ width: '100%', padding: '0.6rem 0.8rem', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#f8fafc', fontSize: '0.9rem' }}
              />
            </div>
            <div>
              <label htmlFor="primaryTitle" style={{ display: 'block', fontSize: '0.75rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                Title / Position
              </label>
              <input
                id="primaryTitle"
                name="primaryTitle"
                type="text"
                placeholder="Title / Position"
                value={primaryTitle}
                onChange={(e) => setPrimaryTitle(e.target.value)}
                style={{ width: '100%', padding: '0.6rem 0.8rem', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#f8fafc', fontSize: '0.9rem' }}
              />
            </div>
            <div>
              <label htmlFor="primaryOrg" style={{ display: 'block', fontSize: '0.75rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                Organization / Dept
              </label>
              <input
                id="primaryOrg"
                name="primaryOrg"
                type="text"
                placeholder="Organization / Dept"
                value={primaryOrg}
                onChange={(e) => setPrimaryOrg(e.target.value)}
                style={{ width: '100%', padding: '0.6rem 0.8rem', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#f8fafc', fontSize: '0.9rem' }}
              />
            </div>
          </div>
        </div>

        {/* Additional Respondents */}
        {extraInterviewees.map((ei, idx) => (
          <div key={idx} style={{ marginBottom: '0.75rem', padding: '0.75rem', background: '#0f172a', borderRadius: '6px', border: '1px solid #334155' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
              <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
                Additional Respondent #{idx + 1}
              </span>
              <button
                type="button"
                onClick={() => removeInterviewee(idx)}
                style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '0.2rem' }}
                title="Remove respondent"
                aria-label={`Remove additional respondent ${idx + 1}`}
              >
                <Trash2 size={14} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.5rem' }}>
              <div>
                <label htmlFor={`extra_name_${idx}`} style={{ display: 'block', fontSize: '0.7rem', color: '#64748b', marginBottom: '0.2rem' }}>
                  Name
                </label>
                <input
                  id={`extra_name_${idx}`}
                  name={`extra_name_${idx}`}
                  type="text"
                  placeholder="Full Name"
                  value={ei.name}
                  onChange={(e) => updateExtraInterviewee(idx, 'name', e.target.value)}
                  style={{ width: '100%', padding: '0.55rem 0.75rem', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#f8fafc', fontSize: '0.85rem' }}
                />
              </div>
              <div>
                <label htmlFor={`extra_title_${idx}`} style={{ display: 'block', fontSize: '0.7rem', color: '#64748b', marginBottom: '0.2rem' }}>
                  Title
                </label>
                <input
                  id={`extra_title_${idx}`}
                  name={`extra_title_${idx}`}
                  type="text"
                  placeholder="Title / Position"
                  value={ei.title}
                  onChange={(e) => updateExtraInterviewee(idx, 'title', e.target.value)}
                  style={{ width: '100%', padding: '0.55rem 0.75rem', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#f8fafc', fontSize: '0.85rem' }}
                />
              </div>
              <div>
                <label htmlFor={`extra_org_${idx}`} style={{ display: 'block', fontSize: '0.7rem', color: '#64748b', marginBottom: '0.2rem' }}>
                  Organization
                </label>
                <input
                  id={`extra_org_${idx}`}
                  name={`extra_org_${idx}`}
                  type="text"
                  placeholder="Organization"
                  value={ei.org}
                  onChange={(e) => updateExtraInterviewee(idx, 'org', e.target.value)}
                  style={{ width: '100%', padding: '0.55rem 0.75rem', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: '#f8fafc', fontSize: '0.85rem' }}
                />
              </div>
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={addInterviewee}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            background: 'transparent',
            border: '1px dashed #475569',
            color: '#38bdf8',
            borderRadius: '6px',
            padding: '0.5rem 0.85rem',
            fontSize: '0.85rem',
            cursor: 'pointer',
            marginTop: '0.5rem'
          }}
        >
          <Plus size={16} /> Add Additional Respondent
        </button>
      </div>

      {/* Submit / Proceed */}
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="submit"
          style={{
            width: isMobile ? '100%' : undefined,
            justifyContent: 'center',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: '#2563eb',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            padding: isMobile ? '0.9rem 1.25rem' : '0.75rem 1.5rem',
            fontSize: '1rem',
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.2)'
          }}
        >
          Proceed to Recording HUD <ArrowRight size={18} />
        </button>
      </div>

      <UserGuideModal isOpen={showUserGuide} onClose={() => setShowUserGuide(false)} />
    </form>
  );
};
