# MP3 Interview Transcriber — Architecture & Data Model

> **Document:** Architecture & Data Model  
> **Audience:** Developers and AI agents maintaining this application  
> **Stack:** React 18 • TypeScript • Vite • lucide-react • LAME (`lame.all.js`) in a Web Worker  
> **Edition:** C2IA Observer Tools — observer / respondent terminology, desktop + mobile variants  
> **Storage:** IndexedDB only — `mp3_transcriber_db`. No `localStorage`, no server  
> **Date:** December 2026  

Related: [[Standalone — Overview]] · [[Standalone — Agents Guide]] · [[Standalone — Debugging Index]] · [[Standalone — How To Run Locally]] · [[Standalone — Deployment Guide]]

---

## 1. Data Schema Definitions (`src/types/index.ts`)

```ts
export type ParticipantRole = 'interviewer' | 'interviewee' | 'observer' | 'respondent';

export interface Participant {
  id: string; name: string; role: ParticipantRole;
  title?: string; organization?: string; email?: string;
}

export interface InterviewMetadata {
  sessionId: string;              // Identity for every record below
  title: string; eventName: string; topic: string;
  description?: string; location: string;
  scheduledStartTime: string;     // ISO 8601
  actualStartTime?: string; endTime?: string;
  participants: Participant[];
  customFields?: Record<string, string>;
  outputFileName?: string;          // overrides the <Title> part of export filenames
  subtopics?: string[];             // planned discussion points
  subtopicDetails?: SubtopicDetail[]; // the full CSV row behind each subtopic
}

export type MarkerCategory =
  | 'key_quote' | 'follow_up' | 'action_item' | 'topic_change' | 'key_topic' | 'custom';

/** A planned discussion point, from a pasted list or an imported Learning Demands CSV. */
export interface SubtopicDetail {
  subtopic: string;
  event?: string; demand?: string; criteria?: string;
  unit?: string; warfightingFunction?: string;
}

export interface InterviewMarker {
  id: string; sessionId: string;
  timestampMs: number;
  timestampFormatted: string;     // "00:14:32"
  category: MarkerCategory; note: string; createdAt: string;
}

export type RecordingStatus = 'idle' | 'recording' | 'paused' | 'stopped';
export type EncoderChoice  = 'mp3_worker' | 'native_fallback';

export interface ActiveSessionRecord {
  sessionId: string;
  status: 'recording' | 'completed' | 'abandoned';   // drives crash recovery
  metadata: InterviewMetadata;
  markers: InterviewMarker[];
  startedAt: number; durationMs: number;
  format: 'mp3' | 'webm';
  chunkCount: number;
}

export interface StoredAudioChunk {
  sessionId: string; chunkIndex: number;
  data: ArrayBuffer;              // one encoded slice
  timestampMs: number; isFinal: boolean;
}

export interface TranscriptSegment { /* (planned) AIP speech-to-text output */ }
```

`sessionId` is the join key across the session record, its chunks and its markers. `TranscriptSegment` is declared but not yet produced by anything in the application — it is the contract for the planned transcription step.

---

## 2. The Recording Pipeline (`src/services/audioRecorder.ts`)

This is the core of the application. Audio never leaves the browser.

```text
getUserMedia({ channelCount: 1, sampleRate: 44100,
               echoCancellation, noiseSuppression, autoGainControl })
        │
        ▼
MediaStreamAudioSourceNode ──┬──▶ AnalyserNode (fftSize 256) ──▶ WaveformVisualizer
                             │
                             ▼
             AudioWorkletNode 'pcm-worklet-processor'
             (dedicated audio rendering thread)
                             │  Float32Array frames
                             ▼
             Float32 → Int16 PCM  (clamped to ±1, scaled 0x8000 / 0x7fff)
                             │  postMessage with a TRANSFERABLE ArrayBuffer
                             ▼
             Web Worker (public/mp3Worker.js + lame.all.js)
             START { sampleRate: 44100, kbps: 128, sliceIntervalMs: 2000 }
                             │  CHUNK { mp3Data, isFinal }
                             ▼
             onChunk(buffer, chunkIndex, isFinal) ──▶ IndexedDB (section 3)
```

Decisions worth knowing before changing anything here:

- **Encoding happens off the main thread, twice over.** PCM capture runs on the audio rendering thread; LAME encoding runs in a Web Worker. The UI thread only moves buffers between them, which is why the HUD stays responsive during a long interview.
- **Buffers are transferred, not copied.** `postMessage({...}, [pcm16.buffer])` hands ownership to the worker. The sending side must not touch the buffer afterwards.
- **2-second slices.** The worker emits an encoded chunk every 2000 ms, so at most ~2 seconds of audio can be lost to a crash (section 3).
- **`ScriptProcessorNode` fallback.** If `audioWorklet.addModule` fails or `AudioWorkletNode` is unavailable, the service falls back to a deprecated `createScriptProcessor(4096, 1, 1)`. The fallback must be connected to `destination` through a **zero-gain** `GainNode` or some browsers never fire `onaudioprocess` — that silent node is load-bearing, not dead code.
- **`native_fallback` encoder mode.** `EncoderChoice` also allows `MediaRecorder` with `audio/webm;codecs=opus` (or `audio/mp4`), producing `format: 'webm'` instead of `'mp3'`. The storage layer and the review panel both branch on `ActiveSessionRecord.format`.
- **Worker and worklet load from a Blob when inlined.** Both check `window.__MP3_WORKER_CODE__` / `window.__PCM_WORKLET_CODE__` first and fall back to `${BASE_URL}mp3Worker.js` / `pcmWorkletProcessor.js`. This is what makes the single-file build possible (section 5) — remove those checks and the standalone artifact breaks.

> **Secure context required.** `getUserMedia` only works on `https://`, `http://localhost`, or a `file://` document. A plain `http://` origin on another host will fail with a permission error.

---

## 3. Crash-Resilient Storage (`src/services/storageService.ts`)

The application uses **IndexedDB exclusively**. There is no `localStorage` or `sessionStorage` anywhere in `src/`.

| Database | `mp3_transcriber_db`, version `1` |
|---|---|
| `sessions` store | `keyPath: 'sessionId'` — one `ActiveSessionRecord` per interview |
| `chunks` store | `keyPath: ['sessionId', 'chunkIndex']` — compound key, plus a `by_session` index |

IndexedDB is the right choice here rather than the framework's usual `localStorage`: audio chunks are binary `ArrayBuffer`s measured in megabytes, which `localStorage` can neither hold nor store without a lossy string encoding.

### How crash recovery works

```text
recording ──▶ every 2s: saveChunk({ sessionId, chunkIndex, data, isFinal })
          └─▶ session record written with status: 'recording'

        ✗ browser crashes / tab closed / power lost

next launch ──▶ App.tsx useEffect → getActiveUnsavedSession()
                  └─ cursor over `sessions`, first record with status === 'recording'
                        └─▶ RecoveryBanner → "Recover" or "Discard"
```

The mechanism is simply that **`status` stays `'recording'` until the session is explicitly completed**. `markSessionCompleted()` flips it to `'completed'` and stamps `durationMs`; anything still marked `'recording'` at startup is by definition an interrupted session. Worst-case data loss is the audio captured since the last 2-second chunk.

`assembleAudioBlob(sessionId)` reads the chunks via the `by_session` index, sorts them by `chunkIndex` — index order is not guaranteed — and concatenates them into a single `Blob` typed `audio/mp3` or `audio/webm` from the session's `format`.

`deleteSession()` removes the session row and every chunk belonging to it.

> **Known sharp edge.** `getActiveUnsavedSession()` returns only the *first* record it finds with `status: 'recording'`. If two sessions were ever interrupted, the second remains in the database and is never surfaced by the UI.

---

## 4. UI Component Hierarchy

`App.tsx` is a three-step wizard. Each step is a distinct view, not a route — there is no router.

