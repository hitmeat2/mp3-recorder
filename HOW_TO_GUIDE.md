# How To Guide — MP3 Transcriber & Interview Recorder

> **Document:** Complete End-to-End User Manual  
> **Project:** MP3 Transcriber (Palantir OSDK)  
> **Audience:** Interviewers, Investigators, Analysts, Engineers  
> **Date:** December 2026  

---

## Table of Contents
1. [Overview & Application Workflow](#1-overview--application-workflow)
2. [Step 1: Pre-Interview Metadata Setup](#2-step-1-pre-interview-metadata-setup)
3. [Step 2: Live Recording HUD & In-Flight Markers](#3-step-2-live-recording-hud--in-flight-markers)
4. [Step 3: Review, Playback & Palantir OSDK Sync](#4-step-3-review-playback--palantir-osdk-sync)
5. [Browser Crash Recovery Protocol](#5-browser-crash-recovery-protocol)
6. [Complete End-to-End Walkthrough Example](#6-complete-end-to-end-walkthrough-example)
7. [Button & Control Reference Matrix](#7-button--control-reference-matrix)

---

## 1. Overview & Application Workflow

The **MP3 Transcriber** is a professional interview recording console designed for high-fidelity audio capture, instant timeline bookmarking, and native Palantir Foundry / OSDK integration.

The application follows a strict 3-phase lifecycle:
```text
[Step 1: Metadata Setup] ──> [Step 2: Live Recording HUD] ──> [Step 3: Review & Sync]
  • Session Details            • Mic Input & Waveform           • Audio Playback Scrub
  • Multi-Participant Roster   • Pause / Resume Controls        • Seekable Timeline Markers
  • Date, Time & Venue         • In-Flight Categorized Markers  • Palantir AIP & Media Set Sync
```

---

## 2. Step 1: Pre-Interview Metadata Setup

Before recording begins, capture the administrative and relational metadata needed by Palantir Ontology.

### Form Fields & Features

| Field Name | Type | Description |
|---|---|---|
| **Event Name** | Required Text | Name of the overarching initiative, trial, project sprint, or hearing. |
| **Topic / Subject** | Required Text | Specific subject matter covered in this recording. |
| **Location / Venue** | Optional Text | Physical room, address, or virtual conference link. Default: `Foundry Conference Room A / Virtual`. |
| **Date & Time** | Datetime Picker | Scheduled start time (automatically initialized to the current moment). |
| **Context / Description** | Optional Textarea | Background summary, legal disclaimers, or reference case numbers. |
| **Lead Interviewer** | Text Inputs | Full name and professional title/role of the primary interviewer. |
| **Primary Interviewee** | Required Text Inputs | Full name, title, and organization/department of the key interviewee. |

### Adding & Removing Additional Interviewees
- **`+ Add Additional Interviewee` Button:** Appends a new interviewee card to support panel discussions, witness interviews, or multi-person debriefs.
- **Trash Icon Button (`Remove`):** Drops an added interviewee row if added by mistake.

### Transition Action
- **`Proceed to Recording HUD ->` Button:** Validates required fields, mints a unique session identifier (`interview_...`), initializes session state, and advances to Step 2.

---

## 3. Step 2: Live Recording HUD & In-Flight Markers

The Recording HUD is the real-time operational surface during the interview.

### Top Status Bar
- **Session Header:** Displays the interview title, event name, and venue for immediate verification.
- **Status Pill:** Visual indicator:
  - `READY` (Gray) — Microphone initialized, waiting for operator to start.
  - `LIVE RECORDING` (Pulsing Red) — Actively streaming audio and writing chunks.
  - `PAUSED` (Amber) — Audio stream suspended; elapsed timer frozen.
- **`Cancel / Back` Button:** Returns to Step 1 to edit metadata prior to starting the recording.

### Encoder Pipeline Selector (Pre-Start Only)
- **`Choice A: Web Worker LAME (Direct MP3)` (Default):** Runs real-time 128 kbps mono MP3 encoding in a background Web Worker. Produces standard `.mp3` with zero main-thread UI lag.
- **`Choice B: Rollback (Native MediaRecorder)`:** Rollback switch using native browser `audio/webm;codecs=opus` or `audio/mp4`.

### Digital Instruments & Waveform
- **Digital Timer (`HH:MM:SS`):** Displays elapsed active recording time (excluding paused durations). Anchored to the CPU clock for 100% time accuracy.
- **Persistent Slices Counter:** Live counter showing the number of 2-second slices committed to IndexedDB.
- **Input Meter (0–100%):** Color-coded volume bar (`Green` = healthy, `Amber` = high, `Red` = clipping alert when > 90%).
- **Oscilloscope Waveform Canvas:** Real-time visual feedback confirming microphone hardware is active and picking up sound.

### Transport Controls

| Button | Color | When Visible | Action |
|---|---|---|---|
| **`Start Interview`** | Red | While Idle | Requests browser mic permissions, starts the timer, and begins 2-second slice persistence. |
| **`Pause`** | Amber | While Recording | Suspends audio processing and freezes elapsed time without splitting the audio stream. |
| **`Resume`** | Green | While Paused | Restores recording and continues the timer from the exact millisecond it was paused. |
| **`End Interview`** | Dark Red | While Recording or Paused | Displays confirmation prompt, flushes encoder buffers, commits final chunk to IndexedDB, and advances to Step 3. |

---

### In-Flight Timeline Markers (Bookmarking)

Markers allow the interviewer to bookmark key moments without taking their eyes off the conversation.

#### Category Quick-Buttons (One-Click Tagging)
Tapping any category button immediately creates a marker anchored to the exact millisecond of the recording:

- 💡 **`Key Quote` (Gold):** Critical statement, admission, or memorable soundbite.
- ❓ **`Follow-up` (Sky Blue):** Ambiguity or point requiring further investigation later.
- ⚡ **`Action Item` (Purple):** Deliverable, commitment, or assigned task mentioned by speaker.
- 🔄 **`Topic Shift` (Emerald):** Significant transition to a new interview agenda item.
- 🔖 **`Note / Bookmark` (Slate):** General timestamp bookmark.

#### Adding Custom Notes to Markers
1. Type a brief summary in the note box: *(e.g., "Mentioned server logs from March 14th")*.
2. Tap any of the category buttons **OR** hit the `Enter` key on your keyboard.
3. The marker is saved with your custom note, color-coded tag, and formatted timestamp.

#### Managing the Live Marker Feed
- Each marker appears in real-time in the **Chronological Markers List**.
- **Trash Icon Button:** Removes an accidental marker immediately from state and IndexedDB storage.

---

## 4. Step 3: Review, Playback & Palantir OSDK Sync

Once the interview is ended, the application automatically concatenates the cached 2-second audio slices into a single file and renders the review console.

### Key Features & Controls

1. **Integrated Audio Player (`<audio>`):**
   - Native audio playback with scrub bar, volume control, and playback speed adjustments.
2. **Interactive Marker Scrubbing:**
   - Every marker from the live session is rendered in the review list.
   - **Clicking any marker** jumps the audio player straight to that exact millisecond offset and begins playback.
3. **`Download MP3` / `Download WEBM` Button:**
   - Instantly downloads the assembled recording directly to your computer's `Downloads` folder.
4. **`Export JSON Metadata` Button:**
   - Downloads a complete structured JSON manifest containing:
     - Event & venue details
     - All interviewers and interviewees
     - Formatted timestamps and millisecond offsets for every marker
     - Final duration and audio encoding specs
5. **`Sync to Palantir Foundry` Button:**
   - Uploads the binary MP3 to the Palantir Foundry **Media Set**.
   - Dispatches the OSDK Action to generate the `InterviewSession` Ontology object with links to participants and markers.
   - Enqueues the asynchronous **Palantir AIP Speech-to-Text Pipeline**.
   - Displays confirmation with generated `Media File RID`, `Ontology Object RID`, and `AIP Pipeline Execution ID`.
6. **`New Interview` Button:**
   - Clears memory and returns to Step 1 for the next session.

---

## 5. Browser Crash Recovery Protocol

Long interviews carry the risk of accidental tab closures, power outages, or browser crashes. The application uses a **zero-loss IndexedDB storage architecture**:

1. Every **2 seconds**, an encoded audio slice is written to the browser's persistent storage (`mp3_transcriber_db`).
2. Markers and metadata are synchronized concurrently.
3. **If the tab crashes or reloads:**
   - Upon reopening [http://localhost:3000](http://localhost:3000), an amber **Crash Recovery Banner** appears at the top of the screen:
     ```text
     ⚠️ Unsaved Interview Recovered from Browser Storage
     Started: Dec 2, 2026, 8:15 AM | Chunks: 42 | Format: MP3
     [Recover & Review]  [Discard]
     ```
   - **`Recover & Review` Button:** Concatenates all saved slices up to the crash point, loads the audio player, and restores all markers in Step 3.
   - **`Discard` Button:** Deletes the recovered session and frees local storage.

---

## 6. Complete End-to-End Walkthrough Example

### Scenario: Executive Q4 Infrastructure Review
- **Event Name:** `2026 Q4 Technology Steering Committee`
- **Topic:** `Cloud Migration & Disaster Recovery Validation`
- **Location:** `Building 4, Executive Briefing Room C`
- **Lead Interviewer:** `Sarah Lin (VP of Systems Architecture)`
- **Primary Interviewee:** `David Miller (Director of Cloud Infrastructure, Acme Corp)`
- **Additional Interviewee:** `Elena Vance (Lead Security Engineer, CloudOps)`

---

### Step-by-Step Procedure

#### Step 1: Pre-Interview Metadata Setup
1. Open [http://localhost:3000](http://localhost:3000).
2. Enter the **Event Name**: `2026 Q4 Technology Steering Committee`.
3. Enter the **Topic**: `Cloud Migration & Disaster Recovery Validation`.
4. Leave or edit the location: `Building 4, Executive Briefing Room C`.
5. Under **Lead Interviewer**, set Name: `Sarah Lin` and Title: `VP of Systems Architecture`.
6. Under **Primary Interviewee**, set:
   - Full Name: `David Miller`
   - Title: `Director of Cloud Infrastructure`
   - Organization: `Acme Corp`
7. Click **`+ Add Additional Interviewee`** and enter:
   - Full Name: `Elena Vance`
   - Title: `Lead Security Engineer`
   - Organization: `CloudOps`
8. Click **`Proceed to Recording HUD ->`**.

---

#### Step 2: Live Recording & In-Flight Tagging
1. Review the summary bar at the top of the HUD. Ensure the Encoder is set to **Choice A (Direct MP3)**.
2. Click **`Start Interview`**. Allow microphone permissions in your browser if prompted.
3. The Status pill changes to pulsing red **`LIVE RECORDING`** and the digital stopwatch begins counting: `00:00:01`, `00:00:02`...
4. Speak into the mic. Verify the blue waveform ripples and the volume meter shows healthy green levels (30–60%).
5. **Minute 00:01:14 — Topic Shift:**
   - Tap **`Topic Shift`** (Emerald). A marker is recorded: `[00:01:14] Topic Shift`.
6. **Minute 00:03:45 — Key Quote:**
   - In the note input, type: *"Targeting 99.999% uptime for EU regions"*
   - Tap **`Key Quote`** (Gold) or press `Enter`.
   - The marker is saved: `[00:03:45] Quote: Targeting 99.999% uptime for EU regions`.
7. **Minute 00:06:20 — Action Item:**
   - In the note input, type: *"Elena to provide security audit checklist by Friday"*.
   - Tap **`Action Item`** (Purple).
8. **Handling Interruptions (Pause/Resume):**
   - If someone enters the room or calls a 5-minute recess, click **`Pause`**.
   - The status changes to **`PAUSED`**, and the timer halts at `00:07:30`.
   - When the recess ends, click **`Resume`**. The timer seamlessly continues from `00:07:31`.
9. **Concluding the Interview:**
   - Once all questions are answered, click **`End Interview`**.
   - Click **OK** on the confirmation dialog.

---

#### Step 3: Review, Verification & Sync
1. The app automatically advances to **Step 3: Review & Sync**.
2. **Audio Playback:**
   - Click the play button on the audio player.
   - In the **Timeline Markers** list on the right, click the marker at `00:03:45`.
   - The audio player instantly seeks to `00:03:45` and plays the exact quote back to you.
3. **Download Backups:**
   - Click **`Download MP3`** to save `2026_Q4_Technology_Steering_Committee___Cloud_Migration.mp3`.
   - Click **`Export JSON Metadata`** to save the structured JSON manifest.
4. **Palantir OSDK Sync:**
   - Click **`Sync to Palantir Foundry`**.
   - The system uploads the MP3 to the Foundry Media Set and dispatches the action to create the `InterviewSession` object.
   - The green success card appears with:
     ```text
     ✓ Successfully Synced to Palantir Foundry!
     Media File RID: ri.media-sets.main.file.3k9f8a2b
     Ontology Object RID: ri.phonograph2-objects.main.object.interview_m9x4k1
     AIP Pipeline Job: ri.transforms.main.job.a8f2k9
     ```
5. Click **`New Interview`** to reset the console for the next session.

---

## 7. Button & Control Reference Matrix

| Surface | Button / Control | Icon | Action / Function |
|---|---|---|---|
| **Header** | Step Breadcrumbs | Numbers / Checks | Shows current stage (1: Metadata, 2: Record HUD, 3: Review). |
| **Recovery** | `Recover & Review` | 🔄 RotateCcw | Restores crashed session chunks from IndexedDB without data loss. |
| **Recovery** | `Discard` | 🗑️ Trash2 | Deletes uncommitted crashed session data from IndexedDB. |
| **Step 1** | `+ Add Additional Interviewee` | ➕ Plus | Dynamically creates an extra participant entry block. |
| **Step 1** | `Remove Interviewee` | 🗑️ Trash2 | Removes an extra interviewee block. |
| **Step 1** | `Proceed to Recording HUD` | ➡️ ArrowRight | Validates form and opens the recording transport console. |
| **Step 2** | `Cancel / Back` | — | Returns to Step 1 prior to starting audio capture. |
| **Step 2** | `Choice A / Choice B` | ⚙️ Settings | Pre-start switcher between Web Worker MP3 and Native MediaRecorder. |
| **Step 2** | `Start Interview` | 🎙️ Mic | Initializes audio hardware, starts timer, and commits 2s slices. |
| **Step 2** | `Pause` | ⏸️ Pause | Halts audio capture and freezes timer without splitting file. |
| **Step 2** | `Resume` | ▶️ Play | Resumes audio capture and restarts elapsed timer. |
| **Step 2** | `End Interview` | ⏹️ Square | Finalizes encoder, marks session complete, and navigates to Step 3. |
| **Step 2** | `Key Quote` | 💡 Sparkles | Tags an in-flight marker under the Gold Quote category. |
| **Step 2** | `Follow-up` | ❓ HelpCircle | Tags an in-flight marker under the Blue Follow-up category. |
| **Step 2** | `Action Item` | ⚡ CheckSquare | Tags an in-flight marker under the Purple Action Item category. |
| **Step 2** | `Topic Shift` | 🔄 RefreshCw | Tags an in-flight marker under the Green Topic Transition category. |
| **Step 2** | `Note / Bookmark` | 🔖 Bookmark | Tags a general timestamped bookmark. |
| **Step 2** | `Tag Marker` (or Enter) | — | Saves active category with any custom text entered in the note box. |
| **Step 2** | `Delete Marker` | 🗑️ Trash2 | Removes an unwanted marker from the active feed. |
| **Step 3** | Audio Player Controls | ▶️ / ⏸️ / Scrub | Native browser controls for audio review and seeking. |
| **Step 3** | Marker Row Click | — | Jumps audio playback immediately to the marker's timestamp. |
| **Step 3** | `Download MP3 / WEBM` | ⬇️ Download | Downloads the final audio file directly to local disk. |
| **Step 3** | `Export JSON Metadata` | 📄 FileText | Downloads structured JSON metadata and marker manifest. |
| **Step 3** | `Sync to Palantir Foundry`| ☁️ CloudUpload | Uploads audio to Media Set & dispatches OSDK Ontology creation. |
| **Step 3** | `New Interview` | 🔄 RotateCcw | Resets wizard state to Step 1 for a new recording. |
