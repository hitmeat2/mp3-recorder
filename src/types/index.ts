export type ParticipantRole = 'interviewer' | 'interviewee' | 'observer' | 'respondent';

export interface Participant {
  id: string;
  name: string;
  role: ParticipantRole;
  title?: string;
  organization?: string;
  email?: string;
}

export interface SubtopicDetail {
  subtopic: string;
  event?: string;
  demand?: string;
  criteria?: string;
  unit?: string;
  warfightingFunction?: string;
}

export interface InterviewMetadata {
  sessionId: string;
  title: string;
  eventName: string;
  topic: string;
  description?: string;
  location: string;
  scheduledStartTime: string; // ISO string
  actualStartTime?: string;
  endTime?: string;
  participants: Participant[];
  outputFileName?: string;
  subtopics?: string[];
  subtopicDetails?: SubtopicDetail[];
  customFields?: Record<string, string>;
}

export type MarkerCategory = 
  | 'key_quote'
  | 'follow_up'
  | 'action_item'
  | 'topic_change'
  | 'key_topic'
  | 'custom';

export interface InterviewMarker {
  id: string;
  sessionId: string;
  timestampMs: number;
  timestampFormatted: string; // "00:14:32"
  category: MarkerCategory;
  note: string;
  createdAt: string;
}

export type RecordingStatus = 'idle' | 'recording' | 'paused' | 'stopped';

export type EncoderChoice = 'mp3_worker' | 'native_fallback';

export interface ActiveSessionRecord {
  sessionId: string;
  status: 'recording' | 'completed' | 'abandoned';
  metadata: InterviewMetadata;
  markers: InterviewMarker[];
  startedAt: number;
  durationMs: number;
  format: 'mp3' | 'webm';
  chunkCount: number;
}

export interface StoredAudioChunk {
  sessionId: string;
  chunkIndex: number;
  data: ArrayBuffer;
  timestampMs: number;
  isFinal: boolean;
}

export interface TranscriptSegment {
  id: string;
  sessionId: string;
  startMs: number;
  endMs: number;
  speakerId?: string;
  speakerName?: string;
  text: string;
  confidence?: number;
}
