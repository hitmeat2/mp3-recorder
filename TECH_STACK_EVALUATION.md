# Next Step: Framework & Tech Stack Selection — Architecture Evaluation Guide

> **Document Type:** Research & Decision Guide (Printable Reference)  
> **Project:** MP3 Transcriber (Palantir OSDK)  
> **Target Environment:** Palantir Foundry Workspace / OSDK Microservice  
> **Author:** Architecture Planning & Technical Design  
> **Date:** December 2026  

---

## Executive Overview

This evaluation guide provides the technical trade-offs, governance implications, and architecture considerations for three critical design decisions in the **MP3 Transcriber** application:

1. **Frontend Framework & OSDK Hosting Architecture**
2. **Transcription Engine & Speaker Diarization Strategy**
3. **Audio Capture, Encoding & Failure-Resilience Pipeline**

A comparative decision scorecard is provided at the end of each topic, followed by an **Executive Decision Matrix** to support printing and technical reviews.

---

## Topic 1: Frontend Framework & OSDK Workspace Integration

### Option 1A: React 18+ with Vite & TypeScript (`@osdk/client` + `@osdk/react`)
- **Architecture:** Client-side Single Page Application (SPA) built with Vite, leveraging official Palantir `@osdk/client` SDK and `@osdk/react` hooks.
- **Hosting in Foundry:** Packaged as static assets and hosted via Foundry Custom Applications / Workspaces, or served via a lightweight Nginx container.
- **Audio API Support:** Direct access to native browser APIs (`navigator.mediaDevices`, `AudioContext`, `AudioWorklet`, `MediaRecorder`).
- **Pros:**
  - Official, first-class template for Palantir OSDK applications.
  - Sub-second hot module reloading (HMR) and fast build times.
  - Zero server-side runtime overhead; static bundle can be securely served within Foundry's iframe/sandbox policies.
  - Clean separation of UI state (timer, waveform visualizer, marker lists).
- **Cons:**
  - Requires handling API proxies during local development (`osdk.config.json` or Vite proxy) to talk to Foundry endpoints.
- **Best Fit:** **Primary Recommendation** for standard Palantir Workspace custom applications.

---

### Option 1B: Next.js (App Router / SSR) + Node.js Microservice
- **Architecture:** Full-stack React framework with server-side rendering (SSR), server actions, and embedded API route handlers.
- **Hosting in Foundry:** Deployed as a containerized microservice (Docker / Kubernetes container runner within Foundry infrastructure).
- **Audio API Support:** Audio capture remains strictly client-side (`use client` directives required for Web Audio APIs).
- **Pros:**
  - Can host backend utility endpoints (e.g., intermediate audio file merging, temporary storage, webhooks) within the same repository.
  - Server-side token management if custom authentication middleware is needed.
- **Cons:**
  - Unnecessary SSR overhead for a real-time recording HUD that requires client-side audio hardware access.
  - Foundry sandbox iframe restrictions can complicate Next.js server cookies and session persistence.
  - Heavier container resource footprint compared to static Vite builds.
- **Best Fit:** Only if the frontend repository must also double as a Node.js microservice backend.

---

### Option 1C: Native Foundry Workshop + Slate Custom Widgets
- **Architecture:** Low-code application built in Palantir Workshop, using custom TypeScript widgets (Slate or Custom IFrame Widgets) strictly for the recorder component.
- **Pros:**
  - Leverages Foundry's native layout, permission models, and filter widgets without writing a full SPA from scratch.
  - Directly binds to Ontology variables out of the box.
- **Cons:**
  - Iframe permission boundaries frequently block `navigator.mediaDevices.getUserMedia` (microphone) access depending on Foundry security policies (`Feature-Policy: microphone 'none'`).
  - Tight UI constraints make real-time audio waveforms, custom transport HUDs, and rapid hotkey markers clunky to build and maintain.
- **Best Fit:** Not recommended for audio recording due to browser microphone iframe permission hurdles.

---

### Comparison: Frontend Options

| Evaluation Metric | Option 1A: React + Vite (OSDK) | Option 1B: Next.js Container | Option 1C: Native Workshop Widget |
|---|---|---|---|
| **Palantir OSDK Compatibility** | ⭐⭐⭐⭐⭐ Native & Supported | ⭐⭐⭐⭐ Fully compatible | ⭐⭐⭐ Limited to widget bridge |
| **Microphone Hardware Access** | ⭐⭐⭐⭐⭐ Flawless (Direct Web Audio) | ⭐⭐⭐⭐ Client-only components | ⭐⭐ Risky (Iframe sandbox blocks mic) |
| **Development Speed & DX** | ⭐⭐⭐⭐⭐ High (Vite HMR) | ⭐⭐⭐ Moderate complexity | ⭐⭐ Low (Widget development cycle) |
| **Hosting Footprint** | ⭐⭐⭐⭐⭐ Minimal (Static assets) | ⭐⭐⭐ Requires active Node container | ⭐⭐⭐⭐⭐ Zero container needed |

