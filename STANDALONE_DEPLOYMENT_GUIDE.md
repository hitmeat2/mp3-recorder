# Palantir Foundry Standalone Deployment Guide (Single-File HTML)

> **Document:** Standalone Single-File Deployment Manual  
> **Worktree:** `Standalone-Enhancement` (`STANDALONE_DEPLOYMENT_GUIDE.md`)  
> **Target Files:** `mp3-transcriber-standalone.html` (Desktop, ~777 KB) & `mp3-transcriber-standalone-mobile.html` (Mobile, ~777 KB)  
> **Target Platform:** Palantir Foundry (Slate, Workshop, Compass), Mobile/Desktop Browsers & Offline Workstations  
> **Target Audience:** Developers without Developer Console permissions, without Git remote access, or operating in air-gapped/proxy-restricted Foundry stacks  
> **Date:** December 2026  

---

## 1. How to Build This File

```bash
npm install
npm run build:standalone            # builds BOTH variants
npm run build:standalone:desktop    # desktop only
npm run build:standalone:mobile     # mobile only
```

Each runs `tsc && vite build`, then `node scripts/build-standalone.mjs`, writing to the project root:

| File | Size | Variant |
|---|---|---|
| `mp3-transcriber-standalone.html` | 776.9 KB | desktop (`window.__APP_VARIANT__ = 'desktop'`) |
| `mp3-transcriber-standalone-mobile.html` | 777.0 KB | mobile (`'mobile'`, also reachable with `?variant=mobile`) |

Both artifacts are **committed to the repository**, so rebuild them in the same change as any `src/` edit or the tracked copies go stale.

> **Zero network requests.** `index.html` previously loaded the Inter typeface from `fonts.googleapis.com`, which made these "standalone" files depend on the network and fail silently in air-gapped or proxy-restricted Foundry stacks. That webfont has been removed; the CSS stack falls through to the host UI font. Verified from `file://` for both variants: `performance.getEntriesByType('resource')` reports **0** external requests.

---

## 2. Overview & Architectural Innovation

The **Standalone Edition** (`mp3-transcriber-standalone.html`) solves the deployment challenge in restricted Palantir environments where you do **not** have:
- Access to **Palantir Developer Console** (to register custom web applications).
- Network access to run **`git push`** from your workstation to Foundry Code Repositories.
- Access to repository-level **Build / Environment Variables** in Foundry.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    mp3-transcriber-standalone.html (776.9 KB)                │
│                                                                             │
│  ┌────────────────────────┐  ┌───────────────────────────────────────────┐  │
│  │ Inlined Dark CSS       │  │ Inlined React 18 & TypeScript Bundle      │  │
│  │ (Tailwind layout & UI) │  │ (Wizard, HUD, Review, Storage, OSDK)      │  │
│  └────────────────────────┘  └───────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ Inlined LAME MP3 Engine + Worker (window.__MP3_WORKER_CODE__)         │  │
│  │ ↳ Spawned dynamically in-memory via URL.createObjectURL(blob)         │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ Inlined AudioWorklet Processor (window.__PCM_WORKLET_CODE__)          │  │
│  │ ↳ Registered dynamically on dedicated audio rendering thread         │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
│  ZERO external requests of ANY kind • ZERO server deps • 100% client run │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 100% Feature Parity Maintained
Despite living inside a single file, **no features were stripped**:
1. **AudioWorklet Processing:** Samples mono PCM audio at 44.1 kHz on a dedicated audio thread.
2. **Background MP3 Encoding:** Encodes 128 kbps MP3 slices via in-memory Web Workers off the UI thread.
3. **Continuous 2s IndexedDB Persistence:** Persists audio slices every 2 seconds for zero-data-loss crash resilience.
4. **Oscilloscope Canvas Visualizer:** Real-time 60fps waveform rendering sampled from `AnalyserNode`.
5. **Timeline Marker Bookmarking & Subtopics:** High-precision wall-clock millisecond tags across 5 category buttons plus collapsible `Key Topic` subtopic pills (parsed from `*`-delineated Setup input or Learning Demands CSV import with hover supporting-info cards, repeatable across timestamps), clickable category badge re-classification, and inline marker note editing during recording and review.
6. **Seekable Review Player:** Built-in audio playback with one-click marker seeking and post-recording marker note/category editing persisted to IndexedDB.
7. **Standardized Downloads & AI Prompt Export:** Timestamp-leading `<YYYYMMDD_HHMMSS>_<Title|CustomName>.mp3`, ordered `_metadata.json` (including `session.subtopicDetails`), and `Copy AI Prompt` / `Download AI Prompt` (`_prompt.txt`) for transcription in GENAI or other AI platforms.
8. **Palantir Foundry Ingestion (Disabled in Standalone Default):** `osdkService.ts` retains Foundry Media Set upload and Ontology Action dispatchers, while `ReviewPanel.tsx` displays `Sync (Disabled)` in standalone mode so operators export MP3 + JSON + Prompt cleanly without backend dependencies.

