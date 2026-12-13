# How To Guide — MP3 Transcriber & Interview Recorder

> **Document:** Complete End-to-End User Manual  
> **Project:** C2IA MP3 Recorder / MP3 Transcriber (Standalone & Palantir OSDK Ready)  
> **Audience:** Observers, Interviewers, Investigators, Analysts, Engineers  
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

The **MP3 Transcriber** (**C2IA MP3 Recorder**) is a professional interview recording console available as both a **Desktop** (`mp3-transcriber-standalone.html`) and **Mobile** (`mp3-transcriber-standalone-mobile.html`) standalone HTML edition, designed for high-fidelity audio capture, instant timeline bookmarking, and standalone AI or Palantir Foundry / OSDK workflows.

> **Mobile Standalone Note:** The mobile edition automatically stacks forms/grids into single columns, uses `16px` inputs (preventing iOS auto-zoom), adds a collapsible waveform toggle and Screen Wake Lock while recording, places marker buttons in a 2-column touch grid, and replaces hover-only CSV tooltips with tap-to-inspect **`Info` (`i`)** buttons. Serve mobile standalone over **HTTPS** so mobile browsers allow microphone access.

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
| **Location / Venue** | Optional Text | Physical room, address, or virtual conference link. Default: `Pope Hall Room 110 / Virtual`. |
| **Date & Time** | Datetime Picker | Scheduled start time (automatically initialized to the current moment). |
| **Context / Description** | Optional Textarea | Background summary, legal disclaimers, or reference case numbers. |
| **Lead Observer** | Text Inputs | Full name (`Observer` default) and title/role (`Senior Observer` default) of the primary observer. |
| **Primary Respondent** | Required Text Inputs | Full name, title, and organization/department of the key respondent. |

### Adding & Removing Additional Respondents
- **`+ Add Additional Respondent` Button:** Appends a new respondent card to support panel discussions, witness interviews, or multi-person debriefs.
- **Trash Icon Button (`Remove respondent`):** Drops an added respondent row if added by mistake.

### Setup & Output Options (Cogwheel Icon) & Help Modal
Clicking the small **Help (`?`)** icon (`HelpCircle`) next to the cogwheel opens a pop-up modal displaying the **Standalone — New User Guide** for quick in-app reference.

Clicking the small cogwheel (`Settings` icon) in the top-right of **Session & Event Details** opens an expandable Setup panel:
- **Custom Output File Name (Optional):** Overrides the default `<Title>` portion of exported files; the recording timestamp always leads (`<YYYYMMDD_HHMMSS>_<CustomName>.mp3` and `<YYYYMMDD_HHMMSS>_<CustomName>_metadata.json`). When left blank, defaults to `<YYYYMMDD_HHMMSS>_<Title>.mp3`.
- **Subtopics (Paste `*`-Delineated List or Import CSV):** Paste a list of subtopics separated by asterisks (`*`), e.g. `* Architecture * Security * Budget`, **or** click **`Import CSV`** to load a Learning Demands CSV (`Short Description` becomes the subtopics, `Event / Exercise` fills **Event Name**, `Assessed Unit` fills **Organization / Department**, and `Event-Specific Demand`, `Observation Criteria`, and `Warfighting Function` are stored in `subtopicDetails` and shown on hover). Quoted commas inside CSV fields are preserved, and any other columns are dropped.

#### Learning Demands CSV Import Format & Example
The CSV importer expects a header row with exact column names (case-insensitive, whitespace-trimmed). Only the 6 columns below are extracted—all other columns in your export are automatically dropped:

| CSV Column Header | Required? | Purpose & Where It Appears |
|---|---|---|
| `Short Description` | **Yes** | Becomes the subtopic chip (`2.13`) and `Key Topic` marker text (`5.6`). Rows without a `Short Description` are skipped. |
| `Event / Exercise` | Optional | Auto-populates **Event Name** (`eventName`) and appears in the hover card (`event`). |
| `Event-Specific Demand` | Optional | The guiding question for that subtopic; displayed in the hover card (`demand`) and exported in `session.subtopicDetails`. |
| `Observation Criteria` | Optional | Observable evidence/criteria needed to answer the demand; displayed in the hover card (`criteria`) and exported in `session.subtopicDetails`. |
| `Assessed Unit` | Optional | Auto-populates **Organization / Department** (`primaryOrg`) and appears in the hover card (`unit`). |
| `Warfighting Function` | Optional | Associated warfighting function (`warfightingFunction`); displayed in the hover card (`WFF`) and exported in `session.subtopicDetails`. |

