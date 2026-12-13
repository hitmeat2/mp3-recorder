# Debugging Index — Component & Feature Inventory

> **Document:** Debugging Index  
> **Project:** C2IA MP3 Recorder / MP3 Transcriber (Standalone & Palantir OSDK Ready)  
> **Purpose:** Numbered reference of all application components and sub-features to facilitate targeted, systematic debugging.  
> **Date:** December 2026  

---

## Component 1: `App.tsx` (Application Shell & Workflow Router)
- **1.1 Wizard State Transitions:** Navigation between Step 1 (`metadata`), Step 2 (`recording`), and Step 3 (`review`).
- **1.2 Branded Header & Step Indicator:** Displays `C2IA MP3 Recorder` (`Observer Collection Tool • Speech-to-Text Preparation Recorder`) and top visual progress breadcrumbs with step numbers and checkmarks.
- **1.3 Crash Session Detection on Mount:** On initial load, queries IndexedDB for uncommitted sessions (`status === 'recording'`).
- **1.4 Crash Recovery Action Trigger:** Passing recovery confirmation to restore session metadata and transition directly to review/playback.
- **1.5 New Interview Reset:** "New Interview" action resetting state and returning to Step 1.

---

## Component 2: `MetadataForm.tsx` (Pre-Interview Metadata Capture)
*(All inputs updated with explicit `id`, `name`, and matching `<label htmlFor="...">` attributes for browser autofill and accessibility compliance)*
- **2.1 Event Name Input:** Required text field for event or project name.
- **2.2 Topic / Subject Input:** Required text field for interview subject matter.
- **2.3 Location / Venue Input:** Text input pre-filled with default location/virtual room (`Pope Hall Room 110 / Virtual`).
- **2.4 Date & Time Picker:** Local datetime picker pre-filled with the current timestamp.
- **2.5 Description / Context Area:** Optional textarea for interview background notes.
- **2.6 Lead Observer Inputs:** Name (`Observer` default) and Title/Role (`Senior Observer` default) inputs for the primary observer.
- **2.7 Primary Respondent Inputs:** Name, Title, and Organization/Department fields (`role: 'respondent'`).
- **2.8 Dynamic Additional Respondents:** "+ Add Additional Respondent" button dynamically creating extra participant rows (`role: 'respondent'`).
- **2.9 Additional Respondent Removal:** Delete button (`Remove respondent`) removing a specific additional respondent row.
- **2.10 Pre-flight Form Validation & Submission:** Validation gate ensuring required fields are non-empty and auto-generating session ID before proceeding to HUD.
- **2.11 URL Query Parameter Pre-Fill:** Reads `window.location.search` (`eventName`, `topic`, `location`, `startTime`, `description`, `interviewerName`, `interviewerTitle`, `primaryName`, `primaryTitle`, `primaryOrg`, `outputFileName`, `subtopics`) on mount to pre-populate fields when embedded in Workshop/Slate.
- **2.12 Setup Cogwheel & Custom Output File Name:** Small cogwheel button (`Settings` icon) in the `Session & Event Details` header toggles an expandable Setup panel where operators can enter an optional custom output filename; timestamps always lead (`<YYYYMMDD_HHMMSS>_<CustomName>` or default `<YYYYMMDD_HHMMSS>_<Title>`).
- **2.13 Setup Subtopics Paste (`*`-Delineated) & Learning Demands CSV Import:** Textarea inside the Setup panel parses pasted `*`-delineated subtopics into `metadata.subtopics` with a live chip preview, and an **Import CSV** action (`src/utils/csvParser.ts`) parses RFC 4180 CSVs (preserving quoted commas, dropping extra columns) extracting `Short Description` (`subtopic`), `Event / Exercise` (populating `eventName`), `Event-Specific Demand`, `Observation Criteria`, `Assessed Unit` (populating `primaryOrg`), and `Warfighting Function` into `metadata.subtopicDetails` with hover inspection cards (`SubtopicHoverCard.tsx`).
- **2.14 Help Button (`UserGuideModal.tsx`):** Small `HelpCircle` button next to the Setup cogwheel opens a scrollable pop-up modal containing the Standalone — New User Guide (`Escape`, backdrop click, or `X` / `Got It` closes it).

---

