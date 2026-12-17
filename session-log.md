# MP3 Interview Transcriber — Session Log

Newest entries first. Reconstructed from the commit history on `main`; entries before 2026-12-13 summarise work that predates this log.

---

## 2026-12-16 — README rebuilt on the framework's showcase Overview layout

- **Changed:** `README.md` restructured into the framework's Overview layout (🌟 Overview → 🚀 Key Features → 📚 Documentation → 🏗️ Architecture & Tech Stack → 🔒 Data, Privacy & Persistence → 📁 Project Directory Structure → 💻 Getting Started Locally → 🛠️ Build & Scripts → 📦 Standalone Single-File Edition → ⚙️ Configuration & URL Parameters → 📄 License & Source). No code changed, so no Debugging Index items moved.
- **Corrected a false label.** The previous README listed a 🔖 **Custom Note** marker. No such label exists: `MarkerBar.tsx` defines the fifth category as **`Note / Bookmark`** (`custom`, Slate `#94a3b8`). All five marker labels, colours and icons are now quoted from `MarkerBar.tsx`.
- **Vendor naming removed (owner decision).** All Palantir / Foundry / OSDK / AIP branding was stripped from the prose; the `ReviewPanel` capability is now described as an optional **`Recorder & Media Set Sync`** — which is the real on-screen panel heading. Two factual file names remain, deliberately, because removing them would make the directory tree and the file references false: `public/foundryConfig.json` and `src/services/osdkService.ts`.
  - **Known gap this creates:** the on-screen button still reads `Sync to Palantir Foundry` (plus `Uploading to Foundry...` and `Synced to Foundry AIP`), so the README no longer quotes a label the operator can see. Renaming those labels in `ReviewPanel.tsx` is the only way to close the gap honestly; flagged as an owner decision, not taken here.
  - The media-set URL parameters are pointed at the deployment guide rather than listed, since they carry environment-specific identifiers.
- **Build-script divergence stated plainly.** The script table says `build` produces `dist/` and **`build:standalone` is the deliverable build**, because this app has not adopted the framework's `build` / `build:dist` split.
- **Docs updated:** `README.md`; Obsidian mirror `MP3-Transcriber/README.md` (previous version kept at `archive/README (pre-2026-12-16).md`); `session-log.md`.
- **Verified by script:** diagram lines all 72 chars; all 20 bold-backticked UI labels found in `src/`; all five marker hexes found in `MarkerBar.tsx`; `mp3_transcriber_db` and the `__MP3_WORKER_CODE__` / `__PCM_WORKLET_CODE__` globals confirmed in source and bundler; both artifacts 776.9 KB match the files on disk; Debugging Index range ends at `14.3`; all 6 npm scripts documented and none invented; every directory-tree entry exists; mirror byte-identical to the repo file.
- **Handoff to file-merger:** Ready to commit. Take the file list from `git status --porcelain`, never from a written list. Suggested message: `docs: rebuild the Overview on the showcase layout and drop vendor naming`. **No `src/` change, so no rebuild is needed** — both committed standalone variants are still current at 776.9 KB each.
- **Follow-ups:** Decide whether to rename the Foundry-branded button labels in `ReviewPanel.tsx`; decide whether to adopt the framework `build` / `build:dist` split. Either change requires re-syncing this README.

---

## 2026-12-13 (final) — One edition: the Palantir / Interviewer variant is retired

The owner accepted a **single edition**. `main` builds the C2IA Observer Tools edition only; the Palantir / Interviewer variant is no longer produced by any build.

- **Why this needed a decision.** The vault note `Project Editions.md` documented the two variants as a deliberate parallel design (Interviewer/Interviewee vs Observer/Respondent, OSDK sync vs sync disabled, different default venue). Merging the C2IA restore collapsed them, so the choice was made explicit rather than left as a side effect.
- **Recoverability.** The Palantir edition remains at commit `a6fb6da`, and the pre-restore snapshot at the tag `archive/c2ia-snapshot`. Nothing was deleted.
- **Source consistency swept.** `MetadataForm.tsx` still mixed vocabularies: a stale `// Primary Interviewee` comment, and a blank-name fallback of `'Interviewer'` sitting next to a field whose default is `Observer`. Both corrected. No user-visible "Interviewee" remains; the ~19 surviving occurrences are JavaScript identifiers (`extraInterviewees`, `updateExtraInterviewee`), left alone deliberately — renaming them is churn with no user-facing benefit.
- **Docs swept** for wording that no longer matches the screen: the How To Guide walkthrough, the Executive Summary roster line, the Workshop verification checklist, and the URL-parameter tables in three deployment guides. **Parameter names were left untouched** — `?interviewerName=`, `?primaryName=` and `?primaryOrg=` are the real names read by `MetadataForm.tsx`; only their human-readable descriptions were stale.
- **Verified:** rebuilt both variants at 776.9 KB with 0 external requests, and confirmed from `file://` that the form shows Lead Observer / Observer Name / Primary Respondent / Add Additional Respondent with the `Observer` default intact.

