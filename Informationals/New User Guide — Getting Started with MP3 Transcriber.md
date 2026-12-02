# New User Guide — Getting Started with MP3 Transcriber

> **Document:** Quick Start Onboarding & User Manual  
> **Audience:** New Interviewers, Investigators, Project Managers, Analysts  
> **App URL:** [http://localhost:3000](http://localhost:3000)  
> **Date:** December 2026  

---

## Welcome to MP3 Transcriber!

The **MP3 Transcriber** is an easy-to-use, professional recording app built for capturing interviews, meetings, and debriefs.

It is designed to make sure your recordings are:
- 🔒 **Safe from loss:** Audio is continuously saved every 2 seconds, so if your browser closes or your laptop restarts, your recording can be completely restored.
- 🏷️ **Searchable:** You can bookmark important quotes, follow-ups, and action items in real time while people are speaking.
- 🏛️ **Connected to Palantir:** Interviews, participants, and bookmarks sync directly into Palantir Foundry for automatic transcription.

---

## What You Need Before Starting

1. **A Computer with a Working Microphone:** Internal laptop mic, USB headset, or desktop conference microphone.
2. **A Modern Web Browser:** Google Chrome, Microsoft Edge, or Mozilla Firefox.
3. **A Quiet Environment:** Minimizing background noise ensures the automatic speech-to-text transcription is as accurate as possible.

---

## The 3-Step Walkthrough

```text
Step 1: Set Up Details  ──▶  Step 2: Record & Tag Markers  ──▶  Step 3: Review & Sync
   (Who, What & Where)           (Live Timer, Waveform, HUD)        (Playback & Foundry Upload)
```

---

### Step 1: Fill Out Pre-Interview Details

When you open the app, you will see the **Pre-Interview Details** screen:

1. **Event Name:** What meeting or initiative is this? *(e.g., "Q4 Systems Audit" or "Weekly Leadership Sync")*.
2. **Topic / Subject:** What is this specific interview about? *(e.g., "Database Migration Roadmap")*.
3. **Location / Venue:** Where are you? *(e.g., "Conference Room B" or "Virtual Teams Call")*.
4. **Who is in the room?**
   - **Lead Interviewer:** Enter your name and title.
   - **Primary Interviewee:** Enter the main person being interviewed and their organization.
   - **Need to add more people?** Click the blue **`+ Add Additional Interviewee`** button. You can add as many people as needed!
5. When ready, click the blue **`Proceed to Recording HUD ➔`** button at the bottom right.

---

### Step 2: The Live Recording Console (HUD)

Now you are in the recording control room. Don't worry—recording hasn't started yet!

#### Starting the Recording
- Look at the big red button in the middle: **`Start Interview`**.
- Click it. Your browser may display a small popup asking: *"Allow localhost to use your microphone?"* Click **Allow**.
- You will see the top badge turn **`LIVE RECORDING`** (pulsing red dot) and the digital clock will begin counting up (`00:00:01`, `00:00:02`...).
- Talk into your microphone. You will see the **blue audio waveform** move and the **volume meter** respond.

#### Using In-Flight Markers (The Real Superpower!)
While someone is speaking, you can bookmark important moments with one click without stopping the conversation:

| Button | Color | When to Click It |
|---|---|---|
| 💡 **`Key Quote`** | Gold | The speaker says something crucial, a major statistic, or a direct quote. |
| ❓ **`Follow-up`** | Sky Blue | Something was unclear, or you want to ask about it later in the conversation. |
| ⚡ **`Action Item`** | Purple | Someone promises a deliverable, deadline, or next step. |
| 🔄 **`Topic Shift`** | Emerald | You are moving on to the next major agenda topic. |
| 🔖 **`Bookmark`** | Slate | A general note or moment to remember. |

> **Pro Tip:** Want to add a quick note? Type in the box next to the buttons *(e.g., "Mentioned server logs from March")* and press **Enter** or click any tag button!

#### Need a Break? (Pause & Resume)
- Click **`Pause`** (Amber button) if someone interrupts or you take a quick break. The timer will freeze.
- When you are ready to continue, click **`Resume`** (Green button). The timer continues seamlessly.

#### Ending the Interview
- When the interview is finished, click the dark red **`End Interview`** button.
- A confirmation prompt will ask: *"Are you sure you want to conclude and finalize this interview recording?"* Click **OK**.

---

### Step 3: Review, Playback & Sync

Your recording is now complete and automatically combined into a single audio file!

1. **Listen Back:** Press the play button on the audio player at the top.
2. **Jump Directly to Moments:** Look at the **Timeline Markers** list on the right. Notice how each marker has a timestamp *(e.g., `00:04:12`)*.  
   👉 **Click any marker in the list**, and the audio player will immediately jump to that exact second and play!
3. **Save Local Backups:**
   - Click **`Download MP3`** to save the audio file directly to your computer's `Downloads` folder.
   - Click **`Export JSON Metadata`** to save a text file with all participants, notes, and timestamps.
4. **Sync to Palantir Foundry:**
   - Click the blue **`Sync to Palantir Foundry`** button.
   - The app uploads the MP3 to Palantir Media Sets and creates the interview objects in the Ontology so Palantir AIP can generate the transcript!

---

## What If My Browser Closes or Crashes Mid-Interview?

**Don't panic! Your audio is not lost.**

Because the app writes audio slices to your browser's persistent storage every 2 seconds:
1. Re-open your browser and navigate back to **[http://localhost:3000](http://localhost:3000)**.
2. An amber alert banner will appear at the top:
   > ⚠️ **Unsaved Interview Recovered from Browser Storage**  
   > *Started: Today at 2:15 PM | Chunks: 42 | Format: MP3*  
   > **`[Recover & Review]`**  `[Discard]`
3. Click **`Recover & Review`**.
4. The application will immediately assemble all audio recorded up to the crash point, restore your markers, and load Step 3 so you can play or download it!

---

## 5 Pro Tips for Great Recordings

1. **Keep Mic 6–12 Inches Away:** If using a headset or desktop mic, keep it a consistent distance from your mouth.
2. **Watch the Input Meter:** Check the volume bar under the timer. It should bounce in the **green range (30% to 70%)**. If it turns red and says **CLIPPING**, move the mic slightly further away.
3. **Tag As You Listen:** Use the quick-marker buttons freely. Even 3 or 4 tagged moments will save you 30 minutes of re-listening later.
4. **Always Download a Local MP3:** After ending an interview, click **`Download MP3`** as a local backup before starting your next session.
5. **Use Full Names in Metadata:** Entering complete names and organizations in Step 1 helps Palantir AIP accurately label who is speaking in the final transcript.