## Component 3: `RecorderHUD.tsx` (Live Recording Transport & Console)
- **3.1 Session Summary Header:** Displays active event name, title, and location at the top of the HUD.
- **3.2 Live Status Pill:** Visual indicator reflecting `READY`, `LIVE RECORDING` (with pulsing red indicator), or `PAUSED`.
- **3.3 Encoder Pipeline Switcher:** Pre-start radio buttons selecting between Choice A (Web Worker MP3) and Choice B (Native Fallback).
- **3.4 Digital Elapsed Timer:** Real-time digital stopwatch (`HH:MM:SS`) tracking active recording duration. *(Fixed: anchored to high-precision wall clock timestamps to eliminate interval teardown/drift)*
- **3.5 Persistent Chunk Counter:** Counter showing the number of 2-second slices successfully written to IndexedDB.
- **3.6 Input Volume Meter:** Real-time percentage bar (0–100%) showing microphone level with high-volume clipping warnings (>90%).
- **3.7 Transport: Start Recording Button:** Requests microphone stream, starts audio context, initializes worker/recorder, and kicks off timers.
- **3.8 Transport: Pause Recording Button:** Halts timer, suspends audio capture, and holds current buffer without terminating stream.
- **3.9 Transport: Resume Recording Button:** Unpauses audio capture and resumes elapsed timer.
- **3.10 Transport: End Interview Button:** Displays confirmation dialog, finalizes audio encoding, flushes worker buffer, marks session completed, and moves to Step 3.
- **3.11 Back / Cancel Button:** Allows returning to Metadata setup if recording has not started yet.
- **3.12 Live Marker Persistence:** Passes `metadata.subtopics` to `MarkerBar`, and persists marker additions, inline note edits (`handleUpdateMarker`), category badge changes (`handleUpdateMarkerCategory`), and deletions (`handleDeleteMarker`) directly to IndexedDB.

---

## Component 4: `WaveformVisualizer.tsx` (Oscilloscope Canvas)
- **4.1 Canvas Initialization & Resize:** Responsive `<canvas>` element fitting the parent container width.
- **4.2 Idle Baseline State:** Draws a calm gray horizontal baseline when not recording.
- **4.3 Live Waveform Rendering:** Real-time oscilloscope wave sampled from `AnalyserNode.getByteTimeDomainData`.
- **4.4 Paused Visual State:** Draws a dashed amber line indicating paused state.
- **4.5 Animation Frame Cleanup:** Cancels `requestAnimationFrame` on unmount or state transition to prevent memory leaks.

---

## Component 5: `MarkerBar.tsx` (In-Flight Marker Toolbar)
- **5.1 Category Quick-Buttons:** One-tap marker creation buttons:
  - 5.1a **Key Quote** (`key_quote` — Gold/Amber)
  - 5.1b **Follow-up** (`follow_up` — Sky Blue)
  - 5.1c **Action Item** (`action_item` — Purple)
  - 5.1d **Topic Shift** (`topic_change` — Emerald)
  - 5.1e **Bookmark / Note** (`custom` — Slate)
- **5.2 Timestamp Anchor Calculation:** Calculates exact elapsed milliseconds offset (`timestampMs`) and formatted string (`00:14:32`).
- **5.3 Quick Note Input Field:** Text box allowing typing a note prior to tapping a category button or hitting Enter.
- **5.4 Keyboard Shortcut (Enter Key):** Submits current note and tags with active category on Enter press.
- **5.5 Disabled State:** Automatically disabled when recording is idle or finalized.
- **5.6 Subtopic Quick-Tag Buttons:** When `metadata.subtopics` are provided in Setup, renders a collapsible section (uncollapsed by default) just above the quick note input; selecting a subtopic immediately creates a `Key Topic` (`key_topic`) marker with the subtopic as its note and remains repeatable across multiple timestamps. Hovering any subtopic button displays its CSV supporting details (`SubtopicHoverCard`) when available.

---

## Component 6: `ActiveMarkersList.tsx` (Chronological Markers Feed)
- **6.1 Chronological Sorting:** Explicitly sorts and displays timestamped markers chronologically (`timestampMs` ascending).
- **6.2 Category Badges & Re-Categorization:** Visual tag styling matching the marker category colors and icons, including `Key Topic` (`key_topic`, teal `Tag` icon); clicking the badge toggles an inline picker of the category quick-buttons (`Key Quote`, `Follow-up`, `Action Item`, `Topic Shift`, `Note / Bookmark`, `Key Topic`) to fix misclassified markers during recording or review, persisted to IndexedDB. Hovering a `Key Topic` marker displays its imported CSV supporting details (`SubtopicHoverCard`) when available.
- **6.3 Marker Delete Action:** Trash icon allowing deletion of an errant marker (synced to IndexedDB during recording).
- **6.4 Empty State Display:** Helpful prompt when no markers have been added yet.
- **6.5 Interactive Click-to-Seek:** When rendered in review mode, clicking any marker triggers audio seeking.
- **6.6 Inline Note Editing:** Pencil icon toggles an inline note editor (`Enter` or Check to save, `Escape` or X to cancel) available both during recording (`RecorderHUD.tsx`) and post-recording (`ReviewPanel.tsx`), persisting updates to IndexedDB and exported JSON metadata.

