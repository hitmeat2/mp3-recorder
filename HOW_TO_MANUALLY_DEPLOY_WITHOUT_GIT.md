# How To Guide: Manual Palantir Foundry Deployment (Without Git)

> **Document:** Manual Transfer & Workshop Deployment Guide  
> **Target Audience:** Palantir Foundry Engineers & Workspace Administrators  
> **Scenario:** Deploying into environments where local-to-remote `git push` is blocked (air-gapped networks, corporate firewalls, proxy restrictions, or isolated developer laptops)  
> **Date:** December 2026  

---

## 1. Overview of the Two Deployment Paths

When network policies or workstation permissions prevent running `git push` to Palantir Foundry, choose one of two manual workflows:

```
                      Choose Your Deployment Workflow:
                                     │
         ┌───────────────────────────┴───────────────────────────┐
         ▼                                                       ▼
  [ PATH 1 (Recommended) ]                                [ PATH 2 ]
Direct Production Upload                               Manual Source Transfer
  (Via Developer Console)                           (Via Code Repositories)
         │                                                       │
 • Uses: mp3-transcriber-production.zip                  • Uses: foundry-source-code.zip
 • 6 compiled files (~181 KB)                            • 23 source files (~158 KB)
 • Zero build or npm steps in Foundry                    • Built by Foundry's internal CI runner
 • Live in Workshop in < 5 minutes                       • Preserves source in Foundry for audit
```

- **Path 1 (Recommended):** Directly upload the pre-compiled production archive (`mp3-transcriber-production.zip`) into **Foundry Developer Console**. This requires no build tools or npm packages in Foundry and takes under 5 minutes.
- **Path 2 (Compliance):** Manually upload the raw source files (`foundry-source-code.zip`) into a **Foundry Code Repository** via the browser UI if your enterprise requires source code to be audited or built by Foundry's internal container runners.

---

## 2. Pre-Packaged Archives

Both zip files have been pre-compiled and verified on this machine:

1. **`mp3-transcriber-production.zip`** (`185,030 bytes` / ~181 KB)  
   Contains the 6 self-contained production assets from `dist/` ready for immediate hosting.
2. **`foundry-source-code.zip`** (`162,040 bytes` / ~158 KB)  
   Contains the exact 23 source files needed to compile from scratch in Foundry Code Repositories.

---

## 3. Path 1: Direct Production Upload via Developer Console (Fastest)

Use this method if you do not need to edit or recompile source code inside Foundry.

### Step 1: Open Foundry Developer Console
1. Log in to your Palantir Foundry instance.
2. Open the Foundry workspace search / navigation panel and select **Developer Console**.
3. Locate your existing application, or click **New Application** $\rightarrow$ select **Static Web Application**.
   - **Name:** `MP3 Interview Transcriber`
   - **Slug:** `mp3-transcriber`

### Step 2: Configure Scopes
In the application's **Permissions / Scopes** settings, ensure the following OAuth scopes are enabled:
- `api:read-data`
- `api:write-data`
- `api:ontology-read`
- `api:ontology-write`

### Step 3: Upload the Production ZIP
1. In the application menu, navigate to the **Versions / Deployments** tab.
2. Click **Upload New Version** (or **Upload Artifact**).
3. Select the file:
   ```
   C:\Users\ronni\Documents\Projects\MP3-Transcriber\mp3-transcriber-production.zip
   ```
4. Set the version tag (e.g., `v1.0.0`).
5. Click **Promote to Live / Production**.

### Step 4: Copy the Live Application URL
Once deployed, copy the published URL displayed in Developer Console:
```
https://<your-foundry-stack>.palantirfoundry.com/workspace/custom-apps/mp3-transcriber/
```
*(Proceed directly to **Section 5: Embedding into Palantir Workshop**).*

---

## 4. Path 2: Manual Source Code Transfer into Foundry Code Repositories

Use this method if your organization requires source code to be stored and built directly inside Foundry Code Repositories.

### The Exact 23 Files to Transfer:

