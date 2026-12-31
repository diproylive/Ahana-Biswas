# For Ahana Biswas (Chiku) — New Year 2027 Midnight Surprise

A single-page interactive New Year 2027 web experience built with pure HTML, CSS, and JavaScript.  
It stays **strictly locked** until **January 1, 2027 at 12:00 AM IST (`UTC+05:30` / `2026-12-31T18:30:00.000Z`)**.

---

## Current Lock Status & Verification Output

Latest check run in this workspace (`node --check script.js` + automated guard check):

```text
JS syntax check (node --check script.js): PASSED (0 errors)
Preview button search (index.html, style.css, script.js): 0 matches

TARGET_TIME UTC: 2026-12-31T18:30:00.000Z
Current clock UTC: 2026-12-31T09:16:38.677Z
Remaining: 9h 13m 21s
Locked now: true
html before-midnight: true
hud hidden inert: true
chapter-nav hidden inert: true
story hidden inert: true
celebration hidden inert: true
preview btn removed (html/js/css): true
```

---

## Strict Pre-Midnight Lock (What Was Changed)

To ensure the page **cannot be opened before 12:00 AM IST**:

1. **Removed the `Preview before midnight` bypass button**
   - Deleted `<button id="preview-unlock-btn">` from `index.html`.
   - Removed its CSS rules from `style.css`.
   - Removed its DOM reference and click listener from `script.js`.
2. **Fixed target timestamp to IST (`+05:30`)**
   - Changed `new Date(2027, 0, 1, 0, 0, 0)` (device-local timezone) to `Date.parse('2027-01-01T00:00:00+05:30')` so changing device timezone cannot unlock early.
3. **Trusted network time verification (`TimeGuard`)**
   - Queries `timeapi.io` (with `worldtimeapi.org` fallback and 4s timeout) using `cache: 'no-store'`.
   - Anchors elapsed time with `performance.now()` so fast-forwarding the OS clock while online (or after initial sync) cannot unlock the envelope.
   - Re-checks network time on `visibilitychange`, `pageshow`, and `focus`.
   - Before unlocking when the local clock appears past midnight, it **stays locked** (`Checking 12:00 AM IST…`) until time verification completes.
4. **Hardened DOM & CSS hiding**
   - `<html>` starts with `class="before-midnight"`.
   - `#hud`, `#chapter-nav`, `#story`, and `#celebration-overlay` start with `hidden` and `inert` attributes and CSS `display: none !important; visibility: hidden !important; pointer-events: none !important;`.
   - A `MutationObserver` automatically re-locks the DOM if anyone tries to delete/hide `#intro-overlay` or unhide `#story` via DevTools before midnight.
   - `#open-envelope-btn` starts with `class="locked-wait"` and `aria-disabled="true"`; clicking it before midnight shows a locked toast and sparkle burst instead of opening.
   - The `Yes` button handler also re-checks `TimeGuard.isUnlocked()`.
5. **Default locked HTML text**
   - Initial HTML CTA reads `Waiting for 12:00 AM…` so the page looks locked even before JavaScript executes.

> **Honest security note:** Because this is a static frontend site (HTML/CSS/JS with no backend server), all normal browser interactions, timezone changes, DevTools DOM edits, and online clock manipulation are blocked. However, if a user is **completely offline** when first loading the page and manually sets their system clock forward, or inspects the raw source files directly, a static page cannot prevent that on its own. For 100% unbypassable hiding, host the story content behind a server/edge function that only serves it after `2026-12-31T18:30:00Z`.

---

## Story Output Overview (Unlocks at 12:00 AM IST)

| Chapter | Section ID | What It Shows |
| :--- | :--- | :--- |
| **0** | `#intro-overlay` | Sealed envelope with wax seal, live IST countdown (`Hours : Mins : Secs`), aurora glow & starfield canvas. Unlocks with fireworks + chord at 12:00 AM IST. |
| **1** | `#hero` | Animated heart constellation SVG, shimmering `Ahana Biswas` headline, `Chiku` pill, and scroll prompt. |
| **2** | `#reasons` | 6 interactive 3D tilt/flip star cards with Bengali notes and a `0 / 6 stars lit` progress bar. |
| **3** | `#letter` | Bengali typewriter love note using `Intl.Segmenter` (keeps যুক্তাক্ষর/কার-চিহ্ন intact), skip button, and signature. |
| **3B** | `#seven-ways` | Swipeable deck of **7 different ways** to ask Ahana in Bengali (কবিতা, সিনেমা, কফি, তারা, ভ্রমণ, খুনসুটি, মন থেকে) with favorite picker. |
| **4** | `#lanterns` | Interactive night frame where tapping releases glowing 2027 wish sky lanterns. |
| **5** | `#proposal` | Animated velvet ring box opening to reveal a sparkling diamond ring, `Yes, Let's Try! ♥` button, and a playful dodging `No` button. |
| **6** | `#celebration-overlay` | Fullscreen heart-fireworks celebration, favorite-way badge, hug button, and downloadable `For-Ahana-Biswas-Chiku-Keepsake.png` keepsake card. |

**Audio & Visuals:** Fullscreen `<canvas>` starfield, shooting stars, floating embers, cursor stardust trail, heart-shaped fireworks, and procedural Web Audio music box (`MusicBox`) with play/pause HUD toggle.

---

## Project Files

- [index.html](index.html) — Markup for Chapters 0–6 with pre-midnight `hidden`/`inert` guards.
- [style.css](style.css) — Responsive starlight/rose-gold glassmorphism theme, animations, and strict `.before-midnight` rules.
- [script.js](script.js) — Canvas engine, `TimeGuard` + `MutationObserver` midnight lock, Web Audio music box, typewriter, 7-ways deck, lanterns, proposal logic, and keepsake PNG generator.
- [README.md](README.md) — This documentation and verification output.
