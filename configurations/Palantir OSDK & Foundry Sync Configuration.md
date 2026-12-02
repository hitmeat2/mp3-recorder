# Palantir OSDK & Foundry Sync Configuration

> **Document:** Integration & Configuration Guide  
> **Feature:** "Sync to Palantir Foundry" Pipeline  
> **Project:** MP3 Transcriber  
> **Target Environment:** Palantir Foundry / OSDK & AIP  
> **Date:** December 2026  

---

## 1. Overview of the Sync Capability

When an operator completes an interview and clicks the **"Sync to Palantir Foundry"** button in `ReviewPanel.tsx`, the application initiates an automated ingestion workflow that transitions local audio and metadata into the Palantir Foundry enterprise knowledge graph.

The system supports two operational modes:
1. **Mock / Offline Mode (Default):** Simulates network latency, inspects payloads, and generates realistic Foundry Resource Identifiers (RIDs) for offline testing and local development.
2. **Live Production Mode:** Executes direct multipart audio binary upload to Palantir Media Sets, dispatches Ontology Actions via `@osdk/client`, and queues asynchronous Palantir AIP Speech-to-Text pipeline processing.

---

## 2. Mock Mode vs. Live Production Mode

### Mode Comparison

| Feature | Mock / Offline Mode | Live Production Mode |
|---|---|---|
| **Active Flag** | `isMockMode: true` in `osdkService.ts` | `isMockMode: false` |
| **Network Call** | Local simulation (1500ms delay) | Authenticated HTTPS POST to Foundry |
| **Audio Destination** | Browser memory / IndexedDB | Palantir Foundry Media Set |
| **Console Output** | Full payload logged to DevTools | Transaction receipts & status codes |
| **Returned RIDs** | Synthesized Foundry RIDs | Authoritative Palantir Resource Identifiers |
| **Prerequisites** | None (works completely offline) | Foundry Host URL, Media Set RID, OAuth Token |

---

## 3. The 3-Tier Enterprise Production Transaction

When connected to live Palantir infrastructure, clicking the button executes the following three-step sequence:

```
[Browser Client]
       │
       ├─ (1) POST Binary MP3 Blob ─────────▶  Foundry Media Set
       │                                        (/api/v2/mediaSets/{rid}/files)
       │                                        ↳ Returns mediaFileRid
       │
       ├─ (2) Dispatch Ontology Action ─────▶  Palantir Ontology Gateway
       │     (CreateInterviewSession)           ↳ Creates Session & Participant Objects
       │                                        ↳ Creates Linked Marker Objects
       │
       └─ (3) Automated Trigger ────────────▶  Palantir AIP Audio Pipeline
                                                ↳ Transcribes MP3
                                                ↳ Diarizes Speakers
                                                ↳ Populates TranscriptSegments
```

### Step 1: Binary Audio Upload to Palantir Media Set
- **Endpoint:** `POST ${foundryUrl}/api/v2/mediaSets/${mediaSetRid}/files`
- **Headers:**
  - `Authorization: Bearer <TOKEN>`
  - `Content-Type: audio/mp3`
  - `Content-Disposition: attachment; filename="<SESSION_ID>.mp3"`
- **Payload:** Binary MP3 Blob compiled from the 2-second IndexedDB slices.
- **Foundry Response:**
  ```json
  {
    "fileRid": "ri.media-sets.main.file.3k9f8a2b-1142-4f8a-9e12-88219ab3f019",
    "path": "interviews/interview_m9x4k1.mp3",
    "sizeBytes": 1428590
  }
  ```

### Step 2: Ontology Action Dispatch (`CreateInterviewSession`)
- The OSDK client invokes the Ontology Action to create the root session object and all relational links in a single atomic transaction:
```typescript
await client(CreateInterviewSession).applyAction({
  sessionId: metadata.sessionId,
  title: metadata.title,
  eventName: metadata.eventName,
  topic: metadata.topic,
  location: metadata.location,
  scheduledStartTime: metadata.scheduledStartTime,
  durationSeconds: Math.round(durationMs / 1000),
  mediaFileRid: mediaFileRid,
  participants: metadata.participants.map(p => ({
    name: p.name,
    role: p.role,
    title: p.title,
    organization: p.organization
  })),
  markers: markers.map(m => ({
    timestampMs: m.timestampMs,
    formattedTime: m.timestampFormatted,
    category: m.category,
    note: m.note
  }))
});
```