### Building Desktop & Mobile Standalone HTML from Source
After modifying code in `src/` or `public/`:
```bash
npm run build:standalone          # Builds BOTH desktop + mobile standalone HTML (~777 KB each)
npm run build:standalone:desktop  # Builds mp3-transcriber-standalone.html only
npm run build:standalone:mobile   # Builds mp3-transcriber-standalone-mobile.html only
```
This runs `tsc && vite build` and executes `scripts/build-standalone.mjs` to inline the compiled CSS, JS module, `public/lame.all.js` + `public/mp3Worker.js`, and `public/pcmWorkletProcessor.js` into:
- **`mp3-transcriber-standalone.html`** (`window.__APP_VARIANT__ = "desktop"`): Classic desktop layout.
- **`mp3-transcriber-standalone-mobile.html`** (`window.__APP_VARIANT__ = "mobile"`): Mobile/tablet touch edition with single-column forms/review grids, `16px` input sizing (prevents iOS Safari auto-zoom), collapsible waveform, 2-column marker category grid, tap-to-inspect `Info` buttons for CSV details, Screen Wake Lock (`navigator.wakeLock`) while recording, `AudioContext.resume()`, and dynamic hardware `ctx.sampleRate` forwarding to `mp3Worker.js`.

> **Mobile Secure Context Requirement:** Like desktop, iOS Safari and Android Chrome block microphone access (`getUserMedia`) on `file://` URLs. Serve `mp3-transcriber-standalone-mobile.html` over **HTTPS** (e.g., Palantir Compass/Slate, Workshop, or an internal HTTPS web server).

---

## 3. Deployment Method 1: The Slate Wrapper Pattern (Recommended for Workshop)

In Palantir Foundry, **any user with standard edit access can publish a Slate application**, and **Foundry Workshop can embed Slate applications directly**. This creates a fully functional deployment pipeline that completely bypasses the Developer Console.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       Palantir Foundry Workshop Module                      │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ Workshop Iframe Widget: [allow="microphone; display-capture"]         │  │
│  │ Points to: Slate Application URL                                      │  │
│  │                                                                       │  │
│  │  ┌─────────────────────────────────────────────────────────────────┐  │  │
│  │  │ Palantir Slate Application (Published by you in Slate)          │  │  │
│  │  │                                                                 │  │  │
│  │  │  ┌───────────────────────────────────────────────────────────┐  │  │  │
│  │  │  │ HTML Widget (Embedding mp3-transcriber-standalone.html)   │  │  │  │
│  │  │  │ ↳ Runs full React recorder + audio engine in-memory       │  │  │  │
│  │  │  └───────────────────────────────────────────────────────────┘  │  │  │
│  │  └─────────────────────────────────┬───────────────────────────────┘  │  │
│  └────────────────────────────────────┼──────────────────────────────────┘  │
└───────────────────────────────────────┼─────────────────────────────────────┘
                                        │ Authenticated HTTPS / Media Set API
                                        ▼
                   Palantir Foundry Media Sets & Ontology
```

### Step-by-Step Instructions:

#### Step 1: Upload the Standalone File to Compass
1. Open Palantir Foundry in your web browser.
2. Navigate in **Compass** to your project folder (where your project datasets and workbooks live).
3. Drag and drop **`mp3-transcriber-standalone.html`** into the Compass folder (or click **+ New** $\rightarrow$ **Upload file**).
4. Click on the uploaded file in Compass:
   - Copy the file's **Resource Identifier (RID)** (e.g. `ri.compass.main.resource.3k9f8a2b-1142...`).
   - The direct content URL in Foundry is:
     ```text
     /api/v2/compass/resources/<FILE_RID>/content
     ```

#### Step 2: Create a Slate Application
1. In Foundry, click **+ New** $\rightarrow$ select **Slate Application**.
2. Name the application: `MP3 Transcriber Wrapper`.
3. In the widget catalog on the left, add an **HTML Widget**.
4. Resize the HTML widget to fill the canvas.
5. In the HTML widget's code editor, enter the following iframe snippet:

```html
<iframe 
  id="mp3-recorder"
  src="/api/v2/compass/resources/<YOUR_FILE_RID>/content?mediaSetRid={{v_mediaSetRid}}&mock=false"
  allow="microphone; display-capture"
  style="width: 100%; height: 850px; border: none; border-radius: 8px; background: #0f172a;">
