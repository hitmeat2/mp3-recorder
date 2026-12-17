# MP3 Transcriber & Recorder

> **In-browser interview recording with timeline bookmarking, crash-resilient capture and one-click export for transcription.**  
> **Deliverable:** `mp3-transcriber-standalone.html` (776.9 KB) and `mp3-transcriber-standalone-mobile.html` (776.9 KB) — self-contained HTML files. No install, no server, no account.  
> **Project Folder:** `<app-root>`  
> **Edition:** The running app is titled `C2IA MP3 Recorder` and uses **Lead Observer / Primary Respondent** terminology.  
> **Stack:** React 18 + TypeScript 5 + Vite 5 + `lucide-react`  
> **Date:** December 2026  

[![React](https://img.shields.io/badge/React-18.3.1-61dafb.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6.3-3178c6.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5.4.11-646cff.svg)](https://vite.dev/)
[![Lucide Icons](https://img.shields.io/badge/Lucide-React-f56565.svg)](https://lucide.dev/)
[![Client Side](https://img.shields.io/badge/Architecture-100%25%20Client--Side-brightgreen.svg)](#-data-privacy--persistence)
[![Standalone Bundle](https://img.shields.io/badge/Deliverable-Single--File%20HTML-14b8a6.svg)](#-standalone-single-file-edition)

---

## 🌟 Overview

**MP3 Transcriber & Recorder** is a browser-native interview recorder for observers running
high-stakes operational interviews and field audio collection. It captures microphone audio, lets the
observer drop categorized bookmarks on the timeline while the interview is still running, and exports
the finished recording together with structured metadata and a ready-to-paste transcription prompt.

It runs entirely on the client side: an `AudioWorklet` samples raw PCM, a Web Worker encodes 128 kbps
MP3 slices off the main thread so the UI never stutters, and every 2 seconds the encoded buffer is
written into IndexedDB (`mp3_transcriber_db`) — so a crashed or closed tab loses nothing. Both
desktop and mobile editions ship as single self-contained HTML files.

---

## 🚀 Key Features

### 🎙️ 1. Studio-Grade Capture & Live Visualization (`src/components/RecorderHUD.tsx`, `src/components/WaveformVisualizer.tsx`, `src/services/audioRecorder.ts`)
- **Live oscilloscope:** A real-time canvas waveform driven by `AudioContext` and `AnalyserNode`.
- **Level metering:** An **`Input Meter`** with colour transitions and a **`CLIPPING`** warning on peaks.
- **Full transport:** **`Start Interview`**, **`Pause`**, **`Resume`**, **`End Interview`** and **`Cancel / Back`** — pausing holds buffer continuity rather than starting a second file.

### 🛡️ 2. Zero-Data-Loss Crash Recovery (`src/services/storageService.ts`, `src/components/RecoveryBanner.tsx`)
- **Continuous 2-second slicing:** Encoded audio is committed to IndexedDB (`mp3_transcriber_db`) every 2 seconds while recording.
- **Instant recovery:** If the tab closes, crashes or reloads mid-interview, a banner offers **`Recover & Review`** or **`Discard`**, restoring both the audio buffer and all marker metadata.

### ⚡ 3. Off-Thread MP3 Encoding (`public/mp3Worker.js`, `public/lame.all.js`, `public/pcmWorkletProcessor.js`)
- **Worker-based compression:** Mono MP3 encoding at 128 kbps runs inside a dedicated Web Worker, keeping the main thread free for the waveform and the UI.
- **Automatic rollback:** Falls back to the browser's native `MediaRecorder` (`audio/webm;codecs=opus` or `audio/mp4`) if Web Workers are restricted by host browser policy.

### 📌 4. In-Flight Timeline Bookmarking (`src/components/MarkerBar.tsx`, `src/components/ActiveMarkersList.tsx`)
- **Five one-click categories**, each stamped with the exact audio offset (`hh:mm:ss`) and an optional inline quick note:

  | Marker | Colour | Icon |
  |---|---|---|
  | **`Key Quote`** | Amber `#fbbf24` | `Sparkles` |
  | **`Follow-up`** | Sky `#38bdf8` | `HelpCircle` |
  | **`Action Item`** | Purple `#a855f7` | `CheckSquare` |
  | **`Topic Shift`** | Emerald `#10b981` | `RefreshCw` |
  | **`Note / Bookmark`** | Slate `#94a3b8` | `Bookmark` |

### 📋 5. Planned Subtopics & Learning Demands CSV Import (`src/components/MetadataForm.tsx`, `src/utils/csvParser.ts`, `src/components/SubtopicHoverCard.tsx`)
- **Two ways to plan:** A `*`-delimited list of planned discussion points, or **`Import CSV`** of a Learning Demands sheet (`Short Description`, `Event / Exercise`, `Event-Specific Demand`, `Observation Criteria`, `Assessed Unit`, `Warfighting Function`) using the same RFC 4180 contract as the Learning Demand Targets app; **`Clear CSV`** removes it.
- **Context while recording:** A **Key Topic** marker surfaces that row's supporting detail in a hover card without leaving the recording screen.

### 🎧 6. Review, Export & Media-Set Sync (`src/components/ReviewPanel.tsx`, `src/utils/transcriberPrompt.ts`, `src/services/osdkService.ts`)
- **Seekable marker playback:** Clicking any bookmark jumps the player to that exact timestamp.
- **Three local exports:** the finished MP3, **`Export JSON Metadata`**, and **`Download AI Prompt`** — a structured prompt from `buildTranscriberPrompt()` asking a model for a verbatim diarized transcript plus an analytical summary, with explicit marker-priority rules.
- **Optional enterprise sync:** A **`Recorder & Media Set Sync`** panel uploads the finished binary and triggers the configured ingestion action; it is disabled until connection settings are supplied, and **`New Interview`** resets the workspace.

---

## 📚 Documentation

This project follows the Web App Framework documentation set, mirrored to Obsidian. Additional
deployment and tech-evaluation guides live alongside these in the repo root.

| Document | Repo file | For |
|---|---|---|
| Overview *(this hub)* | `README.md` | Everyone |
| [[Agents Guide]] | `AGENTS.md` | Developers, AI agents |
| [[Architecture & Data Model]] | `ARCHITECTURE.md` | Developers |
| [[Debugging Index]] | `DEBUGGING_INDEX.md` | Devs, testers, bug reporters |
| [[How To Run Locally]] | `HOW_TO_RUN_LOCALLY.md` | Developers |
| [[How To Guide]] | `HOW_TO_GUIDE.md` | Operators |
| [[New User Guide — Getting Started with MP3 Transcriber]] | `Informationals/New User Guide — Getting Started with MP3 Transcriber.md` | New users |
| [[Executive Summary — Capability & Enterprise Value]] | `Informationals/Executive Summary — Capability & Enterprise Value.md` | Leadership, security |
| [[Standalone Deployment Guide]] | `DEPLOYMENT_GUIDE.md`, `STANDALONE_DEPLOYMENT_GUIDE.md` | Developers, hosts |
| [[How-To Flowchart Image Prompt]] | *(Obsidian only)* | Whoever makes the onboarding poster |
| Session log | `session-log.md` | Developers, agents |

Report bugs against the numbered items in `DEBUGGING_INDEX.md` (`1.1`–`14.3`) — for example
"check `4.3` and `7.2`" — rather than describing them in prose.

---

## 🏗️ Architecture & Tech Stack

```text
┌──────────────────────────────────────────────────────────────────────┐
│                      Browser Client (no server)                      │
│                                                                      │
│   ┌────────────────────────┐        ┌────────────────────────────┐   │
│   │ MetadataForm           │ ─────▶ │ RecorderHUD + MarkerBar    │   │
│   │ observer, respondents, │        │ waveform, meter, markers   │   │
│   │ planned subtopics /CSV │        └─────────────┬──────────────┘   │
│   └────────────────────────┘                      │ raw PCM          │
│                                                   ▼                  │
│                            ┌────────────────────────────────────┐    │
│                            │ AudioWorklet ─▶ Web Worker encoder │    │
│                            │ mono MP3 @ 128 kbps, off-thread    │    │
│                            └─────────────────┬──────────────────┘    │
│                                              │ 2-second slices       │
│                                              ▼                       │
│                            ┌────────────────────────────────────┐    │
│                            │ IndexedDB  mp3_transcriber_db      │    │
│                            │ continuous persistence & recovery  │    │
│                            └─────────────────┬──────────────────┘    │
│                                              │ complete blob         │
│                                              ▼                       │
│   ┌──────────────────────────────────────────────────────────────┐   │
│   │ ReviewPanel — seekable playback, MP3 / JSON / AI prompt,     │   │
│   │ optional media-set sync                                      │   │
│   └──────────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────────┘
```

- **Frontend Core:** React 18.3.1, TypeScript 5.6.3, Vite 5.4.11
- **UI & Icons:** Hand-written CSS (no CSS framework), `lucide-react`
- **Audio:** Web Audio API — `AudioContext`, `AnalyserNode`, `AudioWorklet`
- **Compression:** LAME (`public/lame.all.js`) inside a Web Worker
- **Client Storage:** IndexedDB — `mp3_transcriber_db`
- **Bundling:** Vite production build plus `scripts/build-standalone.mjs` (desktop + mobile variants)
- **Backend:** None. The app runs with no server of its own.

Full type definitions, the recovery protocol and the component tree are in
[[Architecture & Data Model]].

---

## 🔒 Data, Privacy & Persistence

- **Recordings stay on the device.** Audio, markers and metadata live in the browser's own IndexedDB (`mp3_transcriber_db`) for the duration of a session; nothing is transmitted while you record.
- **The built file loads with zero external requests.** No CDN, no analytics, and `index.html` deliberately loads no webfont, so the standalone file works offline and in proxy-restricted environments.
- **Data leaves only when you choose.** Audio moves off the machine in exactly two ways: the local downloads (MP3, JSON metadata, AI prompt), and the optional media-set sync, which stays disabled until connection settings are supplied.
- **Microphone access needs a secure context.** Browsers grant `getUserMedia` only over `https://` or `http://localhost`.
- **Private/Incognito windows clear storage when they close.** Use a normal browser profile for interviews you need to keep.

---

## 📁 Project Directory Structure

```text
<app-root>/
├── README.md                               # This overview hub
├── AGENTS.md                               # Developer & agent handbook + doc sync rule
├── ARCHITECTURE.md                         # Types, storage, component tree, build
├── DEBUGGING_INDEX.md                      # Numbered feature inventory (1.1–14.3)
├── HOW_TO_RUN_LOCALLY.md                   # Dev server, builds, troubleshooting
├── HOW_TO_GUIDE.md                         # Complete operator manual
├── DEPLOYMENT_GUIDE.md                     # Hosting the app
├── STANDALONE_DEPLOYMENT_GUIDE.md          # Single-file HTML deployment detail
├── TECH_STACK_EVALUATION.md                # Recording-architecture decision record
├── session-log.md                          # Dated log of each working session
├── Informationals/
│   ├── New User Guide — Getting Started with MP3 Transcriber.md
│   └── Executive Summary — Capability & Enterprise Value.md
├── mp3-transcriber-standalone.html         # Committed desktop build (776.9 KB)
├── mp3-transcriber-standalone-mobile.html  # Committed mobile build (776.9 KB)
├── index.html                              # Vite entry point; loads no webfont, by design
├── package.json                            # Dependencies & npm scripts
├── tsconfig.json                           # TypeScript compiler options
├── vite.config.ts                          # base './', port 3000, COOP/COEP headers
├── public/
│   ├── lame.all.js                         # LAME MP3 encoder library
│   ├── mp3Worker.js                        # Audio encoding Web Worker
│   ├── pcmWorkletProcessor.js              # AudioWorklet PCM sampler
│   └── foundryConfig.json                  # Optional static media-set connection settings
├── scripts/
│   └── build-standalone.mjs                # Inlines dist/, workers and worklet into one file
└── src/
    ├── App.tsx                             # Top-level state machine & navigation
    ├── main.tsx                            # React DOM entry point
    ├── index.css                           # Global styles and theme
    ├── types/
    │   └── index.ts                        # InterviewMetadata, Participant, markers
    ├── utils/
    │   ├── appVariant.ts                   # Desktop / mobile variant resolution
    │   ├── csvParser.ts                    # RFC 4180 Learning Demands CSV parser
    │   └── transcriberPrompt.ts            # buildTranscriberPrompt()
    ├── services/
    │   ├── audioRecorder.ts                # Capture, worker bridge & native rollback
    │   ├── storageService.ts               # IndexedDB chunking, sessions & recovery
    │   └── osdkService.ts                  # Media-set upload & ingestion action
    └── components/
        ├── MetadataForm.tsx                # Pre-interview participant wizard
        ├── RecorderHUD.tsx                 # Live console, timer & level meter
        ├── WaveformVisualizer.tsx          # Oscilloscope canvas
        ├── MarkerBar.tsx                   # Colour-coded marker buttons
        ├── ActiveMarkersList.tsx           # In-flight bookmark list
        ├── SubtopicHoverCard.tsx           # Planned-subtopic detail hover card
        ├── RecoveryBanner.tsx              # Crash detection & recovery
        ├── ReviewPanel.tsx                 # Playback, exports & media-set sync
        └── UserGuideModal.tsx              # In-app operator guide
```

---

## 💻 Getting Started Locally

### Prerequisites
- **Node.js:** current LTS (20 or later)
- **Package manager:** `npm` (v9+)
- **Browser:** a Chromium-based browser is recommended for full `AudioWorklet` performance; Firefox and Safari also work.

### Installation & Development

1. **Clone the repository:**
   ```bash
   git clone https://github.com/hitmeat2/mp3-recorder.git
   cd mp3-recorder
   ```
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Start the dev server:**
   ```bash
   npm run dev
   ```
4. **Open in your browser:** [http://localhost:3000](http://localhost:3000) (Vite moves to `3001` if the port is busy).

> **Secure context required:** Browsers grant microphone access (`navigator.mediaDevices.getUserMedia`)
> only over `https://` or `http://localhost`. Recording therefore cannot be tested by opening the
> standalone file from `file://` — use the dev server or an HTTPS host.

Step-by-step setup and troubleshooting live in [[How To Run Locally]].

---

## 🛠️ Build & Scripts

> **Note:** this app has not yet adopted the framework's `build` / `build:dist` split. Here, `build`
> produces `dist/` and **`build:standalone` is the script that emits the single-file HTML.**

| Command | Description |
|---|---|
| `npm run dev` | Starts the Vite dev server with HMR on port `3000`. |
| `npm run build` | `tsc && vite build` — production output in `dist/` only. |
| `npm run build:standalone` | Runs `build`, then emits both single-file HTML variants. **This is the deliverable build.** |
| `npm run build:standalone:desktop` | Emits `mp3-transcriber-standalone.html` only. |
| `npm run build:standalone:mobile` | Emits `mp3-transcriber-standalone-mobile.html` only. |
| `npm run preview` | Serves `dist/` locally (default port `4173`) to test the production build. |

**Rebuild with `npm run build:standalone` before any commit that changes `src/`.**

---

## 📦 Standalone Single-File Edition

`npm run build:standalone` produces two deliverables, each 776.9 KB:

- `mp3-transcriber-standalone.html` — desktop layout
- `mp3-transcriber-standalone-mobile.html` — mobile layout

Both inline all CSS, JavaScript, the React runtime and the Lucide icon set, and make **zero external
requests** on load. The MP3 encoder and the PCM worklet are inlined as `window.__MP3_WORKER_CODE__`
and `window.__PCM_WORKLET_CODE__` strings and started from Blob URLs, so no separate worker file has
to be served. The bundler stamps `window.__APP_VARIANT__`, and `?variant=mobile` forces the mobile
layout from either file.

Serve over HTTPS (or `localhost`) wherever recording is required — see the secure-context note above.
Hosting options and the verification checklist are in [[Standalone Deployment Guide]].

---

## ⚙️ Configuration & URL Parameters

| Parameter | Values | Effect |
|---|---|---|
| `variant` | `desktop` \| `mobile` | Forces the layout from either built file (`?variant=mobile`). |

The optional media-set sync reads its connection settings from `public/foundryConfig.json`, from
build-time environment variables, or from URL query parameters; the full parameter list and the
precedence order are documented in [[Standalone Deployment Guide]] rather than here, because they
carry environment-specific identifiers.

---

## 📄 License & Source

- **Repository:** [https://github.com/hitmeat2/mp3-recorder](https://github.com/hitmeat2/mp3-recorder)
- **License:** Private project — `package.json` sets `"private": true` and declares no licence.
