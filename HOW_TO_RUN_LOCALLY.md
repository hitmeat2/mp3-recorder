# How To Run Locally — MP3 Transcriber

> **Document:** Quick Start & Local Execution Guide  
> **Project:** MP3 Transcriber (Palantir OSDK)  
> **Location:** `C:\Users\ronni\Documents\Projects\MP3-Transcriber`  
> **Default Local URL:** [http://localhost:3000](http://localhost:3000)  

---

## 1. Quick Start (Launch in 2 Steps)

### Step 1: Open Terminal & Navigate to Project
Open Git Bash, PowerShell, or Windows Terminal:

```bash
cd "C:/Users/ronni/Documents/Projects/MP3-Transcriber"
```

### Step 2: Start the Development Server
Run the npm dev script:

```bash
npm run dev
```

You will see output similar to:
```text
  VITE v5.4.11  ready in 240 ms

  ➜  Local:   http://localhost:3000/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
```

### Step 3: Browse to the App
Open your web browser (Chrome, Edge, or Firefox) and navigate to:
👉 **[http://localhost:3000](http://localhost:3000)** (append `?variant=mobile` to preview the mobile UI layout locally)

> **Note on Microphone Access:** Browsers strictly require a **Secure Context** for microphone recording (`navigator.mediaDevices.getUserMedia`). `http://localhost:3000` is automatically treated as a secure origin by Chromium and Firefox. Do not use raw file paths (`file://`).

---

## 2. Standard NPM Scripts Reference

All project commands are defined in `package.json`:

| Command | Purpose | When to Use |
|---|---|---|
| `npm run dev` | Starts the Vite local dev server with Hot Module Reloading (HMR). | Daily development, active testing, and debugging (`?variant=mobile` previews mobile layout). |
| `npm run build` | Compiles TypeScript (`tsc`) and bundles optimized production assets into `dist/`. | Before deploying to Palantir Foundry or committing major milestones. |
| `npm run build:standalone` | Runs `npm run build` and bundles **both** `mp3-transcriber-standalone.html` (desktop) and `mp3-transcriber-standalone-mobile.html` (mobile). | Generating both standalone HTML deliverables at once. |
| `npm run build:standalone:desktop` | Runs `npm run build` and bundles only `mp3-transcriber-standalone.html`. | Generating the desktop standalone HTML only. |
| `npm run build:standalone:mobile` | Runs `npm run build` and bundles only `mp3-transcriber-standalone-mobile.html`. | Generating the mobile/tablet standalone HTML only. |
| `npm run preview` | Spins up a local static server serving the production `dist/` bundle. | Verifying production behavior and asset paths before deployment. |
| `npm install` | Installs dependencies defined in `package.json` into `node_modules/`. | After pulling new code or adding new packages. |

---

## 3. Stopping and Restarting the Server

- **To Stop the Server:** Press `Ctrl + C` in the terminal window where the server is running. Type `Y` if prompted to terminate the batch job.
- **To Restart:** Run `npm run dev` again.
- **Port Conflict (Port 3000 already in use):** Vite will automatically attempt port `3001` or you can kill the lingering process:
  ```bash
  # Windows: find process holding port 3000
  netstat -ano | findstr :3000
  # Stop process by PID
  taskkill /PID <PID> /F
  ```

---

## 4. NPM Help & CLI Cheat Sheet

### Common `npm` Commands
```bash
# View npm version
npm --version

# View general npm help documentation
npm help

# View help for a specific command (e.g. run, install, config)
npm help run
npm help install

# List installed packages in this project
npm list --depth=0

# Check for outdated packages
npm outdated

# Clean the npm cache (if encountering strange install corruption)
npm cache clean --force
```

### Troubleshooting Common Errors

| Symptom | Cause | Solution |
|---|---|---|
| `'npm' is not recognized as an internal or external command` | Node.js is not in your system `PATH`. | Verify Node installation with `node -v` or restart your terminal. |
| `Error: Cannot find module...` | Missing packages or newly pulled repository. | Run `npm install` in the project directory. |
| `Port 3000 is in use` | Another instance of Vite or another local server is running. | Stop the other terminal tab with `Ctrl + C` or let Vite pick port 3001. |
| `Microphone permission denied` | Browser blocked mic access for localhost. | Click the lock/settings icon beside `http://localhost:3000` in your browser address bar and set **Microphone** to **Allow**. |
