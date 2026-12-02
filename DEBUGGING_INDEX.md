# Debugging Index — Component & Feature Inventory

> **Document:** Debugging Index  
> **Project:** MP3 Transcriber (Palantir OSDK)  
> **Purpose:** Numbered reference of all application components and sub-features to facilitate targeted, systematic debugging.  
> **Date:** December 2026  

---

## Component 1: `App.tsx` (Application Shell & Workflow Router)
- **1.1 Wizard State Transitions:** Navigation between Step 1 (`metadata`), Step 2 (`recording`), and Step 3 (`review`).
- **1.2 Step Indicator Header:** Top visual progress breadcrumbs with step numbers and checkmarks.
- **1.3 Crash Session Detection on Mount:** On initial load, queries IndexedDB for uncommitted sessions (`status === 'recording'`).
- **1.4 Crash Recovery Action Trigger:** Passing recovery confirmation to restore session metadata and transition directly to review/playback.
- **1.5 New Interview Reset:** "New Interview" action resetting state and returning to Step 1.

---

## Component 2: `MetadataForm.tsx` (Pre-Interview Metadata Capture)
*(All inputs updated with explicit `id`, `name`, and matching `<label htmlFor="...">` attributes for browser autofill and accessibility compliance)*
- **2.1 Event Name Input:** Required text field for event or project name.
- **2.2 Topic / Subject Input:** Required text field for interview subject matter.
- **2.3 Location / Venue Input:** Text input pre-filled with default location/virtual room.
- **2.4 Date & Time Picker:** Local datetime picker pre-filled with the current timestamp.
- **2.5 Description / Context Area:** Optional textarea for interview background notes.
- **2.6 Lead Interviewer Inputs:** Name and Title/Role inputs for the primary interviewer.
- **2.7 Primary Interviewee Inputs:** Name, Title, and Organization/Department fields.
- **2.8 Dynamic Additional Interviewees:** "+ Add Additional Interviewee" button dynamically creating extra participant rows.
- **2.9 Additional Interviewee Removal:** Delete button removing a specific additional interviewee row.
- **2.10 Pre-flight Form Validation & Submission:** Validation gate ensuring required fields are non-empty and auto-generating session ID before proceeding to HUD.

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

---

## Component 6: `ActiveMarkersList.tsx` (Chronological Markers Feed)
- **6.1 Chronological Sorting:** Displays timestamped markers ordered chronologically.
- **6.2 Category Badges:** Visual tag styling matching the marker category colors and icons.
- **6.3 Marker Delete Action:** Trash icon allowing deletion of an errant marker.
- **6.4 Empty State Display:** Helpful prompt when no markers have been added yet.
- **6.5 Interactive Click-to-Seek:** When rendered in review mode, clicking any marker triggers audio seeking.

---

## Component 7: `ReviewPanel.tsx` (Post-Interview Review & Palantir Sync)
- **7.1 Finalized Session Overview:** Displays duration, file format, total size, event info, and participant roster.
- **7.2 Audio Playback Player:** Built-in `<audio>` player rendering the assembled audio blob URL.
- **7.3 Marker-to-Audio Seeking:** Clicking any marker in the review list updates `audioPlayer.currentTime` to that exact marker timestamp and plays. *(Fixed: markers now capture live millisecond offsets and format strings correctly)*
- **7.4 Download Audio File:** Creates a direct browser download of the assembled `.mp3` or `.webm` file. *(Updated: sanitized title, session ID, and recording timestamp formatted as `<Title>_<SessionID>_<YYYYMMDD_HHMMSS>.<ext>`)*
- **7.5 Export JSON Metadata:** Downloads complete structured JSON containing session info, participants, marker timestamps, and the matching `audioFileName`. *(Updated: formatted as `<Title>_<SessionID>_<YYYYMMDD_HHMMSS>_metadata.json`)*
- **7.6 Palantir OSDK Sync Button:** Triggers upload to Foundry Media Set (passing formatted filename in `Content-Disposition`) and creates `InterviewSession` Ontology object.
- **7.7 Palantir Sync Status Card:** Shows generated Media File RID, Ontology Object RID, and AIP Pipeline execution ID upon success.
- **7.8 New Interview Button:** Resets wizard back to Step 1.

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
- **9.3 Web Worker MP3 Encoding (Choice A):** Spawns `/mp3Worker.js`, streams PCM via modern `AudioWorkletNode` (`/pcmWorkletProcessor.js` on dedicated audio rendering thread with `ScriptProcessorNode` fallback), and emits 2-second MP3 chunks. *(Upgraded: eliminated browser deprecation warning and main-thread UI jank)*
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
- **11.1 Configuration State:** Stores Foundry host URL, client ID, auth token, and media set RID.
- **11.2 Mock / Offline Mode:** Simulates network upload, latency, and Foundry RID generation for local testing.
- **11.3 Media Set Upload API:** Multipart binary upload of the audio blob to `/api/v2/mediaSets/{mediaSetRid}/files` with sanitized filename header.
- **11.4 Ontology Action Dispatcher:** Dispatches `CreateInterviewSession` action with session parameters, participants, and markers.
- **11.5 AIP Pipeline Trigger:** Triggers downstream asynchronous Speech-to-Text transform on the uploaded media reference.
