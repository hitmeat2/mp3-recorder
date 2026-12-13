# MP3 Interview Transcriber — Session Log

Newest entries first. Reconstructed from the commit history on `main`; entries before 2026-12-13 summarise work that predates this log.

---

## 2026-12-13 — Pre-handover cleanup: real standalone build, offline fix, corrected authorship

Work done while preparing all three framework apps to be handed to a dedicated Git/GitHub agent.

- **The standalone build existed only on paper.** `STANDALONE_DEPLOYMENT_GUIDE.md` described a single-file artifact, but `scripts/build-standalone.mjs` lived only in the local `refs/hermes/archive/standalone-enhancement` ref, `package.json` had no `build:standalone` script, and `.gitignore` excluded the output. Ported the bundler onto `main`, added `build:standalone` (desktop variant only — the mobile variant needs `src/utils/appVariant.ts`, which is not on `main`), stopped ignoring the artifact, and committed it at **738.6 KB**.
  - Verified reproducible: two consecutive runs produce a byte-identical file.
  - Verified from `file://`: the app loads, renders and reports **0** external resource requests.
  - `main` already contained the Blob-loading branches for `__MP3_WORKER_CODE__` and `__PCM_WORKLET_CODE__`, so no source change was needed to make the inlined build work.
- **Removed the Google Fonts dependency.** `index.html` fetched Inter from `fonts.googleapis.com`, so the "standalone" artifact was not actually offline-capable and would degrade silently in air-gapped or proxy-restricted Foundry stacks. The links are gone and the CSS stack falls through to the host UI font.
- **Caught an over-broad ignore rule.** The old `.gitignore` entry `mp3-transcriber-standalone.html` had no leading slash, so it matched **at any depth**. Removing it unignored a stale 2 December copy in `Standalone/`, which was then swept into a commit by `git add -A`. The commit was amended to untrack it and `Standalone/` is now ignored; the folder remains on disk.
- **Corrected commit authorship.** All 24 historical commits were authored `Ronnie <ronnie@local>`, an address GitHub cannot attribute to the owner's account. History was rewritten to `R Blue <2223291+hitmeat2@users.noreply.github.com>` and force-pushed.
  - `git filter-branch` is unusable in this environment: it exports an MSYS-style `GIT_DIR` that native Git rejects (`fatal: not a git repository: '/c/...'`). A `git fast-export` → stream rewrite → `git fast-import` pipeline was used instead, parsing `data <n>` payloads byte-exactly so blob content could not be corrupted.
  - Verified: the root tree SHA is **identical** before and after (`d646a15b3853`), every commit date and message survives, the `spike-mp3-indexeddb-working` tag was rewritten to follow and remains reachable, and `git fsck` is clean. A verified backup bundle was taken first.
  - The local-only `refs/hermes/archive/standalone-enhancement` ref was **deliberately left unrewritten** — it is a frozen archive.
- **Added the two missing framework documents:** this log and `ARCHITECTURE.md` (recording pipeline, IndexedDB crash-recovery design, component tree, the bundler's string-global seam, and the OSDK configuration ladder).
- **Remote switched to SSH** (`git@github.com:hitmeat2/mp3-recorder.git`) and the spike tag was pushed.

### Open items recorded while documenting

- `getActiveUnsavedSession()` surfaces only the **first** session with `status: 'recording'`. A second interrupted session stays in IndexedDB and is never offered for recovery.
- `src/utils/appVariant.ts` and roughly 1,880 lines of further work (a `UserGuideModal`, `csvParser`, `transcriberPrompt`, a mobile variant) exist **only** as an uncommitted working-tree snapshot inside the local archive ref. That work is not on `main` and is not pushed, so it would be lost if this repository were re-cloned.
- `TranscriptSegment` is declared but nothing produces one; transcription remains unbuilt.

---

## 2026-12-08 — Repository documentation

- Added a comprehensive `README.md` for GitHub covering the project, its architecture and its deployment options.
- Added `.worktrees/` to `.gitignore`.

---

## 2026-12-02 — Initial build, hardening and Foundry deployment paths

The entire application was built in a single day, in roughly this order.

**Proving the approach**

- A spike verified in-browser MP3 recording via a LAME Web Worker with IndexedDB crash recovery, tagged `spike-mp3-indexeddb-working`. The spike settled the core architectural bet before any application code was written.
- Scaffolded the React + Vite + TypeScript OSDK interview recorder, and added `AGENTS.md`.

**Correctness and accessibility fixes**

- Fixed an elapsed-timer freeze and marker-timestamp anchoring (Debugging Index `3.4`, `7.3`).
- Migrated audio capture from the deprecated `ScriptProcessorNode` to `AudioWorkletNode`, moving PCM capture onto the dedicated audio rendering thread (`9.3`). The `ScriptProcessorNode` path was retained as a fallback.
- Added `htmlFor` labels plus `id` and `name` attributes across the form fields (`2.1`–`2.10`, `5.3`).
- Export filenames now carry the session ID and a timestamp (`7.4`, `7.5`, `11.3`).

**Documentation**

- `HOW_TO_RUN_LOCALLY.md`, a comprehensive `HOW_TO_GUIDE.md`, and the Executive Summary and New User Guide under `Informationals/`.
- A Palantir OSDK and Foundry sync configuration guide.
- The Debugging Index was updated in the same commits as the fixes it tracked, which is why its numbered items line up with the history above.

**Working around a restricted Foundry environment**

The target environment has no Developer Console, no Git remote access from the workstation, and no repository-level build variables. Four deployment routes were documented and supported in that order of discovery:

1. A Palantir Workshop deployment guide, manifest and variable pre-fill support.
2. A step-by-step guide for pushing local code to Foundry Code Repositories.
3. A manual deployment guide requiring no Git at all.
4. Runtime configuration via **URL query parameters** and a static `public/foundryConfig.json`, removing the need for build-time environment variables entirely.

Finally, support for an inlined standalone single-file HTML build was added, together with its Slate and Workshop deployment guide — the approach that became the primary distribution method.