```text
App (src/App.tsx) — step state: 'metadata' | 'recording' | 'review'
├── header: Mic tile + "MP3 Interview Transcriber"
│   └── step indicator: 1 Metadata → 2 Record HUD → 3 Review & Sync
├── RecoveryBanner (src/components/RecoveryBanner.tsx)   — only when an interrupted session exists
│   └── "Recover" / "Discard" (discard confirms first)
├── step 'metadata'  → MetadataForm (src/components/MetadataForm.tsx)
│                       ├── session details + participant list
│                       │     (Lead Observer / Primary Respondent)
│                       ├── UserGuideModal   — the "New User Guide" icon button
│                       └── cogwheel setup panel: Custom Output File Name,
│                           Subtopics (paste `*`-delimited, or Import CSV)
├── step 'recording' → RecorderHUD (src/components/RecorderHUD.tsx)
│                       ├── WaveformVisualizer  (AnalyserNode, fftSize 256)
│                       ├── MarkerBar           (drop a categorised marker, incl. Key Topic)
│                       ├── SubtopicHoverCard   (supporting detail for a Key Topic)
│                       └── ActiveMarkersList   (markers so far, with timestamps)
└── step 'review'    → ReviewPanel (src/components/ReviewPanel.tsx)
                        └── playback, export audio / JSON / AI transcriber
                            prompt, "Recorder & Media Set Sync"
```

### Palette (from the inline styles in `App.tsx`)

| Role | Hex | Where |
|---|---|---|
| Header icon tile | `#2563eb` | the `Mic` tile |
| Active step / accent | `#38bdf8` | current wizard step, step badge |
| Completed step | `#10b981` | finished wizard steps |
| Border | `#334155` | header rule, inactive step badge |
| Footer border | `#1e293b` | footer rule |
| Primary text | `#f8fafc` | headings |
| Muted text | `#94a3b8` | subtitle, inactive badge text |
| Dim text | `#64748b` | footer, chevrons |
| Dark contrast | `#0f172a` | text on an active badge |

Styling is **plain CSS plus inline style objects**. There is no Tailwind and no CSS framework in this project.

---

## 5. Standalone Single-File Build (`scripts/build-standalone.mjs`)

`npm run build:standalone` runs `tsc && vite build`, then the bundler with `--variant=desktop`.

```text
┌─────────── mp3-transcriber-standalone.html (776.9 KB) ───────────┐
│  <style>  …inlined CSS…                                          │
│  <script> window.__MP3_WORKER_CODE__   = "…mp3Worker + LAME…"    │
│           window.__PCM_WORKLET_CODE__  = "…pcm worklet…"         │
│  <script type="module"> …React + application…                    │
│  ZERO external requests — no CDN, no webfont, no network         │
└──────────────────────────────────────────────────────────────────┘
```

The worker and the worklet cannot be inlined as `<script>` tags — they must run on their own threads — so the bundler embeds their source as **string globals** and `audioRecorder.ts` constructs them from `URL.createObjectURL(new Blob([...]))`. That pairing between the bundler and the service is the single most fragile seam in the project: changing the global's name in one place silently breaks recording in the standalone build only, while the dev server keeps working.

The script accepts `--variant=desktop|mobile|all`, and `build:standalone` builds **both**:

| Script | Output |
|---|---|
| `npm run build:standalone` | both variants |
| `npm run build:standalone:desktop` | `mp3-transcriber-standalone.html` (776.9 KB) |
| `npm run build:standalone:mobile` | `mp3-transcriber-standalone-mobile.html` (777.0 KB) |

The bundler writes `window.__APP_VARIANT__` into each file. `src/utils/appVariant.ts` reads it, falling back to a `?variant=mobile` query parameter and then to `desktop`, so one artifact can still be forced into mobile layout by URL.

The built artifact **is committed** to the repository. Rebuild it in the same change as any `src/` edit.

### Why there is no webfont

`index.html` previously loaded Inter from `fonts.googleapis.com`. That made the "standalone" file depend on the network and fail silently in air-gapped or proxy-restricted Foundry stacks, so it was removed; the CSS stack falls through to the host UI font. Verified from `file://`: **0** external resource requests.

---

## 6. Foundry / OSDK Configuration (`src/services/osdkService.ts`)

The OSDK layer is optional — the application records, stores and exports with it entirely unconfigured.

Configuration is resolved in priority order:

1. **URL query parameters** — e.g. `?mediaSetRid=…&mock=false`
2. **Build-time environment variables** — `VITE_FOUNDRY_MEDIA_SET_RID`, `VITE_FOUNDRY_CLIENT_ID`, `VITE_FOUNDRY_URL`, `VITE_OSDK_MOCK_MODE`
3. **Runtime `public/foundryConfig.json`**, fetched from `${BASE_URL}foundryConfig.json`