```
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── index.html
├── public/
│   ├── lame.all.js
│   ├── mp3Worker.js
│   └── pcmWorkletProcessor.js
└── src/
    ├── App.tsx
    ├── main.tsx
    ├── index.css
    ├── vite-env.d.ts
    ├── types/
    │   └── index.ts
    ├── services/
    │   ├── audioRecorder.ts
    │   ├── osdkService.ts
    │   └── storageService.ts
    └── components/
        ├── ActiveMarkersList.tsx
        ├── MarkerBar.tsx
        ├── MetadataForm.tsx
        ├── RecorderHUD.tsx
        ├── RecoveryBanner.tsx
        ├── ReviewPanel.tsx
        └── WaveformVisualizer.tsx
```

> **DO NOT TRANSFER:**  
> Never upload `node_modules/`, `dist/`, `recordings/`, or `.git/`.

### Step 1: Create an Empty Code Repository in Foundry
1. In Foundry **Compass**, navigate to your project folder.
2. Click **+ New** $\rightarrow$ **Code Repository**.
3. Name it `mp3-transcriber`.
4. Choose **Blank Repository** (do not initialize with templates or sample files).

### Step 2: Extract the Source Archive Locally
Extract `foundry-source-code.zip` to a temporary local folder on your computer so you have the folder structure visible in Windows File Explorer:
- You will see: `index.html`, `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `public/`, and `src/`.

### Step 3: Upload Files via the Foundry Web UI

#### Option 3A: Drag and Drop (Fastest in Chrome/Edge)
1. Open the Foundry Code Repository in your browser.
2. Open Windows File Explorer next to your browser window.
3. Select the 5 root files and the 2 folders (`public/` and `src/`).
4. Drag and drop them directly onto the file tree pane in the left sidebar of the Foundry Code Repository window.
5. Foundry will automatically create the subdirectories and stage all 23 files.

#### Option 3B: Context Menu Upload (If Drag & Drop is Disabled)
1. Right-click the root folder in Foundry's file tree $\rightarrow$ **Upload Files...** $\rightarrow$ select the 5 root configuration files (`package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `index.html`).
2. Right-click the root folder $\rightarrow$ **New Folder...** $\rightarrow$ name it `public`.
   - Right-click `public` $\rightarrow$ **Upload Files...** $\rightarrow$ upload `lame.all.js`, `mp3Worker.js`, and `pcmWorkletProcessor.js`.
3. Right-click the root folder $\rightarrow$ **New Folder...** $\rightarrow$ name it `src`.
   - Create subfolders `components`, `services`, and `types`.
   - Upload the corresponding `.ts` and `.tsx` files into each directory.

### Step 4: Commit the Files
1. Click the **Commit** button in the top toolbar.
2. Enter the commit message: `feat: initial manual import of MP3 Transcriber source code`.
3. Click **Commit Changes**.

### Step 5: Configure Parameters (No Repository Settings Needed)

If your Foundry Code Repository does not expose an environment variable or build parameter settings panel, use any of these 3 built-in alternatives:

#### Alternative 5A: Via Workshop URL Query Parameters (Zero Code / Zero Rebuild — Recommended)
Do not configure any variables in the repository. Instead, configure them dynamically in your Workshop Iframe widget URL:
```text
https://<custom-app-url>/?mediaSetRid={{variable.mediaSetRid}}&mock=false
```
The application checks URL query parameters on launch and configures itself dynamically. This allows pointing different Workshop modules or environments to different Media Sets without touching code.

#### Alternative 5B: Edit `public/foundryConfig.json` (Direct JSON Configuration)
In the repository, open `public/foundryConfig.json` and enter your parameters directly:
```json
{
  "mediaSetRid": "ri.media-sets.main.media-set.3k9f8a2b-1142-4f8a-9e12-88219ab3f019",
  "clientId": "your-client-id",
  "foundryUrl": "",
  "isMockMode": false
}
```
*(Leave `foundryUrl` empty or `""` if running inside Foundry; the app automatically defaults to `window.location.origin`).*

#### Alternative 5C: Add a `.env.production` File to the Repository Root
Create a file named `.env.production` at the root of the repository alongside `package.json`:
```env
VITE_FOUNDRY_MEDIA_SET_RID=ri.media-sets.main.media-set.3k9f8a2b-1142-4f8a-9e12-88219ab3f019
VITE_FOUNDRY_CLIENT_ID=your-client-id
VITE_OSDK_MOCK_MODE=false
```
Vite automatically bakes `.env.production` variables into the JavaScript bundle when Foundry runs `npm run build`.

### Step 6: Build & Publish in Foundry
Click **Build & Publish** in Code Repositories to compile and produce the release artifact.