---

## Component 7: `ReviewPanel.tsx` (Post-Interview Review, Export & Sync)
- **7.1 Finalized Session Overview:** Displays duration, file format, total size, event info, and participant roster.
- **7.2 Audio Playback Player:** Built-in `<audio>` player rendering the assembled audio blob URL.
- **7.3 Marker-to-Audio Seeking:** Clicking any marker in the review list updates `audioPlayer.currentTime` to that exact marker timestamp and plays. *(Fixed: markers now capture live millisecond offsets and format strings correctly)*
- **7.4 Download Audio File:** Creates a direct browser download of the assembled `.mp3` or `.webm` file. *(Updated: recording timestamp leading sanitized title or custom name, formatted as `<YYYYMMDD_HHMMSS>_<Title>.<ext>` or `<YYYYMMDD_HHMMSS>_<CustomName>.<ext>`)*
- **7.5 Export JSON Metadata:** Downloads complete structured JSON (`recordedAt`, `audioFileName`, `durationMs`, `format`, `session` including `subtopics` and CSV `subtopicDetails`, and chronologically sorted `markers`). *(Updated: formatted as `<YYYYMMDD_HHMMSS>_<Title>_metadata.json` or `<YYYYMMDD_HHMMSS>_<CustomName>_metadata.json`)*
- **7.6 Recorder & Media Set Sync (`Sync (Disabled)`):** Disabled in standalone mode (`isSyncDisabled = true`), directing users to MP3 and JSON downloads for transcription in GENAI or other AI platforms; retains `handleSyncToFoundry` / `osdkService` hook for connected deployments.
- **7.7 Sync Status Card:** Shows generated Media File RID, Ontology Object RID, and AIP Pipeline execution ID upon sync success when enabled.
- **7.8 New Interview Button:** Resets wizard back to Step 1.
- **7.9 AI Transcriber Prompt Copy / Download:** `Copy AI Prompt` and `Download AI Prompt` (`<BaseName>_prompt.txt`) buttons inside the `Recorder & Media Set Sync` card generate the session-specific transcription & post-transcript summary prompt enforcing marker priorities (`key_topic` > `action_item` > `key_quote` > other markers).

---

## Component 8: `RecoveryBanner.tsx` (IndexedDB Crash Recovery Banner)
- **8.1 Alert Banner Display:** Highlights uncommitted recording session found in browser storage.
- **8.2 Session Info Details:** Shows start date/time, total chunks stored, and audio format.
- **8.3 "Recover & Review" Button:** Assembles stored chunks and loads into ReviewPanel without data loss.
- **8.4 "Discard" Button:** Deletes uncommitted chunks from IndexedDB and clears banner.

---

## Component 9: `audioRecorder.ts` (Audio Capture & Encoding Service)
- **9.1 Secure Context Gate & Device Access:** `navigator.mediaDevices.getUserMedia` with mono (1-channel), 44.1 kHz, echo cancellation, and noise suppression.
- **9.2 AudioContext & Analyser Pipeline:** Sets up `AudioContext`, `MediaStreamAudioSourceNode`, and `AnalyserNode` for visualization and volume calculation.
- **9.3 Web Worker MP3 Encoding (Choice A):** Loads the MP3 Web Worker either from `${BASE_URL}mp3Worker.js` or from the inlined standalone `Blob` string (`window.__MP3_WORKER_CODE__`), streams PCM via modern `AudioWorkletNode` (`${BASE_URL}pcmWorkletProcessor.js` or `window.__PCM_WORKLET_CODE__` `Blob` URL on the dedicated audio rendering thread, with `ScriptProcessorNode` fallback), and emits 2-second MP3 chunks. *(Upgraded: supports single-file standalone bundling and eliminates deprecation warnings / main-thread UI jank)*
- **9.4 Native MediaRecorder (Choice B Fallback):** Fallback recording via `audio/webm;codecs=opus` or `audio/mp4` with 2-second slicing.
- **9.5 Pause / Resume State Handling:** Halts or resumes stream consumption without breaking the worker encoder instance.
- **9.6 Stop & Resource Teardown:** Flushes encoder, stops media stream tracks, disconnects audio nodes, and terminates worker cleanly.
- **9.7 Audio Level & Waveform Utilities:** Exposes `getVolumeLevel()` and `getAudioData(targetArray)`.

---

