# Step-by-Step Guide: Pushing Code from Local Machine to Palantir Foundry Code Repositories

> **Document:** Local-to-Foundry Migration & Git Push Guide  
> **Source Environment:** Local Workstation (`C:\Users\ronni\Documents\Projects\MP3-Transcriber`)  
> **Destination:** Palantir Foundry Code Repositories  
> **Target Branch:** `main` / `master`  
> **Date:** December 2026  

---

## 1. Overview & Verification of Local State

Before pushing to Palantir Foundry, we verify that the local Git repository is completely clean and ready:

1. **Working Tree is Clean:** All code, accessibility fixes, filename formatting, and deployment configurations are committed (`git status` reports *nothing to commit, working tree clean*).
2. **Git Ignore Rules are Active:** `.gitignore` ensures that heavy or sensitive folders are never pushed:
   - `node_modules/` (excluded)
   - `dist/` (excluded; will be built inside Foundry)
   - `recordings/` (excluded; local audio stays private)
   - `*.local` (excluded; local environment files remain local)
3. **Local Branch:** Currently on branch `master`.

---

## 2. Step 1: Create an Empty Code Repository in Palantir Foundry

1. Log in to your **Palantir Foundry** workspace in your browser.
2. Navigate in **Compass** to the Project or Folder where you want this repository to live (e.g., `[Your Project] / Code /`).
3. Click the **+ New** button in the top right $\rightarrow$ select **Code Repository**.
4. In the creation wizard:
   - **Repository Name:** Enter `mp3-transcriber` (or your preferred repository name).
   - **Template Selection:** Select **Blank Repository** (or **Empty**).  
     *(Do **not** initialize with a default template or README, so the remote repository remains completely empty and accepts our existing Git commit history without merge conflicts).*
5. Click **Create Repository**.

---

## 3. Step 2: Generate Your Foundry Git Token & Copy the Clone URL

Foundry uses secure Git-over-HTTPS with Personal Access Tokens.

### Option A: Direct from the Empty Repository Screen (Quickest)
1. On the new repository's landing page, look for the **"Clone Repository"** or **"Quick Setup"** banner.
2. Select the **HTTPS** tab.
3. You will see a URL formatted like:
   ```
   https://<your-foundry-stack>.palantirfoundry.com/multipass/git/<project-path>/mp3-transcriber.git
   ```
   *(or `https://<your-foundry-stack>.palantirfoundry.com/git/<repository-rid>.git`)*.
4. Click **Generate Token** or **Generate Temporary Credentials** if available on this screen, and copy both:
   - The **Clone HTTPS URL**
   - The **Generated Token / Password**

### Option B: Via Foundry User Profile Settings
If you already have or need a permanent Personal Access Token:
1. Click your profile avatar / initials in the bottom-left corner of Foundry $\rightarrow$ **Settings**.
2. Under the **User** section, click **Tokens**.
3. Click **Generate New Token**:
   - **Token Name:** `local-git-push`
   - **Scopes:** Ensure `compass:view`, `compass:edit`, `git:read`, and `git:write` are selected.
4. Click **Generate** and copy the token string (it will only be displayed once).

---

## 4. Step 3: Add the Foundry Remote to Your Local Repository

Open your local terminal in the project directory (`C:\Users\ronni\Documents\Projects\MP3-Transcriber`).

Run the following commands:

```bash
# 1. Add the Foundry repository as a new remote named 'foundry'
git remote add foundry https://<your-foundry-stack>.palantirfoundry.com/multipass/git/<project-path>/mp3-transcriber.git

# 2. Verify that the remote is registered properly
git remote -v
```

You should see output similar to:
```
foundry  https://<your-foundry-stack>.palantirfoundry.com/multipass/git/... (fetch)
foundry  https://<your-foundry-stack>.palantirfoundry.com/multipass/git/... (push)
```

*(Tip: If you ever make a typo in the URL, you can update it with `git remote set-url foundry <correct-url>`)*.

---

## 5. Step 4: Push the Code to Palantir Foundry

Foundry Code Repositories can use either `main` or `master` as their default branch.

### Pushing as `main` (Recommended Standard in Foundry):
To push your current local `master` branch to Foundry as `main`:
```bash
git push -u foundry master:main
```

### Or Pushing as `master`:
```bash
git push -u foundry master
```

### When Prompted for Credentials:
- **Username:** Your Foundry username or enterprise email (some setups also accept `token`).
- **Password:** Paste the **Personal Access Token** you generated in Step 2.

> **Windows Credential Manager Note:**  
> If Windows prompts you with a Git Credential Manager pop-up window, select **Token** or paste your Foundry token into the password field. Windows will securely cache it for future `git push` commands to this Foundry stack.

---

## 6. Step 5: Verify the Repository in Foundry

1. Go back to your browser and refresh your **Foundry Code Repository** page.
2. Verify that:
   - The complete file structure is visible:
     - `src/` (all React components, audio services, OSDK handlers)
     - `public/` (`mp3Worker.js`, `lame.all.js`, `pcmWorkletProcessor.js`)
     - `package.json`, `tsconfig.json`, `vite.config.ts`
     - Documentation files (`DEPLOYMENT_GUIDE.md`, `DEBUGGING_INDEX.md`, etc.)
   - `node_modules/`, `dist/`, and `recordings/` are **not** present (confirming clean repository hygiene).
   - Your commit history and messages are fully preserved.

---

## 7. Step 6: Configure Foundry Repository Build Settings

Once the code is in Foundry Code Repositories, configure the build settings to produce the production bundle:

1. In the repository, open **Settings** (gear icon) in the left panel.
2. Under **Environment Variables / Parameters**, add:
   - `VITE_FOUNDRY_URL`: `https://<your-foundry-stack>.palantirfoundry.com` (or leave empty if using same-origin relative URLs)
   - `VITE_FOUNDRY_MEDIA_SET_RID`: Your target Media Set RID (`ri.media-sets.main.media-set.xxxx`)
   - `VITE_FOUNDRY_CLIENT_ID`: Your registered client ID
   - `VITE_OSDK_MOCK_MODE`: `false`
3. If building as a Foundry Application:
   - Link this Code Repository in **Developer Console** $\rightarrow$ **Custom Applications** $\rightarrow$ **mp3-transcriber**.
   - Foundry will automatically trigger the build pipeline and deploy the output to your live application!

---

## Troubleshooting Common Push Issues

| Issue | Cause | Solution |
|---|---|---|
| `fatal: Authentication failed` | Token expired, copied incorrectly, or missing Git scopes. | Re-generate a Personal Access Token in Foundry Settings with `git:write` and `compass:edit` scopes. |
| `remote rejected (pre-receive hook declined)` | Foundry branch protection prevents pushing directly to `main`. | Push to a feature branch first: `git push -u foundry master:feature/initial-code`, then open a Pull Request inside Foundry Code Repositories and click **Merge**. |
| `SSL certificate problem: unable to get local issuer certificate` | Corporate SSL inspection proxy intercepts HTTPS traffic. | Tell git to trust your organization's root CA bundle: `git config http.sslCAInfo "C:/path/to/corporate-ca.crt"` (or run `git config --global http.sslVerify false` temporarily if authorized). |