This ladder exists because the target Foundry environment offers no repository-level build variables and no Developer Console, so configuration has to be injectable after the artifact is built.

> **Standalone caveat.** Step 3 is a `fetch` of a sibling file. In the single-file build there is no sibling file, so that request fails and configuration must come from the **URL query parameters** instead. Treat query parameters as the supported path for Slate and Workshop deployments.

Authentication, when configured, is a bearer token held only in memory as `config.token` and sent as an `Authorization` header. **No token is persisted, and none is committed** — `public/foundryConfig.json` ships with placeholder values and empty strings.

### Target Ontology mapping *(planned)*

The intended shape of the data once synced to Foundry. **Nothing in the current code writes these objects**; this records the design so the sync step can be built against it.

| Object Type in Foundry | Key Properties | Linked Objects |
|---|---|---|
| `InterviewSession` | `id`, `title`, `eventName`, `topic`, `location`, `startTime`, `endTime`, `durationSeconds`, `status`, `mediaSetRid` | `Participant`, `InterviewMarker`, `TranscriptSegment` |
| `InterviewParticipant` | `id`, `name`, `role`, `organization`, `email` | `InterviewSession`, `TranscriptSegment` |
| `InterviewMarker` | `id`, `timestampMs`, `formattedTime`, `category`, `note` | `InterviewSession` |
| `TranscriptSegment` | `id`, `startMs`, `endMs`, `speakerLabel`, `text`, `confidence` | `InterviewSession`, `InterviewParticipant` |

Speech-to-text is intended to run as Palantir AIP native audio processing over Foundry Media Sets, which is what `TranscriptSegment` exists to receive.

> The original design note for this project (preserved in the Obsidian vault as `Architecture & Data Model (Original Design).md`) sketches a deeper component tree — `WizardRouter`, `PreInterviewMetadataForm`, `TranscriptEditor`, `OSDKSyncButton`, a `DeviceSelector` and a separate `RecordingTimer`. Those names were aspirational and **do not exist in the code**; section 4 above documents what was actually built. Treat the design note as history, and this document as the as-built reference.

---

## 7. Subtopics, CSV Import and the AI Prompt Export

Three utility modules support the observer workflow. None of them touch the network.

### `src/utils/csvParser.ts` — Learning Demands import

A hand-written RFC 4180 reader (`parseCsvRows`) plus `parseLearningDemandsCsv`, sharing its contract with the Learning Demand Targets application: `Short Description` is required; `Event / Exercise`, `Event-Specific Demand`, `Observation Criteria`, `Assessed Unit` and `Warfighting Function` are optional. Quoted commas and embedded newlines are preserved and unknown columns are dropped.

Each row becomes a `SubtopicDetail`, so a planned discussion point carries its full supporting context into the recording session. Subtopics can equally be pasted as a `*`-delimited list in the cogwheel panel.

### `src/components/SubtopicHoverCard.tsx` — supporting detail on demand

`findSubtopicDetail()` resolves a marker's subtopic back to its CSV row and `hasSubtopicSupportingInfo()` decides whether there is anything worth showing; the card then surfaces the demand, criteria, unit and warfighting function during recording, so the observer does not have to remember them.

### `src/utils/transcriberPrompt.ts` — AI hand-off

`buildTranscriberPrompt(audioFileName, metadataFileName)` emits a structured prompt instructing a model to produce **Part 1: a verbatim diarized transcript** and **Part 2: a post-transcription analytical summary**, with explicit marker-priority rules. The export is the audio file, the JSON metadata and this prompt — the three things a transcription model needs.

### `src/utils/appVariant.ts` — variant detection

`getAppVariant()` reads `window.__APP_VARIANT__` (written by the bundler), then a `?variant=mobile` query parameter, then defaults to `desktop`. `isMobileVariant()` drives the responsive layout and the subtitle text.

---

## 8. What is not built

Recorded so these are not mistaken for regressions:

- **No transcription.** `TranscriptSegment` is declared, but nothing produces one; the AIP speech-to-text step is planned.
- **No multi-session recovery** — see the sharp edge in section 3.
- **No automated tests.** `npm run build` (which runs `tsc`) is the only mechanised gate.
- **No speaker diarization locally** — the AI prompt (section 7) asks a model to do it; nothing in the app separates speakers.
