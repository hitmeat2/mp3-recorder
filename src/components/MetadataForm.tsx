import React, { useState } from 'react';
import { User, Users, Calendar, MapPin, Tag, Plus, Trash2, ArrowRight } from 'lucide-react';
import { InterviewMetadata, Participant } from '../types';

interface MetadataFormProps {
  initialMetadata?: Partial<InterviewMetadata>;
  onSubmit: (metadata: InterviewMetadata) => void;
}

export const MetadataForm: React.FC<MetadataFormProps> = ({
  initialMetadata,
  onSubmit,
}) => {
  // Read pre-fill parameters from URL query string (enables dynamic Workshop context binding)
  const queryParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;

  const [eventName, setEventName] = useState(initialMetadata?.eventName || queryParams?.get('eventName') || '');
  const [topic, setTopic] = useState(initialMetadata?.topic || queryParams?.get('topic') || '');
  const [location, setLocation] = useState(initialMetadata?.location || queryParams?.get('location') || 'Foundry Conference Room A / Virtual');
  const [scheduledStartTime, setScheduledStartTime] = useState(
    initialMetadata?.scheduledStartTime || queryParams?.get('startTime') || new Date().toISOString().slice(0, 16)
  );
  const [description, setDescription] = useState(initialMetadata?.description || queryParams?.get('description') || '');

  // Interviewer(s)
  const [interviewerName, setInterviewerName] = useState(queryParams?.get('interviewerName') || 'Lead Interviewer');
  const [interviewerTitle, setInterviewerTitle] = useState(queryParams?.get('interviewerTitle') || 'Senior Investigator');

  // Primary Interviewee
  const [primaryName, setPrimaryName] = useState(queryParams?.get('primaryName') || '');
  const [primaryTitle, setPrimaryTitle] = useState(queryParams?.get('primaryTitle') || '');
  const [primaryOrg, setPrimaryOrg] = useState(queryParams?.get('primaryOrg') || '');

  // Additional Interviewees
  const [extraInterviewees, setExtraInterviewees] = useState<Array<{ name: string; title: string; org: string }>>([]);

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
        name: primaryName.trim() || 'Primary Interviewee',
        role: 'interviewee',
        title: primaryTitle.trim(),
        organization: primaryOrg.trim(),
      },
      ...extraInterviewees
        .filter((ei) => ei.name.trim().length > 0)
        .map((ei, i) => ({
          id: `p_extra_${Date.now()}_${i}`,
          name: ei.name.trim(),
          role: 'interviewee' as const,
          title: ei.title.trim(),
          organization: ei.org.trim(),
        })),
    ];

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
    };

    onSubmit(metadata);
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Session & Event Card */}
      <div style={{ background: '#1e293b', padding: '1.5rem', borderRadius: '8px', border: '1px solid #334155' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#f8fafc' }}>
          <Tag size={18} color="#38bdf8" /> Session & Event Details
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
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
      <div style={{ background: '#1e293b', padding: '1.5rem', borderRadius: '8px', border: '1px solid #334155' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#f8fafc' }}>
          <Users size={18} color="#10b981" /> Participants
        </h3>

        {/* Lead Interviewer */}
        <div style={{ marginBottom: '1.25rem', paddingBottom: '1.25rem', borderBottom: '1px solid #334155' }}>
          <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#94a3b8', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <User size={16} color="#38bdf8" /> Lead Interviewer
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label htmlFor="interviewerName" style={{ display: 'block', fontSize: '0.75rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                Interviewer Name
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

        {/* Primary Interviewee */}
        <div style={{ marginBottom: '1.25rem' }}>
          <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#94a3b8', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <User size={16} color="#10b981" /> Primary Interviewee *
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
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

        {/* Additional Interviewees */}
        {extraInterviewees.map((ei, idx) => (
          <div key={idx} style={{ marginBottom: '0.75rem', padding: '0.75rem', background: '#0f172a', borderRadius: '6px', border: '1px solid #334155' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
              <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
                Additional Interviewee #{idx + 1}
              </span>
              <button
                type="button"
                onClick={() => removeInterviewee(idx)}
                style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '0.2rem' }}
                title="Remove interviewee"
                aria-label={`Remove additional interviewee ${idx + 1}`}
              >
                <Trash2 size={14} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.5rem' }}>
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
          <Plus size={16} /> Add Additional Interviewee
        </button>
      </div>

      {/* Submit / Proceed */}
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="submit"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: '#2563eb',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            padding: '0.75rem 1.5rem',
            fontSize: '1rem',
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.2)'
          }}
        >
          Proceed to Recording HUD <ArrowRight size={18} />
        </button>
      </div>
    </form>
  );
};