</iframe>
```

> **CRITICAL:** Ensure `allow="microphone; display-capture"` is included. This grants the iframe permission to access the user's hardware microphone.

6. Click **Publish** in the top-right toolbar of Slate.
7. Copy the published **Slate Application URL**:
   ```text
   https://<your-foundry-stack>.palantirfoundry.com/workspace/slate/app/<slate-app-slug>
   ```

#### Step 3: Embed the Slate URL into Workshop
1. Open your target **Workshop** module in the Workshop Editor.
2. In the layout panel, add an **Iframe Widget** (in a dedicated Tab, Drawer, or Modal).
3. Set the widget's **Source URL** to your published Slate application URL:
   ```text
   https://<your-foundry-stack>.palantirfoundry.com/workspace/slate/app/<slate-app-slug>?eventName={{currentEvent.name}}&topic={{currentEvent.topic}}
   ```
4. In the Workshop Iframe properties, toggle **Allow Microphone Access** to **ON**.
5. Save and publish your Workshop module.

---

## 4. Deployment Method 2: Direct Inlined Execution in Slate (`srcdoc`)

If you want to run the application purely inside Slate without uploading any files to Compass:

1. Open `mp3-transcriber-standalone.html` on your workstation using Notepad, VS Code, or any text editor.
2. Copy the entire HTML text (`Ctrl + A`, `Ctrl + C`).
3. In your **Slate** application editor, add an **HTML Widget**.
4. In the widget's code pane, wrap the copied content inside an iframe using `srcdoc`:

```html
<iframe 
  id="standalone-recorder"
  allow="microphone; display-capture"
  style="width: 100%; height: 850px; border: none; border-radius: 8px; background: #0f172a;"
  srcdoc="<!-- PASTE FULL CONTENTS OF mp3-transcriber-standalone.html HERE -->">
</iframe>
```

5. Save and preview in Slate.

---

## 5. Deployment Method 3: Standalone Offline / Intranet Use

Because `mp3-transcriber-standalone.html` has zero external network requirements:
- **Local Double-Click:** You can double-click `mp3-transcriber-standalone.html` directly from Windows File Explorer to open it in Chrome, Edge, or Firefox.
- **Internal Web Server / Shared Drive:** You can place the file on any internal corporate web server (`http://intranet/...`), AWS S3 bucket, or shared folder.
- **Air-Gapped Field Laptops:** Operators conducting confidential interviews in the field with no internet connectivity can run the standalone file locally on their laptop, record interviews with full crash-resilience, and download the formatted `.mp3` and `_metadata.json` files onto secure removable media.

---

## 6. Dynamic Configuration via URL Parameters

The standalone application includes a dynamic configuration parser. You do not need to edit any code or configure environment variables—simply append parameters to the URL:

| Query Parameter | Description | Example Value |
|---|---|---|
| `?mediaSetRid=` | Palantir Foundry Media Set RID for audio uploads | `ri.media-sets.main.media-set.3k9f8a2b...` |
| `?mock=` or `?mockMode=` | Set to `false` for live Foundry upload, or `true` for offline simulation | `false` |
| `?foundryUrl=` | Foundry Stack URL *(optional; automatically defaults to `window.location.origin` if omitted)* | `https://your-stack.palantirfoundry.com` |
| `?eventName=` | Pre-populates the Event / Project Name input | `Board_Audit_Q4` |
| `?topic=` | Pre-populates the Topic / Subject input | `Financial Compliance Review` |
| `?location=` | Pre-populates the Room / Venue input | `Conference Room 3B / Virtual` |
| `?interviewerName=` | Pre-populates the Lead Interviewer Name | `Jane Doe` |
| `?primaryName=` | Pre-populates the Primary Interviewee Name | `John Smith` |
| `?primaryOrg=` | Pre-populates Interviewee Department / Org | `Operations` |

### Full Example Dynamic URL:
```text
https://<foundry-stack>/workspace/slate/app/mp3-recorder/?mediaSetRid=ri.media-sets.main.media-set.3k9f8a2b-1142-4f8a-9e12-88219ab3f019&mock=false&eventName={{currentCase.title}}&topic={{currentCase.topic}}
```

---

## 7. End-to-End Operational Verification Checklist

Perform this verification sequence after embedding the standalone file in Slate or Workshop:

- [ ] **1. Clean Initialization:** Load the page. Confirm the wizard renders with zero console errors (`F12` $\rightarrow$ **Console**).
- [ ] **2. Parameter Pre-Fill:** Verify that URL query parameters (`eventName`, `topic`, `interviewerName`) automatically populate their respective input fields.
- [ ] **3. Microphone Hardware Access:** Click **Proceed to Recording HUD** $\rightarrow$ **Start Recording**. Verify that the browser displays the hardware microphone permission prompt and grants access.
- [ ] **4. Oscilloscope Canvas:** Speak into the microphone. Verify that the visual waveform reacts fluidly in real-time.
- [ ] **5. In-Memory Web Worker:** Confirm that the digital stopwatch increments without freeze and the **Slices Saved** counter increments every 2 seconds.
- [ ] **6. In-Flight Bookmarks, Subtopics & Hover Cards:** Click **Key Quote**, **Follow-up**, **Action Item**, or any configured **Key Topic** subtopic pill. Confirm markers appear in the chronological feed, subtopics remain repeatable across timestamps, hovering CSV-backed subtopic pills/`Key Topic` markers shows the supporting details card, clicking a marker badge changes its category, and inline note editing saves cleanly.
- [ ] **7. Seekable Playback:** Click **End Interview & Review**. Verify the audio player plays the assembled recording, clicking any marker seeks directly to that moment, and post-recording marker note/category edits persist.
- [ ] **8. Formatted Downloads & AI Prompt:** Click **Download MP3**, **Export JSON Metadata**, and **Copy AI Prompt** / **Download AI Prompt**. Verify the file naming format:  
  `<YYYYMMDD_HHMMSS>_<Title>.mp3`, `<YYYYMMDD_HHMMSS>_<Title>_metadata.json`, and `<YYYYMMDD_HHMMSS>_<Title>_prompt.txt` (or `<YYYYMMDD_HHMMSS>_<CustomName>...`), and confirm `session.subtopicDetails` is present in JSON when a CSV was imported.

---

## 8. Learning Demands CSV Import Schema & Example

Inside Step 1's cogwheel Setup panel (**Import CSV**), the standalone app imports RFC 4180 CSV files containing these column headers (extra columns are dropped, and commas inside `"..."` quotes are preserved):

| CSV Column | Target / Behavior |
|---|---|
| `Short Description` | Required — populates subtopic chips (`2.13`) and `Key Topic` marker text (`5.6`). |
| `Event / Exercise` | Auto-fills **Event Name** (`eventName`) and displays in hover cards (`event`). |
| `Event-Specific Demand` | Displays in hover cards (`demand`) and exports under `session.subtopicDetails`. |
| `Observation Criteria` | Displays in hover cards (`criteria`) and exports under `session.subtopicDetails`. |
| `Assessed Unit` | Auto-fills **Organization / Department** (`primaryOrg`) and displays in hover cards (`unit`). |
| `Warfighting Function` | Displays in hover cards (`WFF`) and exports under `session.subtopicDetails`. |

```csv
Short Description,Event / Exercise,Event-Specific Demand,Observation Criteria,Assessed Unit,Warfighting Function
"Satellite Relay Setup, Primary Link",Exercise Iron Compass,"Did the team establish primary SATCOM link within 15 minutes, including backup power?","Link verified green on network status log, generator load confirmed",3rd Signal Detachment,Command and Control
Fuel Resupply Point Selection,Exercise Iron Compass,Was the forward refueling point positioned outside threat artillery range?,Grid coordinates plotted on tactical overlay with route clearance,704th Support Battalion,Sustainment
Casualty Evacuation Comms Check,Exercise Iron Compass,"Did medical teams validate MEDEVAC 9-line transmission, relay, and acknowledgment?",9-line test message logged with response time under 3 minutes,Charlie Medical Company,Protection
```
- [ ] **9. Sync Button State (Standalone Default):** Confirm the **Recorder & Media Set Sync** card displays `Sync (Disabled)` with guidance to use MP3 and JSON downloads for GENAI or other AI platforms (unless sync is explicitly re-enabled in a connected Foundry build).

---

## 9. Troubleshooting Standalone Deployments

| Symptom | Root Cause | Solution |
|---|---|---|
| **`NotAllowedError: Permission denied` on record** | Missing `allow="microphone"` permission on the Slate or Workshop iframe. | Ensure the iframe tag has `allow="microphone; display-capture"` and the Workshop widget's "Allow Microphone Access" toggle is turned ON. |
| **`403 Forbidden` on Palantir Sync** | Active Foundry user lacks `Editor` / `Write` permission on the targeted `mediaSetRid`. | Open the Media Set in Compass $\rightarrow$ **Access Settings** $\rightarrow$ grant the user role or group `Editor` permissions. |
| **Microphone blocked on local file execution** | Browser security restriction on `file:///` URLs. | In Chrome/Edge, either access via `http://localhost:3000` or host the standalone HTML file on an internal HTTP/HTTPS web server or Slate. |
| **Form fields blank on load** | Query parameter names mismatched. | Ensure parameter keys match exactly: `?eventName=...`, `?topic=...`, `?location=...`, `?interviewerName=...`. |