> **Commas inside fields:** Wrap any field containing commas in standard CSV double quotes (`"..."`) so embedded commas are preserved as part of the field text rather than treated as column delimiters.

**Example CSV (`Learning_Demands_Export.csv`):**
```csv
Short Description,Event / Exercise,Event-Specific Demand,Observation Criteria,Assessed Unit,Warfighting Function
"Satellite Relay Setup, Primary Link",Exercise Iron Compass,"Did the team establish primary SATCOM link within 15 minutes, including backup power?","Link verified green on network status log, generator load confirmed",3rd Signal Detachment,Command and Control
Fuel Resupply Point Selection,Exercise Iron Compass,Was the forward refueling point positioned outside threat artillery range?,Grid coordinates plotted on tactical overlay with route clearance,704th Support Battalion,Sustainment
Casualty Evacuation Comms Check,Exercise Iron Compass,"Did medical teams validate MEDEVAC 9-line transmission, relay, and acknowledgment?",9-line test message logged with response time under 3 minutes,Charlie Medical Company,Protection
```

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

#### Collapsible Subtopics (`Key Topic` Quick-Tags)
When `*`-delineated subtopics are configured in Step 1's Setup panel, a collapsible **Subtopics (Tag as Key Topic)** section (expanded by default) renders directly above the note input:
- Clicking any subtopic button creates a **`Key Topic`** (`key_topic`) marker with that subtopic as its note.
- Subtopic buttons remain active throughout the recording so the same subtopic can be tagged multiple times whenever revisited.
- When imported from a Learning Demands CSV, hovering over any subtopic pill or `Key Topic` marker displays its supporting details (`Event / Exercise`, `Event-Specific Demand`, `Observation Criteria`, `Assessed Unit`, and `Warfighting Function`).

#### Adding & Editing Custom Notes on Markers
1. Type a brief summary in the note box: *(e.g., "Mentioned server logs from March 14th")*.
2. Tap any of the category buttons **OR** hit the `Enter` key on your keyboard.
3. The marker is saved with your custom note, color-coded tag, and formatted timestamp.

#### Managing the Live Marker Feed
- Markers are sorted chronologically by `timestampMs` in the **Chronological Markers List**.
- **Category Badge Click (`Change marker category`):** Clicking any marker's category badge opens an inline row of the category buttons (`Key Quote`, `Follow-up`, `Action Item`, `Topic Shift`, `Note / Bookmark`, `Key Topic`) so you can re-classify an accidentally selected marker type without deleting it; changes persist to IndexedDB.
- **Pencil Icon Button (`Edit note`):** Opens an inline editor to update any marker's note during recording (`Enter` or Check to save, `Escape` or X to cancel); updates persist immediately to IndexedDB.
- **Trash Icon Button (`Remove marker`):** Removes an accidental marker immediately from state and IndexedDB storage.

---

## 4. Step 3: Review, Playback & Palantir OSDK Sync

Once the interview is ended, the application automatically concatenates the cached 2-second audio slices into a single file and renders the review console.

### Key Features & Controls

1. **Integrated Audio Player (`<audio>`):**
   - Native audio playback with scrub bar, volume control, and playback speed adjustments.
2. **Interactive Marker Scrubbing & Editing:**
   - Every marker from the live session is rendered chronologically in the review list.
   - **Clicking any marker** jumps the audio player straight to that exact millisecond offset and begins playback.
   - **Pencil Icon Button (`Edit note`):** Allows updating any marker's note post-recording (`Enter` or Check to save), persisting the change to IndexedDB and exported JSON metadata.
3. **`Download MP3` / `Download WEBM` Button:**
   - Instantly downloads the assembled recording formatted as `<YYYYMMDD_HHMMSS>_<Title>.mp3` (or `<YYYYMMDD_HHMMSS>_<CustomName>.mp3`).