---

## Topic 2: Transcription Engine & Diarization Strategy

### Option 2A: Containerized Whisper Microservice (`faster-whisper` + PyAnnote Diarization)
- **Architecture:** A dedicated Python FastAPI microservice running inside a Foundry container or self-hosted VPC container:
  - Speech-to-Text: `faster-whisper` (CTranslate2 implementation of OpenAI Whisper, 4x faster with lower VRAM).
  - Speaker Diarization: `pyannote.audio` (segments audio by speaker voice prints and maps them to registered interviewees).
- **Security & Governance:** Fully self-contained. Audio files never leave your Palantir network boundary; air-gap compliant.
- **Pros:**
  - **100% Data Sovereignty:** Critical for compliance, confidential corporate interviews, legal depositions, or medical audio.
  - **High Diarization Accuracy:** Directly identifies speaker turns and allows labeling speakers based on registered participants.
  - Zero per-minute API fees (fixed compute cost).
  - Customizable vocabulary, prompt conditioning, and technical acronym fine-tuning.
- **Cons:**
  - Requires GPU compute (NVIDIA T4 / A10G or modern CPU with multiple cores) in the deployment cluster.
  - Operational maintenance of the container image and model weights.
- **Best Fit:** Ideal for enterprise compliance, privacy-sensitive environments, and precise speaker diarization.

---

### Option 2B: Palantir AIP / Foundry Native Audio Pipelines
- **Architecture:** Upload MP3 directly to a Foundry Media Set, triggering an asynchronous AIP audio transformation or pipeline job that generates transcripts into an Ontology dataset.
- **Security & Governance:** Managed entirely by Palantir Foundry security controls and AIP LLM guardrails.
- **Pros:**
  - Deep native integration with Foundry pipelines, scheduling, and dataset lineage.
  - No external container infrastructure to deploy or maintain.
  - Automatic cataloging and permissioning via Foundry access controls.
- **Cons:**
  - Batch/asynchronous latency: Transcription takes minutes to trigger via pipeline builds rather than near-instant results upon ending the interview.
  - Speaker diarization capabilities depend on the specific AIP audio models enabled in your Foundry enrollment.
- **Best Fit:** Excellent if interviews are processed asynchronously in batches overnight or within scheduled pipeline runs.

---

### Option 2C: Enterprise Managed Cloud STT API (Deepgram Nova-2 / AssemblyAI / Azure Speech)
- **Architecture:** Frontend or microservice submits the finalized MP3 to an external managed API over HTTPS, receiving word-level timestamps and diarization in seconds.
- **Pros:**
  - **Ultra-low Latency:** Deepgram Nova-2 transcribes a 1-hour audio file in under 15 seconds.
  - Built-in live streaming transcription capabilities (interviewer sees text appear in real-time).
  - State-of-the-art automatic punctuation, paragraphing, and multi-speaker separation.
  - Zero infrastructure maintenance.
- **Cons:**
  - Audio data is transmitted outside the local Foundry network boundary (requires vendor security review & BAA/DPA).
  - Variable cost model ($0.0043 to $0.015 per audio minute).
- **Best Fit:** Best for rapid prototyping or environments where cloud API transmission is pre-approved and real-time streaming text is required.

---

### Comparison: Transcription Engines

| Evaluation Metric | Option 2A: Self-Hosted Whisper/PyAnnote | Option 2B: Palantir AIP Pipeline | Option 2C: Enterprise API (Deepgram) |
|---|---|---|---|
| **Data Privacy / Air-Gap** | ⭐⭐⭐⭐⭐ 100% on-prem / VPC secure | ⭐⭐⭐⭐⭐ Native Palantir enclave | ⭐⭐⭐ Dependent on vendor agreement |
| **Processing Speed** | ⭐⭐⭐⭐ Fast (near real-time on GPU) | ⭐⭐ Slow (Batch pipeline build) | ⭐⭐⭐⭐⭐ Blazing (15s per hour) |
| **Speaker Diarization** | ⭐⭐⭐⭐⭐ Excellent (`pyannote`) | ⭐⭐⭐ Basic / Model dependent | ⭐⭐⭐⭐⭐ Excellent out-of-the-box |
| **Infrastructure Effort** | ⭐⭐⭐ Requires container config | ⭐⭐⭐⭐⭐ Zero extra infra | ⭐⭐⭐⭐⭐ Zero extra infra |
| **Cost Predictability** | ⭐⭐⭐⭐⭐ Fixed compute cost | ⭐⭐⭐⭐ Included in Foundry capacity | ⭐⭐⭐ Per-minute usage billing |

