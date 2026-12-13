# MP3 Transcriber — Developer & Agent Guide

## Project Overview
In-browser MP3 Interview Transcriber and Recorder (**C2IA MP3 Recorder** standalone edition, with **Palantir Foundry / OSDK** and AIP native audio pipeline support).

## Tech Stack
- **Framework**: React 18 + TypeScript + Vite
- **Storage & Crash-Resilience**: IndexedDB (`mp3_transcriber_db`) with 2-second continuous slice persistence.
- **Audio Capture & Encoding**: Choice A — Web Worker background MP3 encoding (`lamejs`), with rollback support to native `MediaRecorder` (`audio/webm;codecs=opus`).
- **Standalone & Palantir Integration**: Single-file standalone HTML bundler (`scripts/build-standalone.mjs` -> `mp3-transcriber-standalone.html` for desktop and `mp3-transcriber-standalone-mobile.html` for mobile) with inlined Blob workers/worklets, plus `osdkService.ts` for Foundry Media Set multipart MP3 upload and Ontology actions when sync is enabled.

## Common Commands
```bash
npm run dev                     # Start local Vite development server on http://localhost:3000 (?variant=mobile previews mobile UI)
npm run build                   # TypeScript check (tsc) and production build (vite build)
npm run build:standalone        # Run tsc + vite build and bundle BOTH desktop + mobile standalone HTML files
npm run build:standalone:desktop # Bundle desktop mp3-transcriber-standalone.html only
npm run build:standalone:mobile  # Bundle mobile mp3-transcriber-standalone-mobile.html only
npm run preview                 # Preview production build locally
```

## Directory Structure
- `public/`: Static assets (`mp3Worker.js`, `lame.all.js`, `pcmWorkletProcessor.js`, `foundryConfig.json`) served untouched by bundler for Web Worker / AudioWorklet execution.
- `scripts/build-standalone.mjs`: Post-build script inlining `dist/` CSS/JS and `public/` worker/worklet code into `mp3-transcriber-standalone.html` (`window.__APP_VARIANT__ = "desktop"`) and `mp3-transcriber-standalone-mobile.html` (`window.__APP_VARIANT__ = "mobile"`).
- `src/types/`: TypeScript data models (`InterviewMetadata`, `Participant`, `InterviewMarker`, `ActiveSessionRecord`).
- `src/utils/`:
  - `appVariant.ts`: Resolves `desktop` vs `mobile` variant from `window.__APP_VARIANT__` or `?variant=mobile`.
  - `csvParser.ts`: RFC 4180 CSV parser extracting Learning Demands columns (`Short Description`, `Event / Exercise`, `Event-Specific Demand`, `Observation Criteria`, `Assessed Unit`, `Warfighting Function`) while preserving quoted commas and dropping unused columns.
  - `transcriberPrompt.ts`: Generates the LLM transcription and post-transcript summary prompt enforcing marker priorities (`key_topic` > `action_item` > `key_quote` > others).
- `src/services/`:
  - `audioRecorder.ts`: MediaStream audio capture, AudioContext analyser for live waveform, Web Worker MP3 encoder (external or inlined Blob worker/worklet), native rollback.
  - `storageService.ts`: IndexedDB persistence (`sessions`, `chunks`), slice saving, session recovery, stream concatenation.
  - `osdkService.ts`: 4-tier config loader, Foundry Media Set binary upload, and Ontology action dispatchers.
- `src/components/`:
  - `MetadataForm.tsx` & `UserGuideModal.tsx`: Pre-interview wizard (event, topic, location, date/time, lead observer, primary respondent, dynamic additional respondents, URL query param pre-fill, plus cogwheel Setup panel for custom timestamp-leading output filename, `*`-delineated subtopics, and Learning Demands CSV import, and a Help button pop-up showing the Standalone New User Guide).
  - `RecorderHUD.tsx`: Live recording console (timer, audio level meter, waveform canvas visualizer, pause/resume/stop controls, IndexedDB-persisted marker edits/deletes).
  - `MarkerBar.tsx`, `ActiveMarkersList.tsx` & `SubtopicHoverCard.tsx`: In-flight categorized bookmarking (`Key Quote`, `Follow-up`, `Action Item`, `Topic Shift`, `Key Topic` via collapsible subtopic pills, `Custom`) with millisecond timestamp anchors, chronological sorting, inline note editing, category badge re-classification, and floating CSV supporting-info hover cards.
  - `ReviewPanel.tsx`: Finalized review, synchronized audio player with seekable markers, inline marker note editing, timestamp-leading MP3 & ordered JSON downloads (`<YYYYMMDD_HHMMSS>_<Title|CustomName>`), `Copy AI Prompt` / `Download AI Prompt` (`_prompt.txt`), and Sync button (`Sync (Disabled)` in standalone mode).
  - `RecoveryBanner.tsx`: Crash recovery prompt when uncommitted recording chunks are detected.

## Obsidian Documentation Mirroring
Keep the mirrored standalone `.md` files in `C:\Users\ronni\Documents\RCB\AI & Engineering\Hermes\projects\MP3-Transcriber\STANDALONE\` (`Standalone — Overview.md`, `Standalone — Agents Guide.md`, `Standalone — Debugging Index.md`, `Standalone — Deployment Guide.md`, `Standalone — How To Guide.md`, `Standalone — How To Run Locally.md`, `Standalone — New User Guide.md`, `Standalone — Executive Summary.md`) updated whenever changes are made in the `Standalone-Enhancement` worktree. Also refresh the Obsidian-only `Standalone — How-To Flowchart Image Prompt.md` (image-generator flowchart prompt) whenever button labels, marker categories/colors, export file names, or the 3-step workflow change.