4. **`Export JSON Metadata` Button:**
   - Downloads a structured JSON manifest (`<BaseName>_metadata.json`) ordered with `recordedAt`, `audioFileName`, `durationMs`, `format`, `session` (including `participants` and `subtopics`), and chronologically sorted `markers`.
5. **`Copy AI Prompt` & `Download AI Prompt` Buttons:**
   - Copies to clipboard or downloads (`<BaseName>_prompt.txt`) a ready-to-use transcriber LLM prompt tailored to the session's paired MP3 and JSON files—enforcing marker priority (`Key Topic` > `Action Item` > `Key Quote` > other markers) and requiring a post-transcription summary covering Meaning, Intent, Categories, Subjects, and Topics.
6. **`Sync (Disabled)` / Recorder & Media Set Sync:**
   - In standalone mode (`mp3-transcriber-standalone.html`), direct upload is disabled (`Sync (Disabled)`), and the card directs users to download the `.mp3`, `_metadata.json`, and AI prompt for transcription in **GENAI** or another AI platform.
   - When connected Foundry sync is enabled in a live OSDK build, it uploads the binary MP3 to the configured **Media Set** and dispatches `CreateInterviewSession` for **Palantir AIP Speech-to-Text**.
7. **`New Interview` Button:**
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
3. **Download Backups & AI Prompt:**
   - Click **`Download MP3`** to save `<YYYYMMDD_HHMMSS>_2026_Q4_Technology_Steering_Committee_Cloud_Migration.mp3`.
   - Click **`Export JSON Metadata`** to save the structured `<BaseName>_metadata.json` manifest.
   - Click **`Copy AI Prompt`** (or **`Download AI Prompt`**) to get the paired LLM transcription & summary prompt for GENAI or another AI platform.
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
| **Step 1** | `Help Button` | ❓ HelpCircle | Opens the Standalone — New User Guide pop-up modal. |
| **Step 1** | `Setup Cogwheel` | ⚙️ Settings | Toggles Setup panel for custom timestamp-leading filename & `*`-delineated subtopics. |
| **Step 1** | `+ Add Additional Respondent` | ➕ Plus | Dynamically creates an extra participant entry block. |
| **Step 1** | `Remove respondent` | 🗑️ Trash2 | Removes an extra respondent block. |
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
| **Step 2** | `Subtopics` (Collapsible) | 🏷️ Tag | One-click `Key Topic` tagging for configured subtopics (repeatable across timestamps). |
| **Step 2** | `Tag Marker` (or Enter) | — | Saves active category with any custom text entered in the note box. |
| **Step 2 & 3** | `Edit Note` | ✏️ Pencil | Inline-edits any marker note during recording or review (`Enter`/Check saves). |
| **Step 2 & 3** | `Change Category Badge` | Badge Pill | Clicking a marker's category badge lets you switch it to another category (`5.1` + `Key Topic`). |
| **Step 2** | `Delete Marker` | 🗑️ Trash2 | Removes an unwanted marker from the active feed. |
| **Step 3** | Audio Player Controls | ▶️ / ⏸️ / Scrub | Native browser controls for audio review and seeking. |
| **Step 3** | Marker Row Click | — | Jumps audio playback immediately to the marker's timestamp. |
| **Step 3** | `Download MP3 / WEBM` | ⬇️ Download | Downloads `<YYYYMMDD_HHMMSS>_<Title|CustomName>.<ext>` directly to local disk. |
| **Step 3** | `Export JSON Metadata` | 📄 FileText | Downloads ordered JSON metadata (`_metadata.json`) and chronological markers. |
| **Step 3** | `Copy AI Prompt` / `Download AI Prompt` | 📋 Copy / ⬇️ Download | Copies or downloads (`_prompt.txt`) the priority-aware transcriber LLM prompt. |
| **Step 3** | `Sync (Disabled)` | ☁️ CloudUpload | Disabled in standalone mode (directs users to MP3/JSON downloads); uploads to Foundry Media Set & OSDK when enabled. |
| **Step 3** | `New Interview` | 🔄 RotateCcw | Resets wizard state to Step 1 for a new recording. |