## Component 10: `storageService.ts` (IndexedDB Persistence Service)
- **10.1 Database Initialization:** Creates/opens `mp3_transcriber_db` with `sessions` and `chunks` object stores.
- **10.2 Session Record Put:** Saves and updates `ActiveSessionRecord` metadata and marker lists.
- **10.3 Audio Chunk Put:** Stores 2-second audio slices keyed by `[sessionId, chunkIndex]`.
- **10.4 Uncommitted Session Query:** Scans for sessions where `status === 'recording'`.
- **10.5 Chunk Retrieval & Sorting:** Retrieves all slices for a given session sorted by `chunkIndex`.
- **10.6 Stream Assembly (`assembleAudioBlob`):** Concatenates sequential chunk ArrayBuffers into a single unified `Blob`.
- **10.7 Session Completion & Cleanup:** Marks session completed or purges session and chunks from storage.

---

## Component 11: `osdkService.ts` (Palantir OSDK & AIP Service)
- **11.1 4-Tier Configuration Resolution:** Resolves `mediaSetRid`, `clientId`, `foundryUrl`, and `isMockMode` in priority order: (1) URL query parameters (`?mediaSetRid=...&mock=false`), (2) build-time `VITE_*` environment variables, (3) runtime `${BASE_URL}foundryConfig.json`, and (4) ambient `window.location.origin` with `credentials: 'include'`.
- **11.2 Mock / Offline Mode:** Simulates network upload, latency, and Foundry RID generation for offline testing.
- **11.3 Media Set Upload API:** Multipart binary upload of the audio blob to `/api/v2/mediaSets/{mediaSetRid}/files` with sanitized filename header.
- **11.4 Ontology Action Dispatcher:** Dispatches `CreateInterviewSession` action with session parameters, participants, and markers.
- **11.5 AIP Pipeline Trigger:** Triggers downstream asynchronous Speech-to-Text transform on the uploaded media reference.

---

## Component 12: `scripts/build-standalone.mjs` & `src/utils/appVariant.ts` (Standalone Desktop + Mobile HTML Bundler)
- **12.1 CSS & Module JS Inlining:** Reads `dist/index.html`, inlines compiled CSS into `<style>` and bundled JS into `<script type="module">` using `$`-safe replacement functions and escaping `</script>` sequences. Supports `--variant=desktop`, `--variant=mobile`, or default `all` to generate both `mp3-transcriber-standalone.html` (desktop) and `mp3-transcriber-standalone-mobile.html` (mobile, with `viewport-fit=cover` and mobile title).
- **12.2 Worker & AudioWorklet Inlining:** Concatenates `public/lame.all.js` + `public/mp3Worker.js` (stripping `importScripts`) into `window.__MP3_WORKER_CODE__` and `public/pcmWorkletProcessor.js` into `window.__PCM_WORKLET_CODE__`, alongside `window.__APP_VARIANT__` (`"desktop"` or `"mobile"`).
- **12.3 Mobile Variant Ergonomics & Audio Hardening (`appVariant.ts`):** When `isMobileVariant()` is active (`window.__APP_VARIANT__ === 'mobile'` or `?variant=mobile`), applies single-column forms, `16px` input font sizes (preventing iOS auto-zoom), collapsible waveform, 2-column marker grid, tap-to-inspect `Info` buttons for CSV details, Screen Wake Lock (`navigator.wakeLock`) during recording, `AudioContext.resume()`, and dynamic hardware `ctx.sampleRate` forwarding to `mp3Worker.js`.

---

## Component 13: `src/utils/transcriberPrompt.ts` (LLM Transcriber Prompt Generator)
- **13.1 Session-Bound Prompt Template:** Builds the Markdown prompt referencing the paired `<BaseName>.mp3` and `<BaseName>_metadata.json` files.
- **13.2 Priority & Summary Enforcement:** Instructs the transcriber LLM to enforce marker priority (`key_topic` > `action_item` > `key_quote` > `topic_change` / `follow_up` / `custom`) and produce a post-transcription summary covering Meaning, Intent, Categories, Subjects, and Topics.

---

## Component 14: `src/utils/csvParser.ts` & `SubtopicHoverCard.tsx` (Learning Demands CSV Import & Hover Card)
- **14.1 RFC 4180 CSV Parser (`parseCsvRows`):** Strips BOM and parses double-quoted fields so commas and newlines inside quotes are never treated as delimiters.
- **14.2 Learning Demands Extractor (`parseLearningDemandsCsv`):** Extracts `Short Description`, `Event / Exercise`, `Event-Specific Demand`, `Observation Criteria`, `Assessed Unit`, and `Warfighting Function` while dropping all other columns, auto-filling `eventName` and `primaryOrg`.
- **14.3 Floating Hover Card (`SubtopicHoverCard.tsx`):** Fixed-position viewport-aware tooltip displaying supporting CSV fields when hovering subtopic chips (`2.13`), `MarkerBar` subtopic buttons (`5.6`), or `Key Topic` markers (`6.2`).