### Step 3: Asynchronous Palantir AIP Speech-to-Text Pipeline
- The arrival of the new Media Set entry triggers a configured Foundry audio pipeline transform.
- Palantir AIP processes the audio, performs automatic speech recognition (ASR) and speaker diarization, aligns spoken segments with the `InterviewMarker` records, and populates `TranscriptSegment` objects linked directly to the parent `InterviewSession`.

---

## 4. Configuration Instructions

### A. Environment Variables (`.env.local`)
Create a `.env.local` file in your project root (`C:\Users\ronni\Documents\Projects\MP3-Transcriber\.env.local`):

```bash
# Palantir Foundry Instance Configuration
VITE_FOUNDRY_URL=https://your-foundry-stack.palantirfoundry.com
VITE_FOUNDRY_CLIENT_ID=your-registered-osdk-client-id
VITE_FOUNDRY_MEDIA_SET_RID=ri.media-sets.main.media-set.xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx

# Set to 'false' to switch from Mock Mode to Live Production Mode
VITE_OSDK_MOCK_MODE=false
```

### B. Service Setup (`src/services/osdkService.ts`)
To update the service to read these environment variables dynamically:

```typescript
const isMock = import.meta.env.VITE_OSDK_MOCK_MODE !== 'false';

export const osdkService = new OSDKService();
osdkService.setConfig({
  foundryUrl: import.meta.env.VITE_FOUNDRY_URL || '',
  clientId: import.meta.env.VITE_FOUNDRY_CLIENT_ID || '',
  mediaSetRid: import.meta.env.VITE_FOUNDRY_MEDIA_SET_RID || '',
  isMockMode: isMock,
});
```

### C. Authentication Options in Palantir Foundry
Depending on how your workspace is deployed:
1. **Foundry Custom Application (Embedded / Iframe):**
   - Automatically authenticated via Foundry's session cookie / ambient token.
   - API requests are routed through the Foundry proxy without manual token handling.
2. **Standalone OSDK Web App:**
   - Authenticated via Palantir OAuth2 PKCE flow using `@osdk/client`.
   - The user logs in via Foundry's login portal and an ephemeral access token is passed to API calls.

---

## 5. Ontology Schema & Object Mappings

Ensure the following Object Types and Link Types are published in your Palantir Ontology Manager:

| Object Type | Key Properties | Relations |
|---|---|---|
| **`InterviewSession`** | `sessionId` (String, Primary Key)<br>`title` (String)<br>`eventName` (String)<br>`topic` (String)<br>`location` (String)<br>`startTime` (Timestamp)<br>`durationSeconds` (Integer)<br>`mediaFileRid` (String)<br>`status` (String) | Has Many `InterviewParticipant`<br>Has Many `InterviewMarker`<br>Has Many `TranscriptSegment` |
| **`InterviewParticipant`** | `participantId` (String, Primary Key)<br>`name` (String)<br>`role` (String: interviewer/interviewee)<br>`title` (String)<br>`organization` (String) | Belongs to `InterviewSession`<br>Linked to `TranscriptSegment` |
| **`InterviewMarker`** | `markerId` (String, Primary Key)<br>`timestampMs` (Integer)<br>`formattedTime` (String)<br>`category` (String: quote/action/followup/shift/note)<br>`note` (String) | Belongs to `InterviewSession` |
| **`TranscriptSegment`** | `segmentId` (String, Primary Key)<br>`startMs` (Integer)<br>`endMs` (Integer)<br>`speakerLabel` (String)<br>`text` (String)<br>`confidence` (Double) | Belongs to `InterviewSession`<br>Linked to `InterviewParticipant` |

---

## 6. Verification & Troubleshooting

### How to Verify in Mock Mode
1. Open Developer Tools in your browser (`F12` $\rightarrow$ **Console**).
2. Complete an interview recording in the app and navigate to Step 3.
3. Click **`Sync to Palantir Foundry`**.
4. In the console, look for the log:
   `[OSDK Mock] Successfully synced interview to Foundry Ontology & Media Set:`
5. Verify the printed payload contains your participants, markers count, and MP3 size.

### Troubleshooting Live Connection Errors
- **`401 Unauthorized`:** Token has expired. Refresh your Foundry OAuth session.
- **`403 Forbidden on Media Set Upload`:** The service account or user lacks `MediaSet:Write` permissions on the targeted `mediaSetRid`.
- **`CORS Error on Fetch`:** Ensure the Foundry domain allows your development origin (`http://localhost:3000`) under **Foundry Control Panel $\rightarrow$ Network Policies / Allowed Origins**, or route requests through Vite's local proxy (`vite.config.ts`).
