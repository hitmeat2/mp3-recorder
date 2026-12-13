# Palantir Foundry Standalone Deployment Guide (Single-File HTML)

> **Document:** Standalone Single-File Deployment Manual  
> **Target File:** `mp3-transcriber-standalone.html` (~738 KB)  
> **Target Platform:** Palantir Foundry (Slate, Workshop, Compass) & Offline Workstations  
> **Target Audience:** Developers without Developer Console permissions, without Git remote access, or operating in air-gapped/proxy-restricted Foundry stacks  
> **Date:** December 2026  

---

## 1. How to Build This File

```bash
npm install
npm run build:standalone
```

This runs `tsc && vite build`, then `node scripts/build-standalone.mjs --variant=desktop`, which writes `mp3-transcriber-standalone.html` to the project root. The build is **reproducible** — two consecutive runs produce a byte-identical file.

The artifact is **committed to the repository**, so rebuild it in the same change as any `src/` edit or the tracked copy goes stale.

> **One external request remains.** `index.html` loads the Inter typeface from `fonts.googleapis.com`. Every script, style, worker and worklet is inlined, but that font stylesheet is fetched over the network. On an air-gapped workstation or a proxy-restricted Foundry stack the request simply fails and the UI falls back to the next font in the stack (`-apple-system`, `Segoe UI`, `Roboto`) — the application still works, but it is **not** yet a literally zero-request file.

---

## 2. Overview & Architectural Innovation

The **Standalone Edition** (`mp3-transcriber-standalone.html`) solves the deployment challenge in restricted Palantir environments where you do **not** have:
- Access to **Palantir Developer Console** (to register custom web applications).
- Network access to run **`git push`** from your workstation to Foundry Code Repositories.
- Access to repository-level **Build / Environment Variables** in Foundry.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    mp3-transcriber-standalone.html (~738 KB)                │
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
│  ZERO external SCRIPT requests • ZERO server deps • fonts: see note in §1 │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 100% Feature Parity Maintained
Despite living inside a single file, **no features were stripped**:
1. **AudioWorklet Processing:** Samples mono PCM audio at 44.1 kHz on a dedicated audio thread.
2. **Background MP3 Encoding:** Encodes 128 kbps MP3 slices via in-memory Web Workers off the UI thread.
3. **Continuous 2s IndexedDB Persistence:** Persists audio slices every 2 seconds for zero-data-loss crash resilience.
4. **Oscilloscope Canvas Visualizer:** Real-time 60fps waveform rendering sampled from `AnalyserNode`.
5. **Timeline Marker Bookmarking:** High-precision wall-clock millisecond tags across 5 color-coded categories.
6. **Seekable Review Player:** Built-in audio playback with one-click marker seeking.
7. **Standardized Downloads:** Formatted `<Title>_<SessionID>_<Timestamp>.mp3` and matching JSON metadata.
8. **Palantir Foundry Ingestion:** Direct multipart upload to Foundry Media Sets and Ontology Action creation.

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
- [ ] **6. In-Flight Bookmarks:** Click **Key Quote**, **Follow-up**, and **Action Item**. Confirm markers appear in the chronological feed with accurate timestamps.
- [ ] **7. Seekable Playback:** Click **End Interview & Review**. Verify the audio player plays the assembled recording, and clicking any marker seeks directly to that moment.
- [ ] **8. Formatted Downloads:** Click **Download MP3** and **Download JSON**. Verify the file naming format:  
  `<Title>_<SessionID>_<YYYYMMDD_HHMMSS>.mp3`
- [ ] **9. Foundry Media Set Upload:** Click **Sync to Palantir Foundry**. Confirm that the MP3 uploads to the specified `mediaSetRid` using the active browser ambient session, returning a valid `mediaFileRid`.

---

## 8. Troubleshooting Standalone Deployments

| Symptom | Root Cause | Solution |
|---|---|---|
| **`NotAllowedError: Permission denied` on record** | Missing `allow="microphone"` permission on the Slate or Workshop iframe. | Ensure the iframe tag has `allow="microphone; display-capture"` and the Workshop widget's "Allow Microphone Access" toggle is turned ON. |
| **`403 Forbidden` on Palantir Sync** | Active Foundry user lacks `Editor` / `Write` permission on the targeted `mediaSetRid`. | Open the Media Set in Compass $\rightarrow$ **Access Settings** $\rightarrow$ grant the user role or group `Editor` permissions. |
| **Microphone blocked on local file execution** | Browser security restriction on `file:///` URLs. | In Chrome/Edge, either access via `http://localhost:3000` or host the standalone HTML file on an internal HTTP/HTTPS web server or Slate. |
| **Form fields blank on load** | Query parameter names mismatched. | Ensure parameter keys match exactly: `?eventName=...`, `?topic=...`, `?location=...`, `?interviewerName=...`. |