### Left deliberately, needs an owner decision if it ever matters

The lead participant still carries `role: 'interviewer'` while its counterpart carries `role: 'respondent'`. The role value is written into exported JSON and feeds the planned Foundry ontology mapping, so changing it could break a downstream consumer. The visible label is correct; only the stored enum is inconsistent.

### Build reproducibility caveat — RESOLVED the same day

A clean clone plus `npm ci` reproduced the published artifact's **content** exactly, but not its bytes: `core.autocrlf=true` was set locally with no `.gitattributes`, so a fresh clone received `public/lame.all.js` as CRLF and the bundler embedded `\r\n` escapes (15,616 of them, +31,232 bytes, zero content differences).

Fixed by committing a `.gitattributes` pinning `* text=auto eol=lf` plus explicit rules for `*.html` and `public/*.js`. Two findings came out of applying it:

1. Renormalising revealed **34 lines of CRLF already stored inside each committed artifact**.
2. A 1-byte difference survived the first attempt. The cause was the *local* working tree, not the clone: `index.html` had been rewritten by an editor on Windows and carried 18 CRLF, one of which survived minification into the bundle. Re-checking out every tracked file through the new attributes (`git rm --cached -r . && git reset --hard`) and rebuilding fixed it.

**Proven:** a build in this working tree and a build in a fresh clone of `origin/main` now produce byte-identical artifacts (`188e0cdc…` desktop, `6b429a23…` mobile), and a full CI simulation — clean clone, `npm ci`, `npm run build:standalone`, `git status --porcelain` — comes back empty for all three repositories.

---

## 2026-12-13 (later) — Restored the C2IA Observer edition onto `main`

The owner noticed that `Standalone/mp3-transcriber-standalone.html` contained features and wording absent from the freshly rebuilt artifact. Investigation showed `main` and the local archive ref were **two different editions of the application**, not a branch and its draft.

- **Diagnosis.** Comparing the two built files showed paired terminology swaps, not missing code: `C2IA MP3 Recorder` vs `MP3 Interview Transcriber`, `Lead Observer` / `Primary Respondent` vs `Lead Interviewer` / `Primary Interviewee`, `Recorder & Media Set Sync` vs `Palantir OSDK & Media Set Sync`. A pickaxe search (`git log --all -S`) proved the C2IA wording had **never been committed to `main`** — it lived only in `refs/hermes/archive/standalone-enhancement`. The `Standalone/` HTML turned out to be an *intermediate* build of that lineage, predating several of its own features.
- **Rescue first.** The archive ref was local-only and unpushed, so one re-clone would have destroyed the edition. It was promoted to a real branch, had its authorship normalised to `R Blue <2223291+hitmeat2@users.noreply.github.com>` (tree SHA `55a027e64374` identical before and after), and was pushed. It is now preserved as the annotated tag **`archive/c2ia-snapshot`** (`2108eb0`); the branch was deleted on 2026-12-13 once the tag was confirmed on the remote. No file on that snapshot is absent from `main` — it is kept purely for provenance.
- **Restored onto a working branch** (`feat/restore-c2ia-edition`), selectively rather than by taking the snapshot wholesale:
  - All of `src/` — the branding, 7 modified components, and five files that existed nowhere else: `csvParser.ts`, `transcriberPrompt.ts`, `appVariant.ts`, `UserGuideModal.tsx`, `SubtopicHoverCard.tsx`.
  - `package.json` — `build:standalone` now emits both variants, plus `:desktop` and `:mobile`.
  - `index.html` — the snapshot's title, but **not** its webfont; main's removal was kept.
  - **Not taken:** its deletion of `README.md`, `ARCHITECTURE.md` and `session-log.md`, and its `.gitignore` rule re-ignoring the built artifact.
- **Verified:** `tsc` clean; desktop 776.9 KB and mobile 777.0 KB. From `file://`: the C2IA branding, Lead Observer / Primary Respondent, the New User Guide modal, the cogwheel panel with Custom Output File Name and Learning Demands CSV import, and the mobile variant reporting `__APP_VARIANT__ = 'mobile'` — all with **0** external requests.
- **Docs reconciled** against the restored code: the archive's own doc set (written for this edition) was adopted for `AGENTS.md`, `DEBUGGING_INDEX.md`, `HOW_TO_GUIDE.md`, `HOW_TO_RUN_LOCALLY.md`, both `Informationals/`, and the deployment guides; `ARCHITECTURE.md` and `README.md` were updated by hand. Adopting the archive's `STANDALONE_DEPLOYMENT_GUIDE.md` dropped the build section and reintroduced a **duplicate section 7** — both fixed, numbering now 1–9.

### Lesson recorded

Characterising that ref as "unmerged WIP" was wrong and led to a decision to discard it. It was the edition actually in use. **A local-only ref holding uncommitted work should be pushed before any judgement is made about its value.**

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
