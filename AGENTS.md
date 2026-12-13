# MP3 Transcriber — Developer & Agent Guide

## Project Overview
In-browser MP3 Interview Transcriber and Recorder built for **Palantir Foundry / OSDK** Workspaces and AIP native audio pipelines.

## Tech Stack
- **Framework**: React 18 + TypeScript + Vite
- **Storage & Crash-Resilience**: IndexedDB (`mp3_transcriber_db`) with 2-second continuous slice persistence.
- **Audio Capture & Encoding**: Choice A — Web Worker background MP3 encoding (`lamejs`), with rollback support to native `MediaRecorder` (`audio/webm;codecs=opus`).
- **Palantir Integration**: `@osdk/client` actions for Ontology object commits + Foundry Media Set multipart MP3 upload for AIP Speech-to-Text pipeline execution.

## Common Commands
```bash
npm run dev              # Start local Vite development server on http://localhost:3000
npm run build            # TypeScript check (tsc) and production build (vite build)
npm run build:standalone # build, then inline everything into mp3-transcriber-standalone.html
npm run preview          # Preview production build locally
```

## Directory Structure
- `public/`: Static assets (`mp3Worker.js`, `lame.all.js`, `pcmWorkletProcessor.js`) served untouched by bundler for Web Worker execution.
- `scripts/build-standalone.mjs`: Post-build bundler. Inlines the CSS, the module JS, the LAME worker (`window.__MP3_WORKER_CODE__`) and the AudioWorklet (`window.__PCM_WORKLET_CODE__`) into one HTML file. Accepts `--variant=desktop|mobile|all`; `build:standalone` requests `desktop` only, because the mobile variant's `src/utils/appVariant.ts` is not present on `main`.
- `mp3-transcriber-standalone.html`: **Committed build output** (738.6 KB). Rebuild with `npm run build:standalone` before committing any `src/` change, or the tracked artifact goes stale.
- `src/types/`: TypeScript data models (`InterviewMetadata`, `Participant`, `InterviewMarker`, `ActiveSessionRecord`).
- `src/services/`:
  - `audioRecorder.ts`: MediaStream audio capture, AudioContext analyser for live waveform, Web Worker MP3 encoder, native rollback.
  - `storageService.ts`: IndexedDB persistence (`sessions`, `chunks`), slice saving, session recovery, stream concatenation.
  - `osdkService.ts`: Foundry Media Set binary upload and Ontology action dispatchers.
- `src/components/`:
  - `MetadataForm.tsx`: Pre-interview wizard (event, location, date/time, lead interviewer, primary interviewee, dynamic additional interviewees).
  - `RecorderHUD.tsx`: Live recording console (timer, audio level meter, waveform canvas visualizer, pause/resume/stop controls).
  - `MarkerBar.tsx` & `ActiveMarkersList.tsx`: In-flight categorized bookmarking (`Key Quote`, `Follow-up`, `Action Item`, `Topic Shift`, `Custom`) with millisecond timestamp anchors.
  - `ReviewPanel.tsx`: Finalized review, synchronized audio player with seekable markers, MP3 & JSON download, and Palantir sync.
  - `RecoveryBanner.tsx`: Crash recovery prompt when uncommitted recording chunks are detected.
