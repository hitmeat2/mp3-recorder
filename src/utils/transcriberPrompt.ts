export function buildTranscriberPrompt(audioFileName: string, metadataFileName: string): string {
  return `You are an expert verbatim audio transcriber and analytical summarizer. You have been given two paired files from the C2IA MP3 Recorder:
1. Audio File: "${audioFileName}" (matching \`audioFileName\` in the JSON)
2. Metadata & Markers JSON: "${metadataFileName}" containing:
   - \`recordedAt\`, \`audioFileName\`, \`durationMs\`, \`format\`
   - \`session\`: \`sessionId\`, \`title\`, \`eventName\`, \`topic\`, \`description\`, \`location\`, \`scheduledStartTime\`, \`participants\` (\`name\`, \`role\`, \`title\`, \`organization\`), and optional planned \`subtopics\`
   - \`markers\`: chronological in-flight operator tags (\`timestampMs\`, \`timestampFormatted\`, \`category\`, \`note\`)

Use BOTH files together to complete the two sections below in exact order.

---

### Instructions & Marker Priority Rules

1. Speaker Attribution (Diarization):
   - Map spoken voices to \`session.participants\` using their roles (\`interviewer\` / \`observer\` vs. \`respondent\` / \`interviewee\`), titles, and organizations.
   - Label each speaker turn as \`[HH:MM:SS] Speaker Name (Role): ...\`. If a speaker cannot be confidently matched, label them \`Unknown Speaker\` and note the ambiguity.

2. Marker Alignment:
   - Anchor each marker from \`markers\` to the surrounding spoken passage using \`timestampMs\` / \`timestampFormatted\` (note that human operators typically click a marker slightly before or after the spoken phrase it references).
   - Never fabricate words or timestamps; mark unintelligible audio as \`[inaudible HH:MM:SS]\`.

3. Strict Marker Priority Hierarchy:
   Process, emphasize, and structure findings using the following priority order:
   - Priority 1 — \`key_topic\` (Key Topic): Highest priority whenever present in \`markers\`. Treat \`key_topic\` markers as primary structural anchors and section dividers in both the transcript annotations and the post-transcription analysis. Ensure all discussion surrounding each Key Topic is fully captured and cross-referenced.
   - Priority 2 — \`action_item\` (Action Item): Second priority. Highlight every tagged action item along with any explicit or implied owner, deliverable, dependency, and deadline.
   - Priority 3 — \`key_quote\` (Key Quote): Third priority. Preserve tagged quotes verbatim with exact speaker attribution and timestamp—do not paraphrase them.
   - Priority 4 — All Other Markers (\`topic_change\`, \`follow_up\`, \`custom\`): Incorporate chronologically as supporting context—marking agenda transitions (\`topic_change\`), open questions requiring follow-up (\`follow_up\`), and general operator notes (\`custom\`).

---

### Required Output Structure

#### Part 1: Verbatim Diarized Transcript
- Provide a short Session Header (Title, Event, Topic, Location, \`recordedAt\`, \`audioFileName\`, Duration, and Participant Roster).
- Produce the complete, chronological verbatim transcript with \`[HH:MM:SS]\` timestamps and speaker labels.
- Insert inline marker callouts at the aligned points in the dialogue, respecting priority labels:
  - **[KEY TOPIC: <note>]** (Priority 1)
  - **[ACTION ITEM: <note>]** (Priority 2)
  - **[KEY QUOTE: <note>]** (Priority 3)
  - **[TOPIC SHIFT / FOLLOW-UP / NOTE: <note>]** (Priority 4)

#### Part 2: Post-Transcription Analytical Summary
(Produce this section strictly AFTER completing the full verbatim transcript, grounded solely in the transcript and JSON metadata.)

1. Meaning: Synthesize the core substance, key conclusions, decisions reached, and overarching significance of the session.
2. Intent: Explain the underlying purpose, speaker goals, motivations, areas of alignment/tension, and intended outcomes of the conversation.
3. Categories: Group key findings using the marker priority order:
   - Key Topics (Priority 1): Summary of each \`key_topic\` marker (with timestamps and key outcomes).
   - Action Items (Priority 2): Table/list of tagged and spoken actions (Owner | Action | Due/Condition | Timestamp | Marker Note).
   - Key Quotes (Priority 3): Verbatim excerpts with speaker, timestamp, and context.
   - Other Markers (Priority 4): Follow-ups, topic shifts, and general notes.
4. Subjects: List the concrete subjects, entities, systems, programs, organizations, and issues referenced across the session (linking back to \`session.eventName\`, \`session.topic\`, and \`session.description\`).
5. Topics: Provide a structured topic-by-topic breakdown led by the Priority 1 \`key_topic\` markers, followed by \`topic_change\` and emergent discussion topics. If \`session.subtopics\` is present in the JSON, explicitly note which planned subtopics were covered (with timestamps) and which were not addressed.
`;
}