---

## 5. Embedding into Palantir Foundry Workshop

Once the application is hosted (via either Path 1 or Path 2), embed it into your Workshop module:

### Step 1: Add the Widget in Workshop
1. Open your target **Workshop** module in the Workshop Editor.
2. In the widget catalog, search for and select **Iframe Widget** (or **Custom Application Widget**).
3. Position the widget:
   - In a **Full Page Tab** (e.g., labeled *"Record Interview"*), or
   - Inside an **Action Drawer** that slides open when an operator clicks *"New Interview"*.

### Step 2: Configure the Source URL
Set the widget's **Source URL** to your hosted application URL.

#### Dynamic Variable Context Pre-Filling
To eliminate manual data entry, append dynamic Workshop variables as query parameters:

```text
https://<your-custom-app-url>/?eventName={{currentEvent.name}}&topic={{currentEvent.topic}}&location={{currentLocation.room}}&interviewerName={{currentUser.name}}
```

The application's `MetadataForm` reads these parameters on launch and automatically populates:
- **Event Name**
- **Topic / Subject**
- **Location / Venue**
- **Lead Interviewer Name**

### Step 3: CRITICAL — Enable Microphone Permissions
> **⚠️ MANDATORY SECURITY REQUIREMENT:**  
> Web browsers block microphone access inside an `<iframe>` by default.
>
> 1. In the Workshop Iframe Widget settings, toggle **"Allow Microphone Access"** to **ON**.
> 2. If configuring raw HTML or advanced iframe parameters, verify the attribute is present:
>    ```html
>    allow="microphone; display-capture"
>    ```
> If omitted, clicking **Start Recording** will immediately fail with `NotAllowedError: Permission denied`.

---

## 6. End-to-End Operational Verification Checklist

Perform this quick test in Workshop after completing the deployment:

- [ ] **1. Form Auto-Population:** Open the Workshop tab/drawer. Confirm that the Event Name, Topic, and Interviewer fields pre-populate with the active Workshop variable values.
- [ ] **2. Microphone Access:** Click **Proceed to Recording HUD** $\rightarrow$ **Start Recording**. Verify that the browser displays the hardware microphone permission dialog and grants access.
- [ ] **3. Live Waveform & Timers:** Speak into the microphone. Verify that the oscilloscope visualizer moves and the digital stopwatch increments without freezing.
- [ ] **4. 2-Second Slice Counter:** Confirm that the **Slices Saved** counter increments every 2 seconds (verifying IndexedDB persistence).
- [ ] **5. In-Flight Bookmarking:** Click **Key Quote**, **Action Item**, or **Follow-up**. Verify that bookmarks appear with exact millisecond timestamps.
- [ ] **6. Playback & Seek:** Click **End Interview & Review**. Verify that the recorded audio plays back, and clicking any marker in the timeline seeks to that timestamp.
- [ ] **7. File Naming Standard:** Click **Download MP3**. Confirm the downloaded file is formatted as:  
  `<Title>_<SessionID>_<YYYYMMDD_HHMMSS>.mp3`
- [ ] **8. Palantir Foundry Synchronization:** Click **Sync to Palantir Foundry**. Confirm that the MP3 uploads to the Foundry Media Set and generates an `InterviewSession` Ontology object with an AIP Speech-to-Text execution ID.

---

## 7. Troubleshooting Common Manual Deployment Issues

| Symptom | Cause | Remedy |
|---|---|---|
| **White / blank screen inside Workshop iframe** | Missing relative path prefix in asset links. | Verify that `dist/index.html` uses `./assets/...` (configured via `base: './'` in `vite.config.ts`), not absolute `/assets/...`. |
| **`NotAllowedError: Permission denied` on record** | Missing `allow="microphone"` permission on the Workshop Iframe widget. | In the Workshop Iframe widget properties, toggle **Allow Microphone Access** to ON. |
| **`Worker encoding error: Failed to fetch /mp3Worker.js`** | Web Worker script missing from production archive root. | Ensure `mp3Worker.js` and `lame.all.js` sit in the root folder alongside `index.html` in the uploaded zip. |
| **Foundry sync returns `403 Forbidden`** | User or app lacks write permission on the target Media Set. | In Foundry Compass, open the Media Set $\rightarrow$ **Access Settings** $\rightarrow$ grant the user role **Editor / Write** permissions. |
