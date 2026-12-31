# For Ahana Biswas (Chiku) — New Year 2027 Midnight Surprise

A single-page interactive New Year 2027 web experience built with pure HTML, CSS, and JavaScript.  
It stays **strictly locked** until **January 1, 2027 at 12:00 AM IST (`UTC+05:30` / `2026-12-31T18:30:00.000Z`)**.

> All images below are real screenshots captured from the code. Chapter 0 shows the **actual locked page**; Chapters 1–6 were captured using an isolated temporary preview copy so the real website in this folder remains strictly locked until 12:00 AM IST.

---

## Full Code Image Output

### Chapter 0 — Locked Countdown & Sealed Envelope *(Live Before 12:00 AM IST)*
![Chapter 0: Locked countdown and sealed envelope](screenshots/00-locked-countdown.png)

### Chapter 1 — Constellation Hero *(Unlocks at 12:00 AM IST)*
![Chapter 1: Constellation Hero for Ahana Biswas](screenshots/01-hero-constellation.png)

### Chapter 2 — 6 Interactive 3D Flip Star Cards *(2 Flipped Open in Bengali)*
![Chapter 2: Six interactive flip star cards](screenshots/02-reasons-cards.png)

### Chapter 3 — Bengali Typewriter Love Letter
![Chapter 3: Bengali letter for Ahana](screenshots/03-bengali-letter.png)

### Chapter 3B — 7 Different Ways to Ask Ahana *(Bengali Swipe Deck)*
![Chapter 3B: 7 ways to ask Ahana](screenshots/04-seven-ways.png)

### Chapter 4 — Interactive Sky Lanterns *(2027 Wishes)*
![Chapter 4: Floating sky lanterns with 2027 wishes](screenshots/05-sky-lanterns.png)

### Chapter 5 — Grand Proposal & Animated Ring Box
![Chapter 5: Animated ring box proposal](screenshots/06-proposal-ring.png)

### Chapter 6 — Celebration Finale, Keepsake Card & 7 Way Game Play
![Chapter 6: She Said Yes celebration overlay with 7 Way Game Play with Propose link](screenshots/07-celebration.png)

- **7 Way Game Play with Propose:** [https://propose-black-eight.vercel.app/](https://propose-black-eight.vercel.app/) (linked directly from the `Play 7 Way Game ↗` button inside the celebration card).

---

## Strict Pre-Midnight Lock & Fixes Applied

1. **Removed the `Preview before midnight` bypass button**
   - Deleted from `index.html`, `style.css`, and `script.js`.
2. **Fixed target timestamp to IST (`+05:30`)**
   - `Date.parse('2027-01-01T00:00:00+05:30')` (`2026-12-31T18:30:00.000Z`) so changing device timezone cannot unlock early.
3. **Trusted network time verification (`TimeGuard`)**
   - Queries `timeapi.io` (with `worldtimeapi.org` fallback and 4s timeout, `cache: 'no-store'`).
   - Anchors elapsed time with `performance.now()` so fast-forwarding the OS clock while online (or after initial sync) cannot unlock early.
   - Re-checks on `visibilitychange`, `pageshow`, and `focus` (throttled to avoid UI jitter/spam).
4. **Hardened DOM & CSS hiding**
   - `<html>` starts with `class="before-midnight"`; `#hud`, `#chapter-nav`, `#story`, and `#celebration-overlay` start with `hidden` and `inert` plus CSS `display: none !important; visibility: hidden !important; pointer-events: none !important;`.
   - `MutationObserver` re-locks the DOM if altered in DevTools before midnight (guarded with state checks, `lockingDom`, and `takeRecords()` so clicking/focusing never freezes the countdown).
   - `Yes` button handler also re-checks `TimeGuard.isUnlocked()`.
5. **Fixed Bengali letter skip race condition**
   - Clicking `পুরো চিঠি পড়ো` before `letterObserver` fired previously got wiped by `startTypewriter()`. Both `renderFullLetter()` and `startTypewriter()` now guard against `letterStarted || letterDone` and disconnect the observer cleanly.

> **Honest security note:** Because this is a static frontend site (HTML/CSS/JS with no backend server), all normal browser interactions, preview bypasses, timezone changes, DevTools DOM edits, and online clock manipulation are blocked. However, if a user is **completely offline** on first load and manually sets their system clock forward, or reads the raw source files directly, a static page alone cannot prevent that. For 100% unbypassable gating, host the story content behind a server/edge function that only serves it after `2026-12-31T18:30:00Z`.

---

## Verification Output

```text
JS syntax check (node --check script.js): PASSED (0 errors)
Preview button search (index.html, style.css, script.js): 0 matches

TARGET_TIME UTC: 2026-12-31T18:30:00.000Z
Locked now: true
html before-midnight: true
hud hidden inert: true
chapter-nav hidden inert: true
story hidden inert: true
celebration hidden inert: true
preview btn removed (html/js/css): true
DOM guard click/focus loop test: PASSED (0 observer calls when already locked; 1 call to restore after tamper)
Screenshots captured: 8 / 8 (00-locked-countdown.png through 07-celebration.png)
```

---

## Project Files

- [index.html](index.html) — Markup for Chapters 0–6 with pre-midnight `hidden`/`inert` guards.
- [style.css](style.css) — Starlight/rose-gold glassmorphism theme, animations, and strict `.before-midnight` rules.
- [script.js](script.js) — Canvas engine, `TimeGuard` + loop-safe `MutationObserver`, Web Audio music box, Bengali typewriter, 7-ways deck, lanterns, proposal logic, and keepsake PNG generator.
- [screenshots/](screenshots/) — Captured PNG image outputs for Chapters 0–6.
- [README.md](README.md) — This visual output and documentation file.