---

## Topic 3: Audio Capture, Encoding & Crash-Resilience Strategy

### Option 3A: In-Browser MP3 Encoding via WebAssembly / Web Workers (`lamejs` / `@breezystack/lamejs`)
- **How It Works:** Audio captured via `AudioContext` and processed in a dedicated background `Web Worker` running a WebAssembly or JS-compiled LAME MP3 encoder.
- **Pros:**
  - Audio is compressed in real-time to standard MP3 (`.mp3`) directly in the user's browser.
  - Minimal bandwidth usage: upload payload is 10x smaller than raw WAV.
  - The resulting file is immediately standard MP3 compatible with all players without server-side transcoding.
- **Cons:**
  - Requires dedicated Web Worker to prevent UI stutter/lag during intense encoding.
- **Best Fit:** **Strongest Candidate** when the user explicitly requires MP3 output directly from the client.

---

### Option 3B: Native Browser `MediaRecorder` (WebM/Opus) + Server-Side Transcode
- **How It Works:** Native browser `MediaRecorder` API captures audio as compressed `audio/webm;codecs=opus` chunks with near-zero CPU overhead. Once the interview ends, the file is converted to MP3 on the backend microservice via `ffmpeg`.
- **Pros:**
  - Zero browser CPU strain (native hardware acceleration in modern browsers).
  - Smallest possible network footprint during recording.
- **Cons:**
  - Produces WebM/Ogg container natively, not pure MP3 on the client; requires an `ffmpeg` conversion step to achieve `.mp3`.
  - Safari iOS/macOS compatibility requires fallbacks to `audio/mp4` (AAC).
- **Best Fit:** Excellent if a backend microservice is already part of the deployment.

---

### Option 3C: Real-Time Audio Chunking + IndexedDB Crash Resilience (**Critical Architectural Pattern**)
Regardless of whether 3A or 3B is chosen, long interviews (30–90+ minutes) present a high risk of catastrophic loss if a browser tab is accidentally closed, refreshed, or crashes.

- **Recommended Architecture:**
  1. Capture audio in **5-second continuous slices**.
  2. Simultaneously commit each slice to client-side **`IndexedDB`** (persistent browser storage).
  3. Keep a lightweight state log of:
     - Elapsed milliseconds
     - Registered markers and timestamps
     - Interview metadata
  4. If the page is refreshed or crashes, the UI immediately displays:  
     *"Unsaved interview recovered from [Time]. Would you like to resume, finalize, or discard?"*
  5. Upon clicking **"End Interview"**, the engine concatenates the cached slices, runs final validation, uploads to Foundry, and purges the temporary local IndexedDB cache.

---

## Executive Decision Matrix & Next Steps

Print this matrix for team review and check off the approved architecture:

```
[ ] DECISION 1: FRONTEND FRAMEWORK
    [x] Recommended: React 18 + Vite + TypeScript (@osdk/client)
        Reason: Cleanest integration with Palantir OSDK, maximum DX, direct Web Audio API support.
    [ ] Alternative: Next.js Container Microservice
    [ ] Alternative: Workshop Custom Widget

[ ] DECISION 2: TRANSCRIPTION & DIARIZATION ENGINE
    [ ] Choice A: Self-Hosted Containerized Whisper + PyAnnote (Maximum Privacy / On-Prem)
    [ ] Choice B: Native Palantir AIP Foundry Pipeline (Asynchronous / Zero Infrastructure)
    [ ] Choice C: Enterprise API e.g., Deepgram (Fastest Turnaround / Live Streaming)

[ ] DECISION 3: AUDIO ENCODING & RESILIENCE
    [x] Mandatory: 5-Second Slices + IndexedDB Crash-Proof Local Cache
    [ ] Choice A: Direct Client-Side Web Worker LAME MP3 Encoder
    [ ] Choice B: Native MediaRecorder (WebM/Opus) + Backend Transcoder
```

---

## Questions to Guide Your Research

1. **Compliance / Data Location:** Does audio content contain sensitive/PII data that strictly prohibits egress to external APIs (e.g., Deepgram/OpenAI)? If yes, **Option 2A (Self-Hosted Whisper)** or **Option 2B (Palantir AIP)** is mandatory.
2. **Turnaround Time Requirement:** Does the interviewer need to see the transcript immediately after hitting "End Interview" (within 30 seconds), or is a background delay of 5–15 minutes acceptable via Foundry pipelines?
3. **Target Device Environment:** Will interviewers use corporate laptops (Chrome / Edge) with reliable connectivity, or field devices (tablets/laptops with intermittent network)? If network drops are possible, client-side IndexedDB caching is essential.
