# MP3 Transcriber & Recorder

> **Enterprise In-Browser MP3 Audio Recording, Timeline Bookmarking & Crash-Resilient Transcription Pipeline**  
> **Edition:** C2IA Observer Tools — the running app is titled `C2IA MP3 Recorder`, uses **Lead Observer / Primary Respondent** terminology, and ships as desktop and mobile single-file builds.  
> Optimized for **Palantir Foundry / OSDK**, AIP Speech-to-Text pipelines, and air-gapped browser environments.

[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=flat&logo=vite&logoColor=white)](https://vitejs.dev/)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=flat&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-Proprietary-blue.svg)](#)

---

## 🌟 Overview

**MP3 Transcriber** is a secure, browser-native interview recording and timeline bookmarking application designed for high-stakes operational interviews, field audio collection, and direct ingestion into enterprise data platforms like **Palantir Foundry**.

Running entirely on the client side, it captures pristine microphone audio, samples PCM data via `AudioWorklet`, encodes 128 kbps MP3 slices off the main thread using an in-memory `lamejs` Web Worker, and safeguards recordings against sudden browser crashes with continuous 2-second IndexedDB persistence.

---

## 🚀 Key Features

### 🎙️ 1. Studio-Grade Capture & Real-Time Visualization
- **Live Oscilloscope Waveform**: Real-time 60fps canvas visualizer powered by `AudioContext` and `AnalyserNode`.
- **Level Metering & Clipping Alerts**: Dynamic volume decibel meter with color transitions and peak clipping warnings (>90%).
- **Seamless Transport**: Record, Pause (holding buffer continuity without creating separate files), Resume, and End Interview controls.

### 🛡️ 2. Zero-Data-Loss Crash Resilience
- **Continuous 2-Second Slicing**: Audio buffers are written every 2 seconds into IndexedDB (`mp3_transcriber_db`).
- **Instant Crash Recovery**: If a tab closes, crashes, or reloads mid-interview, `RecoveryBanner` immediately detects the uncommitted session and restores the audio buffer and all marker metadata.

### ⚡ 3. Off-Thread Background MP3 Encoding
- **Web Worker MP3 Engine**: Audio compression runs inside a dedicated Web Worker via `lamejs`, preventing UI thread stutter or frame drops during heavy operations.
- **Native Rollback Support**: Automatic fallback to browser-native `MediaRecorder` (`audio/webm;codecs=opus` or `audio/mp4`) if Web Workers are restricted by host browser security policies.

### 📌 4. In-Flight Timeline Bookmarking
- **One-Click Categorized Markers**:
  - 💡 **Key Quote** (Amber)
  - ❓ **Follow-up** (Sky Blue)
  - ⚡ **Action Item** (Purple)
  - 🔄 **Topic Shift** (Emerald)
  - 🔖 **Custom Note** (Slate)
- **Millisecond Precision**: Automatically tags the exact audio time offset (`hh:mm:ss`) with inline quick-note annotations.

### 🎧 5. Interactive Review & Synchronized Playback
- **Seekable Waveform / Marker Playback**: Clicking any timeline bookmark automatically jumps the audio player to that exact timestamp.
- **One-Click Local Exports**: Download the finalized MP3 file (`<Title>_<SessionID>_<Timestamp>.mp3`) and structured JSON metadata.

### 🏢 6. Palantir Foundry / OSDK Integration & Standalone Deployment
- **Foundry Ingestion**: Direct multipart binary upload into Foundry Media Sets and Ontology Action triggers for AIP Speech-to-Text pipelines.
- **Config Flexibility**: Supports static config, environment variables, or zero-config URL query parameters (`?mediaSetRid=...&mock=false`).
- **Standalone Edition**: Compiles down to a single, zero-dependency `mp3-transcriber-standalone.html` file (776.9 KB desktop, 777.0 KB mobile) that embeds all CSS, workers, and libraries for embedding inside Palantir Slate or Workshop HTML iframes.

---

## 📚 Documentation

| Document | Repo file | For |
|---|---|---|
| Overview (this hub) | `README.md` | Everyone |
| Agents Guide | `AGENTS.md` | Developers, AI agents |
| Architecture & Data Model | `ARCHITECTURE.md` | Developers |
| Debugging Index | `DEBUGGING_INDEX.md` | Devs, testers, bug reporters |
| How To Run Locally | `HOW_TO_RUN_LOCALLY.md` | Developers |
| How To Guide | `HOW_TO_GUIDE.md` | Operators |
| Deployment Guide (Workshop) | `DEPLOYMENT_GUIDE.md` | Developers, hosts |
| Session log | `session-log.md` | Developers, agents |
| New User Guide | `Informationals/New User Guide — Getting Started with MP3 Transcriber.md` | New users |
| Executive Summary | `Informationals/Executive Summary — Capability & Enterprise Value.md` | Leadership, security |

Foundry-specific guides, kept alongside the set above:

| Document | Covers |
|---|---|
| `STANDALONE_DEPLOYMENT_GUIDE.md` | Building and deploying the single-file HTML build to Slate / Workshop |
| `HOW_TO_MANUALLY_DEPLOY_WITHOUT_GIT.md` | Deploying with no Git remote access |
| `FOUNDRY_CODE_REPO_PUSH_GUIDE.md` | Pushing local code to Foundry Code Repositories |
| `TECH_STACK_EVALUATION.md` | The recording-architecture decision record |

---

### 📋 7. Planned Subtopics & Learning Demands CSV Import

The cogwheel panel on the metadata step accepts a `*`-delimited list of planned discussion points, or imports a **Learning Demands CSV** (`Short Description`, `Event / Exercise`, `Event-Specific Demand`, `Observation Criteria`, `Assessed Unit`, `Warfighting Function`) using the same RFC 4180 contract as the Learning Demand Targets app. During recording, a **Key Topic** marker surfaces that row's supporting detail in a hover card.

### 🤖 8. AI Transcriber Prompt Export

`buildTranscriberPrompt()` generates a structured prompt asking a model for a verbatim diarized transcript plus an analytical summary, with explicit marker-priority rules. Exported alongside the audio and the JSON metadata.

### 📱 9. Desktop & Mobile Single-File Variants

`npm run build:standalone` emits both `mp3-transcriber-standalone.html` (776.9 KB) and `mp3-transcriber-standalone-mobile.html` (777.0 KB). The bundler stamps `window.__APP_VARIANT__`; `?variant=mobile` forces the mobile layout from either file.

---

## 🏗️ Architecture & Tech Stack

```
┌────────────────────────────────────────────────────────────────────────┐
│                          Browser Client Layer                          │
│                                                                        │
│  ┌───────────────────────┐              ┌───────────────────────────┐  │
│  │   Metadata Wizard     │ ──────────> │   Live Recording HUD      │  │
│  │ (Observer/Roster)     │              │ (AnalyserNode & Waveform) │  │
│  └───────────────────────┘              └─────────────┬─────────────┘  │
│                                                       │                │
│                                   ┌───────────────────┴─────────────┐  │
│                                   │ MediaStream & AudioWorklet Node │  │
│                                   └───────────────────┬─────────────┘  │
│                                                       │ Raw PCM        │
│                                                       ▼                │
│                            ┌────────────────────────────────────────┐  │
│                            │    Web Worker Background Encoder       │  │
│                            │   (lamejs mono MP3 @ 128 kbps)         │  │
│                            └───────────────────┬────────────────────┘  │
│                                                │ MP3 Slices (2s)       │
│                                                ▼                        │
│                            ┌────────────────────────────────────────┐  │
│                            │   IndexedDB (mp3_transcriber_db)       │  │
│                            │   Continuous Persistence & Recovery    │  │
│                            └───────────────────┬────────────────────┘  │
│                                                │ Complete Blob         │
│                                                ▼                        │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                      Review & Dispatch Layer                     │  │
│  │   • Seekable Marker Player   • MP3 & JSON Download               │  │
│  │   • Palantir Media Set Binary Upload & OSDK Ontology Actions     │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
```

- **Frontend Core**: React 18, TypeScript, Vite
- **UI Components & Icons**: Tailwind CSS, Lucide React
- **Audio Processing**: Web Audio API (`AudioContext`, `AnalyserNode`, `AudioWorklet`)
- **Compression**: `lamejs` running inside Web Workers
- **Client Storage**: IndexedDB (Native browser database)
- **Enterprise Sync**: Palantir Foundry `@osdk/client`

---

## 📁 Project Directory Structure

```text
MP3-Transcriber/
├── public/                       # Static assets served untouched
│   ├── lame.all.js               # LAME MP3 encoder library
│   ├── mp3Worker.js              # Dedicated audio encoding Web Worker
│   └── foundryConfig.json        # Static Foundry connection parameters (optional)
├── src/
│   ├── components/               # React UI Components
│   │   ├── ActiveMarkersList.tsx # In-flight timeline bookmark list
│   │   ├── MarkerBar.tsx         # Color-coded categorization buttons
│   │   ├── MetadataForm.tsx      # Pre-interview participant wizard
│   │   ├── RecorderHUD.tsx       # Live audio console, timer & level meter
│   │   ├── RecoveryBanner.tsx    # Crash detection & recovery banner
│   │   ├── ReviewPanel.tsx       # Review player, export & Palantir sync
│   │   └── WaveformVisualizer.tsx# Oscilloscope canvas visualizer
│   ├── services/
│   │   ├── audioRecorder.ts      # Audio capture, worker bridge & rollback
│   │   ├── storageService.ts     # IndexedDB chunking, sessions & recovery
│   │   └── osdkService.ts        # Foundry Media Set upload & Ontology actions
│   ├── types/                    # Core TypeScript definitions
│   │   └── index.ts              # InterviewMetadata, Participant, Markers
│   ├── App.tsx                   # Top-level state machine & navigation
│   └── main.tsx                  # React DOM entry point
├── AGENTS.md                     # Agent & engineering handbook
├── HOW_TO_RUN_LOCALLY.md         # Detailed local execution guide
├── STANDALONE_DEPLOYMENT_GUIDE.md# Single-file HTML compilation manual
├── package.json                  # Dependencies & build scripts
├── tsconfig.json                 # TypeScript compiler configuration
└── vite.config.ts                # Vite bundler configuration
```

---

## 💻 Getting Started Locally

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **Package Manager**: `npm` (v9+) or `pnpm`
- **Supported Browsers**: Google Chrome, Microsoft Edge, Mozilla Firefox, or Safari (Chromium-based browser recommended for full AudioWorklet performance).

### Installation & Development

1. **Clone the repository**:
   ```bash
   git clone https://github.com/hitmeat2/mp3-recorder.git
   cd mp3-recorder
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the local development server**:
   ```bash
   npm run dev
   ```

4. **Open in browser**:
   Navigate to [http://localhost:3000](http://localhost:3000).

> **Important**: Browsers strictly require a **Secure Context** (`https://` or `http://localhost`) to grant microphone access (`navigator.mediaDevices.getUserMedia`).

---

## 🛠️ Build & Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts Vite local development server with Hot Module Replacement (HMR) at port `3000`. |
| `npm run build` | Runs TypeScript type checking (`tsc`) and compiles optimized production assets into `dist/`. |
| `npm run preview` | Serves the production build locally to test bundle integrity before deployment. |

---

## 🌐 Palantir Foundry Configuration

The app seamlessly integrates with Palantir Foundry Media Sets and AIP Speech-to-Text pipelines.

### Connecting Without Hardcoding Secrets
You can point the application to your Foundry environment using three methods:

1. **URL Query Parameters** (ideal for Slate or Workshop iframe embeds):
   ```text
   http://localhost:3000/?mediaSetRid=ri.media-sets.main.set.12345&mock=false
   ```
2. **Static Config File**:
   Update `public/foundryConfig.json`:
   ```json
   {
     "mediaSetRid": "ri.media-sets.main.set.YOUR_RID_HERE",
     "mockUpload": false
   }
   ```
3. **Environment Variables**:
   Set `VITE_PALANTIR_MEDIA_SET_RID` and `VITE_MOCK_UPLOAD=false` in `.env.local`.

---

## 📦 Standalone Single-File Edition

For air-gapped environments or Palantir Workshop/Slate instances where external script hosting is restricted, the project can be bundled into a single file (`mp3-transcriber-standalone.html`).

- Inlines all CSS, JS, React runtime, and icons.
- Inlines the LAME Web Worker code via `window.__MP3_WORKER_CODE__` and instantiates it via `URL.createObjectURL(blob)`.
- Requires zero network calls or external CDN dependencies.
- See [STANDALONE_DEPLOYMENT_GUIDE.md](./STANDALONE_DEPLOYMENT_GUIDE.md) for full deployment details.

---

## 📄 License

Proprietary — Built for enterprise audio recording, transcription, and Palantir Foundry AIP pipelines.
