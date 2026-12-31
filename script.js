/* =========================================================
   FOR AHANA BISWAS (CHIKU) — INTERACTIVE ROMANCE ENGINE
   Canvas Starfield · Shooting Stars · Fireworks · Web Audio
   3D Cards · Typewriter Letter · Sky Lanterns · Keepsake PNG
   ========================================================= */

(() => {
  'use strict';

  /* ---------- Utilities ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const rand = (min, max) => Math.random() * (max - min) + min;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // Target release time: January 1, 2027 at 12:00 AM IST (UTC+05:30)
  const TARGET_TIME = Date.parse('2027-01-01T00:00:00+05:30');
  const DISPLAY_DATE = 'January 1, 2027 · 12:00 AM IST';

  /* ---------- Trusted Time Guard (resists OS clock/timezone changes) ---------- */
  const TimeGuard = {
    synced: false,
    syncPromise: null,
    baseServerMs: null,
    basePerfMs: null,
    localBaseMs: Date.now(),
    localPerfMs: performance.now(),

    now() {
      if (this.baseServerMs !== null && this.basePerfMs !== null) {
        return this.baseServerMs + (performance.now() - this.basePerfMs);
      }
      return this.localBaseMs + (performance.now() - this.localPerfMs);
    },

    isUnlocked() {
      return this.now() >= TARGET_TIME;
    },

    async fetchJsonWithTimeout(url, timeoutMs = 4000) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(url, { cache: 'no-store', signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      } finally {
        clearTimeout(timer);
      }
    },

    async sync() {
      const sources = [
        async () => {
          const data = await this.fetchJsonWithTimeout(
            'https://timeapi.io/api/time/current/zone?timeZone=Etc%2FUTC'
          );
          const raw = String(data.dateTime || '');
          const iso = /[zZ]|[+-]\d{2}:\d{2}$/.test(raw) ? raw : `${raw}Z`;
          const ms = Date.parse(iso);
          if (!Number.isFinite(ms)) throw new Error('Invalid timeapi response');
          return ms;
        },
        async () => {
          const data = await this.fetchJsonWithTimeout(
            'https://worldtimeapi.org/api/timezone/Etc/UTC'
          );
          const ms = Date.parse(String(data.utc_datetime || ''));
          if (!Number.isFinite(ms)) throw new Error('Invalid worldtimeapi response');
          return ms;
        },
      ];

      for (const queryTime of sources) {
        try {
          const serverMs = await queryTime();
          this.baseServerMs = serverMs;
          this.basePerfMs = performance.now();
          this.synced = true;
          return true;
        } catch {
          // Try next time source
        }
      }
      return false;
    },

    ensureSynced() {
      if (!this.syncPromise) {
        this.syncPromise = this.sync().finally(() => {
          this.syncPromise = null;
        });
      }
      return this.syncPromise;
    },
  };

  /* ---------- DOM References ---------- */
  const canvas = $('#sky-canvas');
  const ctx = canvas.getContext('2d');
  const introOverlay = $('#intro-overlay');
  const introEyebrow = $('#intro-eyebrow');
  const countdownBox = $('#countdown-box');
  const countdownLabel = $('#countdown-label');
  const countdownGrid = $('#countdown-grid');
  const cdDaysWrap = $('#cd-days-wrap');
  const cdDaysSep = $('#cd-days-sep');
  const cdDays = $('#cd-days');
  const cdHours = $('#cd-hours');
  const cdMins = $('#cd-mins');
  const cdSecs = $('#cd-secs');
  const introCtaText = $('#intro-cta-text');
  const openEnvelopeBtn = $('#open-envelope-btn');
  const storySection = $('#story');
  const hud = $('#hud');
  const chapterNav = $('#chapter-nav');
  const chapterDots = $$('.chapter-dot');
  const musicToggle = $('#music-toggle');
  const musicLabel = $('#music-label');

  const heroSection = $('#hero');
  const flipCards = $$('.flip-card');
  const progressFill = $('#star-progress-fill');
  const progressText = $('#star-progress-text');

  const letterDateEl = $('#letter-date');
  const letterBody = $('#letter-body');
  const letterSkipBtn = $('#letter-skip');
  const letterSignature = $('#letter-signature');

  const lanternSection = $('#lanterns');
  const lanternStage = $('#lantern-stage');
  const lanternCountEl = $('#lantern-count');
  const lanternPrompt = $('#lantern-prompt');

  const proposalSection = $('#proposal');
  const proposalArena = $('#proposal-arena');
  const yesBtn = $('#yes-btn');
  const noBtn = $('#no-btn');
  const playfulMsg = $('#playful-msg');

  const celebrationOverlay = $('#celebration-overlay');
  const celeDatePill = $('#cele-date-pill');
  const fireworksBtn = $('#fireworks-btn');
  const heartsBtn = $('#hearts-btn');
  const keepsakeBtn = $('#keepsake-btn');
  const replayBtn = $('#replay-btn');
  const toastEl = $('#toast');

  // Lock page scroll while intro envelope is active
  document.body.classList.add('locked');

  if (letterDateEl) letterDateEl.textContent = '১ জানুয়ারি ২০২৭ · রাত ১২:০০';
  if (celeDatePill) celeDatePill.textContent = `${DISPLAY_DATE} · Our New Beginning`;

  /* ---------- Toast Notification ---------- */
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
  }

  /* =========================================================
     1. WEB AUDIO — GENTLE ROMANTIC MUSIC BOX & CHIMES
     ========================================================= */
  const MusicBox = {
    ctx: null,
    master: null,
    playing: false,
    timer: null,
    step: 0,
    // Dreamy romantic progression: Cmaj9 - Am9 - Fmaj7 - G6 (Hz)
    sequence: [
      [261.63, 329.63, 392.0, 493.88, 587.33, 493.88, 392.0, 329.63],
      [220.0, 261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 261.63],
      [174.61, 220.0, 261.63, 329.63, 440.0, 329.63, 261.63, 220.0],
      [196.0, 246.94, 293.66, 392.0, 493.88, 392.0, 329.63, 246.94],
    ],
    melodyNotes: {
      2: 659.25,
      6: 587.33,
      10: 523.25,
      14: 659.25,
      18: 698.46,
      22: 659.25,
      26: 587.33,
      30: 523.25,
    },

    init() {
      if (this.ctx) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2600;
      filter.Q.value = 0.7;

      // Subtle warm delay echo
      const delay = this.ctx.createDelay();
      delay.delayTime.value = 0.34;
      const feedback = this.ctx.createGain();
      feedback.gain.value = 0.26;
      const wet = this.ctx.createGain();
      wet.gain.value = 0.28;

      this.master.connect(filter);
      filter.connect(this.ctx.destination);
      filter.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(wet);
      wet.connect(this.ctx.destination);
    },

    playNote(freq, duration = 1.9, volume = 0.18, type = 'sine') {
      if (!this.ctx || !this.master) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      const overEnv = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(volume, now + 0.025);
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      overEnv.gain.setValueAtTime(0.0001, now);
      overEnv.gain.linearRampToValueAtTime(volume * 0.18, now + 0.015);
      overEnv.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.55);

      osc.connect(env);
      overtone.connect(overEnv);
      env.connect(this.master);
      overEnv.connect(this.master);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + duration + 0.05);
      overtone.stop(now + duration + 0.05);
    },

    chime(baseFreq = 587.33) {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => { });
      this.playNote(baseFreq, 1.1, 0.14, 'sine');
      setTimeout(() => this.playNote(baseFreq * 1.25, 1.2, 0.1, 'sine'), 90);
    },

    celebrationChord() {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => { });
      [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((n, i) => {
        setTimeout(() => this.playNote(n, 2.8, 0.16, 'sine'), i * 85);
      });
    },

    start() {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => { });
      if (this.playing) return;
      this.playing = true;
      this.updateUI();

      const tick = () => {
        if (!this.playing) return;
        const bar = Math.floor(this.step / 8) % this.sequence.length;
        const beat = this.step % 8;
        const note = this.sequence[bar][beat];
        this.playNote(note, beat === 0 ? 3.2 : 2.1, beat === 0 ? 0.18 : 0.11);

        const mel = this.melodyNotes[this.step % 32];
        if (mel) {
          this.playNote(mel, 2.4, 0.14);
        }
        this.step += 1;
      };

      tick();
      this.timer = setInterval(tick, 460);
    },

    stop() {
      this.playing = false;
      clearInterval(this.timer);
      this.timer = null;
      this.updateUI();
    },

    toggle() {
      if (this.playing) this.stop();
      else this.start();
    },

    updateUI() {
      musicToggle.classList.toggle('playing', this.playing);
      musicLabel.textContent = this.playing ? 'Playing' : 'Music';
    },
  };

  musicToggle.addEventListener('click', () => MusicBox.toggle());

  /* =========================================================
     2. FULLSCREEN CANVAS ENGINE
        Stars, shooting stars, floating embers, cursor trail,
        sparkle bursts, hearts & rose-gold fireworks
     ========================================================= */
  let width = 0;
  let height = 0;
  let dpr = 1;
  const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };

  const stars = [];
  const embers = [];
  const shootingStars = [];
  const particles = [];
  const rockets = [];

  let celebrationMode = false;
  let autoFireworkTimer = 0;

  let lastCanvasWidth = 0;

  function resizeCanvas(force = false) {
    const newWidth = window.innerWidth;
    const newHeight = window.innerHeight;
    // Avoid jarring starfield jumps on mobile when only the address bar shows/hides
    const widthChanged = Math.abs(newWidth - lastCanvasWidth) > 2;
    const heightJumped = Math.abs(newHeight - height) > 160;
    if (!force && lastCanvasWidth > 0 && !widthChanged && !heightJumped) {
      return;
    }
    lastCanvasWidth = newWidth;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = newWidth;
    height = newHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initStars();
  }

  function initStars() {
    stars.length = 0;
    const isMobile = width < 640;
    const maxStars = isMobile ? 105 : 200;
    const count = Math.min(maxStars, Math.floor((width * height) / (isMobile ? 5800 : 7200)));
    for (let i = 0; i < count; i++) {
      const depth = rand(0.25, 1);
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: rand(0.55, 2.0) * depth,
        depth,
        alpha: rand(0.3, 0.95),
        twinkleSpeed: rand(0.6, 2.2),
        phase: rand(0, Math.PI * 2),
        hue: pick(['#ffffff', '#ffe8d6', '#ffd0e0', '#fff5cf', '#e4e9ff']),
      });
    }
  }

  function initEmbers() {
    embers.length = 0;
    const count = width < 640 ? 15 : 26;
    for (let i = 0; i < count; i++) {
      embers.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: rand(1.4, 3.6),
        vy: rand(-0.18, -0.52),
        vx: rand(-0.16, 0.16),
        phase: rand(0, Math.PI * 2),
        alpha: rand(0.18, 0.5),
        color: pick(['#ffd3e0', '#f5d799', '#ff8fb1', '#fff2dc']),
      });
    }
  }

  function spawnShootingStar() {
    const startX = rand(0.08 * width, 0.8 * width);
    const startY = rand(0.02 * height, 0.35 * height);
    const angle = rand(0.45, 0.72);
    const speed = rand(9, 14);
    shootingStars.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      len: rand(90, 170),
      life: 1,
      decay: rand(0.015, 0.026),
    });
  }

  function drawHeartPath(x, y, size) {
    ctx.beginPath();
    const s = size;
    ctx.moveTo(x, y + s * 0.35);
    ctx.bezierCurveTo(x, y - s * 0.1, x - s * 0.65, y - s * 0.1, x - s * 0.65, y + s * 0.35);
    ctx.bezierCurveTo(x - s * 0.65, y + s * 0.75, x, y + s * 1.05, x, y + s * 1.25);
    ctx.bezierCurveTo(x, y + s * 1.05, x + s * 0.65, y + s * 0.75, x + s * 0.65, y + s * 0.35);
    ctx.bezierCurveTo(x + s * 0.65, y - s * 0.1, x, y - s * 0.1, x, y + s * 0.35);
    ctx.closePath();
  }

  function spawnBurst(x, y, count = 28, options = {}) {
    const {
      colors = ['#ff7ca8', '#ffc2d4', '#f5d799', '#fff6dc', '#ff4d82'],
      hearts = true,
      speedMin = 1.6,
      speedMax = 5.4,
      gravity = 0.06,
    } = options;

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + rand(-0.2, 0.2);
      const speed = rand(speedMin, speedMax);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(0.3, 1.5),
        size: rand(2.5, 6.2),
        life: 1,
        decay: rand(0.011, 0.022),
        gravity,
        drag: 0.985,
        color: pick(colors),
        shape: hearts && Math.random() < 0.36 ? 'heart' : 'circle',
      });
    }
  }

  function spawnHeartFirework(cx, cy, scale = 1) {
    const palette = pick([
      ['#ff6b9a', '#ffc2d4', '#fff0d6', '#ff3b78'],
      ['#f5d799', '#fff4cf', '#ffb4ca', '#ffd98e'],
      ['#ff87b2', '#ffe0eb', '#e2b6ff', '#fff8de'],
    ]);
    const count = 48;
    for (let i = 0; i < count; i++) {
      const t = (Math.PI * 2 * i) / count;
      // Parametric heart curve
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      const mult = rand(0.19, 0.24) * scale;
      particles.push({
        x: cx,
        y: cy,
        vx: hx * mult,
        vy: hy * mult,
        size: rand(2.4, 4.6),
        life: 1,
        decay: rand(0.0085, 0.014),
        gravity: 0.032,
        drag: 0.982,
        color: pick(palette),
        shape: Math.random() < 0.25 ? 'heart' : 'circle',
      });
    }
    // Soft glowing center sparks
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = rand(0.4, 2.2) * scale;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        size: rand(1.6, 3),
        life: 1,
        decay: rand(0.014, 0.024),
        gravity: 0.02,
        drag: 0.97,
        color: '#fff9e6',
        shape: 'circle',
      });
    }
  }

  function launchRocket(targetX, targetY, heartShape = false) {
    const startX = targetX !== undefined ? targetX + rand(-50, 50) : rand(0.16 * width, 0.84 * width);
    const ty = targetY !== undefined ? targetY : rand(0.14 * height, 0.44 * height);
    rockets.push({
      x: startX,
      y: height + 10,
      tx: targetX !== undefined ? targetX : startX + rand(-30, 30),
      ty,
      vy: -rand(8.5, 11.5),
      heartShape,
      color: pick(['#ffc2d4', '#f5d799', '#ff82ab']),
    });
  }

  function spawnHeartShower(count = 26) {
    for (let i = 0; i < count; i++) {
      particles.push({
        x: rand(0.08 * width, 0.92 * width),
        y: height + rand(10, 110),
        vx: rand(-1.2, 1.2),
        vy: -rand(3.2, 6.4),
        size: rand(7, 15),
        life: 1,
        decay: rand(0.0055, 0.01),
        gravity: -0.01,
        drag: 0.996,
        color: pick(['#ff5e93', '#ff94b8', '#ffc2d4', '#f5d799', '#ff3d7b']),
        shape: 'heart',
      });
    }
  }

  // Cursor / touch stardust trail
  let lastTrailTime = 0;
  function addTrail(clientX, clientY) {
    pointer.tx = clientX / Math.max(width, 1);
    pointer.ty = clientY / Math.max(height, 1);
    const now = performance.now();
    if (now - lastTrailTime < 34) return;
    lastTrailTime = now;
    particles.push({
      x: clientX + rand(-4, 4),
      y: clientY + rand(-4, 4),
      vx: rand(-0.6, 0.6),
      vy: rand(-0.9, -0.2),
      size: rand(1.8, 4.2),
      life: 1,
      decay: rand(0.025, 0.045),
      gravity: 0.01,
      drag: 0.98,
      color: pick(['#ffe7c4', '#ffc2d4', '#ff82ab', '#ffffff']),
      shape: Math.random() < 0.28 ? 'heart' : 'circle',
    });
  }

  window.addEventListener('pointermove', (e) => addTrail(e.clientX, e.clientY), { passive: true });
  window.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, a, .flip-card, .lantern-stage')) return;
    spawnBurst(e.clientX, e.clientY, 10, { speedMin: 0.9, speedMax: 2.8, gravity: 0.03 });
  });

  // Main animation loop
  let lastTime = performance.now();
  let shootTimer = rand(2.5, 5.5);

  function animate(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    // Smooth parallax lerp
    pointer.x += (pointer.tx - pointer.x) * 0.04;
    pointer.y += (pointer.ty - pointer.y) * 0.04;
    const px = (pointer.x - 0.5) * 32;
    const py = (pointer.y - 0.5) * 24;

    ctx.clearRect(0, 0, width, height);

    // 1. Stars
    const t = now * 0.001;
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const twinkle = 0.55 + 0.45 * Math.sin(t * s.twinkleSpeed + s.phase);
      const x = (s.x - px * s.depth + width) % width;
      const y = (s.y - py * s.depth + height) % height;
      ctx.globalAlpha = s.alpha * twinkle;
      ctx.fillStyle = s.hue;
      ctx.beginPath();
      ctx.arc(x, y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Floating bokeh embers
    for (let i = 0; i < embers.length; i++) {
      const e = embers[i];
      e.y += e.vy;
      e.x += e.vx + Math.sin(t * 0.9 + e.phase) * 0.18;
      if (e.y < -20) {
        e.y = height + 20;
        e.x = Math.random() * width;
      }
      ctx.globalAlpha = e.alpha * (0.7 + 0.3 * Math.sin(t + e.phase));
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Shooting stars
    shootTimer -= dt;
    if (shootTimer <= 0) {
      spawnShootingStar();
      shootTimer = rand(3.5, 7.5);
    }

    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const st = shootingStars[i];
      st.x += st.vx;
      st.y += st.vy;
      st.life -= st.decay;
      if (st.life <= 0) {
        shootingStars.splice(i, 1);
        continue;
      }
      const mag = Math.hypot(st.vx, st.vy);
      const tx = st.x - (st.vx / mag) * st.len;
      const ty = st.y - (st.vy / mag) * st.len;
      const grad = ctx.createLinearGradient(st.x, st.y, tx, ty);
      grad.addColorStop(0, `rgba(255, 245, 224, ${st.life})`);
      grad.addColorStop(0.35, `rgba(255, 192, 214, ${st.life * 0.65})`);
      grad.addColorStop(1, 'rgba(255, 192, 214, 0)');
      ctx.globalAlpha = 1;
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }

    // 4. Celebration firework rockets
    if (celebrationMode) {
      autoFireworkTimer -= dt;
      if (autoFireworkTimer <= 0) {
        launchRocket(rand(0.14 * width, 0.86 * width), rand(0.14 * height, 0.45 * height), Math.random() < 0.65);
        autoFireworkTimer = rand(0.75, 1.45);
      }
    }

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.x += (r.tx - r.x) * 0.04;
      r.y += r.vy;
      r.vy *= 0.985;

      // Rocket trail spark
      particles.push({
        x: r.x,
        y: r.y,
        vx: rand(-0.35, 0.35),
        vy: rand(0.5, 1.5),
        size: rand(1.4, 2.4),
        life: 0.7,
        decay: 0.045,
        gravity: 0.02,
        drag: 0.96,
        color: r.color,
        shape: 'circle',
      });

      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff9eb';
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.4, 0, Math.PI * 2);
      ctx.fill();

      if (r.y <= r.ty || r.vy > -1.8) {
        if (r.heartShape) {
          spawnHeartFirework(r.x, r.y, rand(0.95, 1.35));
        } else {
          spawnBurst(r.x, r.y, 44, {
            hearts: Math.random() < 0.5,
            speedMin: 1.5,
            speedMax: 5.8,
            gravity: 0.045,
          });
        }
        rockets.splice(i, 1);
      }
    }

    // 5. Particles (sparkles, bursts, fireworks, hearts)
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.life -= p.decay;

      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      if (p.shape === 'heart') {
        drawHeartPath(p.x, p.y - p.size * 0.5, p.size * 1.15);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.globalAlpha = 1;
    requestAnimationFrame(animate);
  }

  resizeCanvas(true);
  initEmbers();
  window.addEventListener('resize', () => resizeCanvas(false));
  window.addEventListener('orientationchange', () => setTimeout(() => resizeCanvas(true), 200));
  requestAnimationFrame(animate);

  /* =========================================================
     3. CHAPTER 0: STRICT NEW YEAR 2027 MIDNIGHT LOCK & INTRO
     ========================================================= */
  let introOpened = false;
  let isUnlocked = false;
  let midnightCelebrated = false;
  let countdownInterval = null;
  let checkingOpen = false;
  let offlineFallbackChecked = false;
  let domGuardObserver = null;
  let lockingDom = false;
  let lastSyncAttemptMs = 0;

  const pad2 = (n) => String(Math.max(0, Math.floor(n))).padStart(2, '0');
  const lockedNodes = [storySection, hud, chapterNav, celebrationOverlay].filter(Boolean);
  const LOCKED_BTN_LABEL = 'Locked until January 1, 2027 at 12:00 AM IST';

  function lockStoryDOM() {
    if (lockingDom) return;
    lockingDom = true;
    try {
      if (!document.documentElement.classList.contains('before-midnight')) {
        document.documentElement.classList.add('before-midnight');
      }
      if (!document.body.classList.contains('locked')) {
        document.body.classList.add('locked');
      }
      lockedNodes.forEach((el) => {
        if (!el.hidden) el.hidden = true;
        if (!el.hasAttribute('inert')) el.setAttribute('inert', '');
      });
      if (introOverlay) {
        if (introOverlay.hidden) introOverlay.hidden = false;
        if (introOverlay.classList.contains('hidden')) {
          introOverlay.classList.remove('hidden');
        }
        if (introOverlay.classList.contains('opening')) {
          introOverlay.classList.remove('opening');
        }
      }
      if (!openEnvelopeBtn.classList.contains('locked-wait')) {
        openEnvelopeBtn.classList.add('locked-wait');
      }
      if (openEnvelopeBtn.getAttribute('aria-disabled') !== 'true') {
        openEnvelopeBtn.setAttribute('aria-disabled', 'true');
      }
      if (openEnvelopeBtn.getAttribute('aria-label') !== LOCKED_BTN_LABEL) {
        openEnvelopeBtn.setAttribute('aria-label', LOCKED_BTN_LABEL);
      }
    } finally {
      // Discard any self-triggered attribute mutation records so the observer cannot loop
      if (domGuardObserver) domGuardObserver.takeRecords();
      lockingDom = false;
    }
  }

  function unlockStoryDOM() {
    stopDomGuard();
    document.documentElement.classList.remove('before-midnight');
    lockedNodes.forEach((el) => {
      el.hidden = false;
      el.removeAttribute('inert');
    });
  }

  function startDomGuard() {
    if (domGuardObserver || typeof MutationObserver === 'undefined') return;
    domGuardObserver = new MutationObserver(() => {
      if (lockingDom) return;
      if (TimeGuard.isUnlocked() && (TimeGuard.synced || offlineFallbackChecked)) {
        stopDomGuard();
        return;
      }
      lockStoryDOM();
    });
    const config = { attributes: true, attributeFilter: ['class', 'hidden', 'inert'] };
    [document.documentElement, document.body, introOverlay, ...lockedNodes]
      .filter(Boolean)
      .forEach((el) => domGuardObserver.observe(el, config));
  }

  function stopDomGuard() {
    if (domGuardObserver) {
      domGuardObserver.disconnect();
      domGuardObserver = null;
    }
  }

  function applyLockedUI() {
    isUnlocked = false;
    lockStoryDOM();
    startDomGuard();
    if (countdownBox.classList.contains('unlocked')) {
      countdownBox.classList.remove('unlocked');
    }
    if (countdownGrid.hidden) countdownGrid.hidden = false;
    const eyebrowText = 'A midnight surprise · January 1, 2027';
    const labelText = 'Unlocks at 12:00 AM IST · January 1, 2027';
    const ctaText = 'Waiting for 12:00 AM…';
    if (introEyebrow.textContent !== eyebrowText) introEyebrow.textContent = eyebrowText;
    if (countdownLabel.textContent !== labelText) countdownLabel.textContent = labelText;
    if (introCtaText.textContent !== ctaText) introCtaText.textContent = ctaText;
  }

  function applyUnlockUI(justHitMidnight = false) {
    if (!TimeGuard.isUnlocked() || (!TimeGuard.synced && !offlineFallbackChecked)) {
      applyLockedUI();
      return;
    }
    isUnlocked = true;
    clearInterval(countdownInterval);
    countdownInterval = null;
    countdownBox.classList.add('unlocked');
    countdownGrid.hidden = true;
    openEnvelopeBtn.classList.remove('locked-wait');
    openEnvelopeBtn.removeAttribute('aria-disabled');
    openEnvelopeBtn.setAttribute('aria-label', 'Open your sealed letter');
    introEyebrow.textContent = DISPLAY_DATE;
    countdownLabel.textContent = '✦ Happy New Year 2027, Chiku! ✦';
    introCtaText.textContent = 'Tap the wax seal to open';

    if (justHitMidnight && !midnightCelebrated) {
      midnightCelebrated = true;
      MusicBox.celebrationChord();
      spawnHeartFirework(width * 0.5, height * 0.25, 1.3);
      setTimeout(() => spawnHeartFirework(width * 0.22, height * 0.34, 1.05), 320);
      setTimeout(() => spawnHeartFirework(width * 0.78, height * 0.34, 1.05), 620);
      showToast('Happy New Year 2027, Ahana (Chiku)! Your letter is unlocked ♥');
    }
  }

  function updateCountdown() {
    const diff = TARGET_TIME - TimeGuard.now();
    if (diff <= 0) {
      if (TimeGuard.synced || offlineFallbackChecked) {
        applyUnlockUI(!isUnlocked);
      } else {
        // Keep strictly locked while verifying real UTC time (stops fast-forwarded OS clock)
        countdownLabel.textContent = 'Verifying midnight time…';
        introCtaText.textContent = 'Checking 12:00 AM IST…';
        TimeGuard.ensureSynced().then((ok) => {
          if (ok) {
            if (TimeGuard.isUnlocked()) {
              applyUnlockUI(true);
            } else {
              applyLockedUI();
              if (!countdownInterval) countdownInterval = setInterval(updateCountdown, 1000);
              updateCountdown();
            }
          } else {
            offlineFallbackChecked = true;
            if (TimeGuard.isUnlocked()) {
              applyUnlockUI(true);
            } else {
              applyLockedUI();
            }
          }
        });
      }
      return;
    }

    if (isUnlocked) {
      applyLockedUI();
    }

    const totalSec = Math.floor(diff / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;

    if (days > 0) {
      cdDaysWrap.hidden = false;
      cdDaysSep.hidden = false;
      cdDays.textContent = pad2(days);
    } else {
      cdDaysWrap.hidden = true;
      cdDaysSep.hidden = true;
    }
    cdHours.textContent = pad2(hours);
    cdMins.textContent = pad2(mins);
    cdSecs.textContent = pad2(secs);
  }

  // Always start strictly locked, then sync with trusted UTC time
  applyLockedUI();
  updateCountdown();
  if (!countdownInterval) countdownInterval = setInterval(updateCountdown, 1000);

  function recheckNetworkTime(force = false) {
    const nowPerf = performance.now();
    if (!force && TimeGuard.synced && nowPerf - lastSyncAttemptMs < 15000) {
      updateCountdown();
      return;
    }
    lastSyncAttemptMs = nowPerf;
    TimeGuard.ensureSynced().then((ok) => {
      if (ok && !TimeGuard.isUnlocked() && isUnlocked) {
        applyLockedUI();
      }
      if (!countdownInterval && !TimeGuard.isUnlocked()) {
        countdownInterval = setInterval(updateCountdown, 1000);
      }
      updateCountdown();
    });
  }

  recheckNetworkTime(true);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') recheckNetworkTime(true);
  });
  window.addEventListener('pageshow', () => recheckNetworkTime(false));
  window.addEventListener('focus', () => recheckNetworkTime(false));

  async function openEnvelope() {
    if (introOpened || checkingOpen) return;

    // Wait for trusted time verification before allowing unlock if not synced yet
    if (!TimeGuard.synced && !offlineFallbackChecked && TimeGuard.isUnlocked()) {
      checkingOpen = true;
      introCtaText.textContent = 'Checking midnight clock…';
      const ok = await TimeGuard.ensureSynced();
      if (!ok) offlineFallbackChecked = true;
      checkingOpen = false;
      updateCountdown();
    }

    if (!TimeGuard.isUnlocked() || (!TimeGuard.synced && !offlineFallbackChecked)) {
      lockStoryDOM();
      showToast('Shhh… it cannot be opened before 12:00 AM IST on Jan 1, 2027! ✦');
      const rect = openEnvelopeBtn.getBoundingClientRect();
      spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 12, {
        colors: ['#f5d799', '#ffc2d4'],
        hearts: false,
        speedMin: 0.9,
        speedMax: 2.6,
        gravity: 0.03,
      });
      return;
    }

    introOpened = true;
    applyUnlockUI(false);

    const rect = openEnvelopeBtn.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    introOverlay.classList.add('opening');
    MusicBox.start();
    MusicBox.chime(659.25);

    // Burst of glowing sparkles and tiny hearts from the wax seal
    spawnBurst(cx, cy, 42, { speedMin: 2.2, speedMax: 7.2, gravity: 0.05 });

    setTimeout(() => {
      unlockStoryDOM();
      introOverlay.classList.add('hidden');
      document.body.classList.remove('locked');
      hud.classList.add('visible');
      chapterNav.classList.add('visible');
      heroSection.classList.add('constellation-active');
      // Ensure hero elements animate cleanly
      $$('.hero-section .reveal').forEach((el) => el.classList.add('in-view'));
      spawnHeartFirework(width * 0.5, height * 0.28, 0.9);
    }, 1050);
  }

  openEnvelopeBtn.addEventListener('click', openEnvelope);

  /* =========================================================
     4. SCROLL REVEAL & CHAPTER NAVIGATION
     ========================================================= */
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
        }
      });
    },
    { threshold: 0.16, rootMargin: '0px 0px -40px 0px' }
  );

  $$('.reveal').forEach((el) => revealObserver.observe(el));

  const sections = $$('main .section');
  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        chapterDots.forEach((dot) => {
          dot.classList.toggle('active', dot.dataset.target === id);
        });
      });
    },
    { threshold: 0.45 }
  );

  sections.forEach((sec) => navObserver.observe(sec));

  chapterDots.forEach((dot) => {
    dot.addEventListener('click', () => {
      const target = document.getElementById(dot.dataset.target);
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    });
  });

  /* =========================================================
     5. CHAPTER 2: 3D TILT & FLIP CARDS
     ========================================================= */
  const flippedSet = new Set();

  function updateStarProgress() {
    const count = flippedSet.size;
    progressFill.style.width = `${(count / flipCards.length) * 100}%`;
    progressText.textContent = `${count} / ${flipCards.length} stars lit`;
    if (count === flipCards.length) {
      showToast('Every star is lit for you, Chiku! Scroll down for your letter ♥');
    }
  }

  flipCards.forEach((card) => {
    const inner = $('.flip-card-inner', card);

    // Interactive 3D hover tilt on fine pointer devices
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || card.classList.contains('flipped')) return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      const rotY = (px - 0.5) * 16;
      const rotX = -(py - 0.5) * 14;
      inner.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg)`;
      card.style.setProperty('--mx', `${px * 100}%`);
      card.style.setProperty('--my', `${py * 100}%`);
    });

    card.addEventListener('pointerleave', () => {
      if (!card.classList.contains('flipped')) {
        inner.style.transform = '';
      }
    });

    const toggleFlip = () => {
      const isFlipped = card.classList.toggle('flipped');
      inner.style.transform = '';
      card.setAttribute('aria-pressed', String(isFlipped));

      if (isFlipped) {
        const rect = card.getBoundingClientRect();
        spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 16, {
          speedMin: 1.2,
          speedMax: 3.8,
          gravity: 0.04,
        });
        MusicBox.chime(523.25 + flippedSet.size * 55);
        if (!flippedSet.has(card.dataset.card)) {
          flippedSet.add(card.dataset.card);
          updateStarProgress();
        }
      }
    };

    card.addEventListener('click', toggleFlip);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleFlip();
      }
    });
  });

  /* =========================================================
     6. CHAPTER 3: BENGALI TYPEWRITER LETTER
     Respectful, warm, genuine tone for Jan 1, 2027 Midnight
     Uses Intl.Segmenter so Bengali যুক্তাক্ষর / কার-চিহ্ন stay intact
     ========================================================= */
  const letterParagraphs = [
    'হ্যালো অহনা (চিকু),',
    'প্রথমেই — শুভ নববর্ষ ২০২৭! ঘড়ির কাঁটায় ঠিক রাত ১২টা, নতুন বছরের প্রথম মুহূর্ত। ভাবলাম এই সময়টা একটু আলাদাভাবে শুরু করি, তাই এই ছোট্ট ওয়েবসাইটটা শুধু তোমার জন্যই বানালাম।',
    'সত্যি বলতে কী, গত কয়েকদিন ধরে তোমার সাথে কথা বলতে গিয়ে একটা জিনিস খুব টের পেয়েছি — তোমার একটা মেসেজ, আমাদের ছোট ছোট খুনসুটি আর তোমার হাসির গল্পগুলো কখন যে আমার দিনের সবচেয়ে ভালো সময় হয়ে গেছে, বুঝতেই পারিনি।',
    'আমি কোনো বড় প্রতিশ্রুতি দিয়ে তোমাকে চাপ দিতে চাই না। শুধু মন থেকে এটুকুই চাই — নতুন এই বছরে আমরা একে অপরকে আরেকটু ভালো করে জানি, একসাথে আরও অনেক হাসি আর আড্ডা জমাই।',
    'একভাবে বললে হয়তো সাধারণ লাগতো — তাই নিচে তোমার জন্য ৭টা আলাদা আলাদাভাবে একটা ছোট্ট প্রশ্ন রেখেছি। পড়ে দেখো তো, কোনটা শুনে তোমার মুখে সবচেয়ে সুন্দর হাসিটা আসে!',
  ];

  function splitGraphemes(text) {
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      const seg = new Intl.Segmenter('bn', { granularity: 'grapheme' });
      return Array.from(seg.segment(text), (s) => s.segment);
    }
    // Fallback: keep combining Bengali vowel signs & virama attached
    return text.match(/[\u0980-\u09FF](?:\u09CD[\u0980-\u09FF]|[\u09BE-\u09CC\u09D7\u0981-\u0983])*|./gu) || Array.from(text);
  }

  const letterGraphemes = letterParagraphs.map(splitGraphemes);

  let letterStarted = false;
  let letterDone = false;
  let typeTimer = null;

  function renderFullLetter() {
    clearTimeout(typeTimer);
    letterStarted = true;
    letterDone = true;
    letterObserver.disconnect();
    letterBody.innerHTML = '';
    letterParagraphs.forEach((text) => {
      const p = document.createElement('p');
      p.textContent = text;
      letterBody.appendChild(p);
    });
    letterSignature.classList.add('visible');
    letterSkipBtn.classList.add('done');
  }

  function startTypewriter() {
    if (letterStarted || letterDone) return;
    letterStarted = true;
    letterBody.innerHTML = '';

    let pIdx = 0;
    let cIdx = 0;
    let currentP = document.createElement('p');
    const cursor = document.createElement('span');
    cursor.className = 'letter-cursor';
    letterBody.appendChild(currentP);
    currentP.appendChild(cursor);

    function step() {
      if (letterDone) return;
      const units = letterGraphemes[pIdx];
      if (cIdx < units.length) {
        const ch = units[cIdx];
        cursor.before(ch);
        cIdx += 1;
        let delay = 32;
        if (ch === '।' || ch === '.' || ch === '…') delay = 260;
        else if (ch === ',') delay = 120;
        else if (ch === '—') delay = 180;
        typeTimer = setTimeout(step, delay);
      } else {
        pIdx += 1;
        cIdx = 0;
        if (pIdx < letterGraphemes.length) {
          currentP = document.createElement('p');
          letterBody.appendChild(currentP);
          currentP.appendChild(cursor);
          typeTimer = setTimeout(step, 380);
        } else {
          letterDone = true;
          cursor.remove();
          letterSignature.classList.add('visible');
          letterSkipBtn.classList.add('done');
        }
      }
    }

    step();
  }

  letterSkipBtn.addEventListener('click', renderFullLetter);

  const letterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          startTypewriter();
          letterObserver.disconnect();
        }
      });
    },
    { threshold: 0.25 }
  );
  letterObserver.observe($('#letter'));

  /* =========================================================
     6B. CHAPTER 3B: ৭টা আলাদা উপায়ে অহনাকে বলা (ALL BENGALI)
     Interactive deck with swipe, pills, animations & favorite picker
     ========================================================= */
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  const toBnNum = (n) => String(n).replace(/\d/g, (d) => bnDigits[Number(d)]);

  const sevenWays = [
    {
      short: 'কবিতা',
      emoji: '🌹',
      tag: 'উপায় ০১ · কবিতার ছন্দে',
      heading: 'কবিতার ছন্দে',
      mode: 'bn',
      glow: 'rgba(255, 107, 154, 0.28)',
      border: 'rgba(255, 175, 200, 0.45)',
      text: '“শহরের এত কোলাহলের মাঝে তোমার কথাগুলো যেন শান্ত একটা গান… নতুন বছরের এই প্রথম প্রহরে, অহনা, তুমি কি আমার প্রিয় মানুষ হবে?”',
      note: 'একটু পুরোনো দিনের মতো মিষ্টি বাংলা কবিতায় বললাম।',
    },
    {
      short: 'সিনেমা',
      emoji: '🎬',
      tag: 'উপায় ০২ · সিনেমার মতো',
      heading: 'সিনেমার মতো',
      mode: 'bn',
      glow: 'rgba(245, 200, 125, 0.26)',
      border: 'rgba(245, 215, 153, 0.48)',
      text: '“২০২৭ সালটা যদি একটা সিনেমা হতো, তাহলে তুমি আছো এমন একটা দৃশ্যও আমি স্কিপ করতে চাইতাম না। চিকু, এই বছরের গল্পে আমার সবচেয়ে প্রিয় চরিত্র হবে কি?”',
      note: 'বৃষ্টিতে স্লো-মোশন দরকার নেই — শুধু সুন্দর একটা গল্প হলেই হলো!',
    },
    {
      short: 'কফি',
      emoji: '☕',
      tag: 'উপায় ০৩ · কফি আর আড্ডা',
      heading: 'এক কাপ কফি আর আড্ডা',
      mode: 'bn',
      glow: 'rgba(235, 168, 120, 0.25)',
      border: 'rgba(245, 205, 160, 0.45)',
      text: '“কোনো ভারী কথা না — একদম সহজ একটা প্রশ্ন: একদিন বিকেলে আমার সাথে এক কাপ কফি, অনেকটা আড্ডা আর হাসাহাসি করবে?”',
      note: 'কফি (বা চা!) একদম আমার তরফ থেকে।',
    },
    {
      short: 'তারা',
      emoji: '✨',
      tag: 'উপায় ০৪ · তারার ভাষায়',
      heading: 'তারার ভাষায়',
      mode: 'bn',
      glow: 'rgba(178, 140, 255, 0.28)',
      border: 'rgba(205, 180, 255, 0.46)',
      text: '“আকাশের তারার আলো পৃথিবীতে পৌঁছাতে লাখ লাখ বছর লাগে — অথচ তোমার একটা মেসেজ আমার পুরো দিনটা আলোকিত করতে মাত্র এক সেকেন্ড নেয়। ২০২৭-এ তোমার হাসির একটা ছোট্ট কারণ হতে পারি কি?”',
      note: 'একটু ফিল্মি শোনাচ্ছে? হয়তো — কিন্তু কথাটা একদম সত্যি।',
    },
    {
      short: 'ভ্রমণ',
      emoji: '✈️',
      tag: 'উপায় ০৫ · একসাথে ভ্রমণ',
      heading: 'একসাথে ঘোরাঘুরি',
      mode: 'bn',
      glow: 'rgba(110, 215, 255, 0.26)',
      border: 'rgba(145, 224, 255, 0.46)',
      text: '“কোনো পাহাড়ের সূর্যোদয়, সমুদ্রের ধারে হাওয়া, কিংবা শহরের অচেনা কোনো রাস্তা — চিকু, নতুন বছরে আমার সবচেয়ে পছন্দের ঘোরার সঙ্গী হবে কি?”',
      note: 'ব্যাগ গুছিয়ে নিও — গল্প আর ছবি জমানোর দায়িত্ব আমাদের!',
    },
    {
      short: 'খুনসুটি',
      emoji: '😊',
      tag: 'উপায় ০৬ · মিষ্টি খুনসুটি',
      heading: 'মিষ্টি খুনসুটি',
      mode: 'bn',
      glow: 'rgba(255, 142, 180, 0.28)',
      border: 'rgba(255, 194, 212, 0.5)',
      text: '“একটা সত্যি কথা বলবো? তোমার সাথে কথা না বললে দিনটাই কেমন অসম্পূর্ণ লাগে… তো, শুধু ‘কথা বলা’ থেকে আরেকটু স্পেশাল কিছু ট্রাই করা যায় কি?”',
      note: 'সত্যি করে বলো তো — এইটা পড়ে একটু হলেও হাসি পেলো তো?',
    },
    {
      short: 'মন থেকে',
      emoji: '💌',
      tag: 'উপায় ০৭ · একদম মন থেকে',
      heading: 'একদম মন থেকে',
      mode: 'bn',
      glow: 'rgba(255, 198, 128, 0.28)',
      border: 'rgba(255, 222, 168, 0.52)',
      text: '“কোনো নাটক না, কোনো বাড়াবাড়ি না — শুধু মন থেকে বলছি, অহনা: আমি তোমাকে খুব পছন্দ করি। নতুন বছরটা কি আমার সাথে একটু স্পেশালভাবে শুরু করবে?”',
      note: 'সবচেয়ে সহজ কথা — আর সবচেয়ে খাঁটি।',
    },
  ];

  const waysPills = $('#ways-pills');
  const waysStage = $('#ways-stage');
  const waysCard = $('#ways-card');
  const waysCounter = $('#ways-counter');
  const waysEmoji = $('#ways-emoji');
  const waysTag = $('#ways-tag');
  const waysHeading = $('#ways-heading');
  const waysText = $('#ways-text');
  const waysNote = $('#ways-note');
  const wayFavBtn = $('#way-fav-btn');
  const wayFavIcon = $('#way-fav-icon');
  const wayFavLabel = $('#way-fav-label');
  const waysPrev = $('#ways-prev');
  const waysNext = $('#ways-next');
  const waysProgressFill = $('#ways-progress-fill');
  const waysFavSummary = $('#ways-fav-summary');
  const celeFavWay = $('#cele-fav-way');

  let currentWay = 0;
  let favoriteWayIdx = null;
  let waySwitchTimer = null;

  function buildWayPills() {
    if (!waysPills) return;
    waysPills.innerHTML = '';
    sevenWays.forEach((w, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'way-pill bn-text';
      btn.setAttribute('role', 'tab');
      btn.textContent = `${toBnNum(idx + 1)}. ${w.short}`;
      btn.addEventListener('click', () => goToWay(idx));
      waysPills.appendChild(btn);
    });
  }

  function updateWayPills() {
    if (!waysPills) return;
    $$('.way-pill', waysPills).forEach((pill, i) => {
      const isAct = i === currentWay;
      pill.classList.toggle('active', isAct);
      pill.classList.toggle('favorited', i === favoriteWayIdx);
      pill.setAttribute('aria-selected', String(isAct));
    });
    const isFav = favoriteWayIdx === currentWay;
    wayFavBtn.classList.toggle('active', isFav);
    wayFavIcon.textContent = isFav ? '♥' : '♡';
    wayFavLabel.textContent = isFav ? 'Saved as my favorite!' : 'This one made me smile';
    if (favoriteWayIdx !== null) {
      const fw = sevenWays[favoriteWayIdx];
      waysFavSummary.textContent = `♥ তোমার প্রিয় উপায়: ${toBnNum(favoriteWayIdx + 1)} — ${fw.short} (${fw.emoji})`;
    } else {
      waysFavSummary.textContent = 'সব ৭টা দেখতে ডানে-বামে সোয়াইপ করো বা তীর চিহ্নে ট্যাপ করো ✦';
    }
  }

  function renderWay(idx) {
    const w = sevenWays[idx];
    waysCard.style.setProperty('--way-glow', w.glow);
    waysCard.style.setProperty('--way-border', w.border);
    waysCounter.textContent = `উপায় ০${toBnNum(idx + 1)} / ০৭`;
    waysEmoji.textContent = w.emoji;
    waysTag.textContent = w.tag;
    waysHeading.textContent = w.heading;
    waysNote.textContent = w.note;

    waysText.className = 'ways-text bn-text';
    waysText.textContent = w.text;

    waysProgressFill.style.width = `${((idx + 1) / sevenWays.length) * 100}%`;
    updateWayPills();
  }

  function goToWay(idx) {
    const nextIdx = (idx + sevenWays.length) % sevenWays.length;
    if (nextIdx === currentWay) return;
    currentWay = nextIdx;
    clearTimeout(waySwitchTimer);
    waysCard.classList.add('switching');
    MusicBox.chime(480 + nextIdx * 36);
    waySwitchTimer = setTimeout(() => {
      renderWay(currentWay);
      waysCard.classList.remove('switching');
    }, 200);
  }

  if (waysPills) {
    buildWayPills();
    renderWay(0);

    waysPrev.addEventListener('click', () => goToWay(currentWay - 1));
    waysNext.addEventListener('click', () => goToWay(currentWay + 1));

    wayFavBtn.addEventListener('click', () => {
      favoriteWayIdx = currentWay;
      updateWayPills();
      const rect = wayFavBtn.getBoundingClientRect();
      spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 18, {
        speedMin: 1.2,
        speedMax: 4.0,
        gravity: 0.04,
      });
      MusicBox.chime(698.46);
      showToast(`মনে রাখলাম! “${sevenWays[currentWay].short}” তোমার প্রিয় উপায় ♥`);
    });

    // Mobile touch swipe support
    let touchStartX = 0;
    let touchStartY = 0;
    waysStage.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].clientX;
      touchStartY = e.changedTouches[0].clientY;
    }, { passive: true });
    waysStage.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        if (dx < 0) goToWay(currentWay + 1);
        else goToWay(currentWay - 1);
      }
    }, { passive: true });
  }

  /* =========================================================
     7. CHAPTER 4: INTERACTIVE SKY LANTERNS
     ========================================================= */
  const wishes = [
    'Great Conversations',
    'More Laughs Together',
    'Coffee & Adda',
    'Happy 2027',
    'Good Vibes Only',
    'New Memories',
    'Evening Walks',
    'Smiles Every Day',
    'Best Plot Twist',
    'Something Special',
  ];
  let lanternCount = 0;
  let lanternWelcomed = false;

  function releaseLantern(xPercent = null) {
    const stageRect = lanternStage.getBoundingClientRect();
    const x = xPercent !== null ? xPercent : rand(10, 88);
    const wish = wishes[lanternCount % wishes.length];
    lanternCount += 1;
    lanternCountEl.textContent = `${lanternCount} released`;

    const el = document.createElement('div');
    el.className = 'sky-lantern';
    el.style.left = `${x}%`;
    el.style.setProperty('--sway', `${rand(-28, 28).toFixed(0)}px`);
    el.style.setProperty('--dur', `${rand(7.5, 10.5).toFixed(1)}s`);
    el.innerHTML = `<div class="lantern-body"></div><span class="lantern-tag">${wish}</span>`;
    lanternStage.appendChild(el);

    if (lanternCount >= 3) {
      lanternPrompt.style.opacity = '0.55';
    }

    // Subtle chime and tiny glow burst
    const bx = stageRect.left + (stageRect.width * x) / 100;
    const by = stageRect.bottom - 35;
    spawnBurst(bx, by, 6, {
      colors: ['#ffd98e', '#fff4d4', '#ff9eb9'],
      hearts: false,
      speedMin: 0.7,
      speedMax: 2.0,
      gravity: -0.02,
    });

    el.addEventListener('animationend', () => el.remove());
  }

  lanternStage.addEventListener('pointerdown', (e) => {
    const r = lanternStage.getBoundingClientRect();
    const pct = Math.max(8, Math.min(88, ((e.clientX - r.left) / r.width) * 100));
    releaseLantern(pct);
    MusicBox.chime(rand(520, 740));
  });

  lanternStage.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      releaseLantern();
      MusicBox.chime(rand(520, 740));
    }
  });

  const lanternObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !lanternWelcomed) {
          lanternWelcomed = true;
          releaseLantern(24);
          setTimeout(() => releaseLantern(72), 900);
          lanternObserver.disconnect();
        }
      });
    },
    { threshold: 0.3 }
  );
  lanternObserver.observe(lanternSection);

  /* =========================================================
     8. CHAPTER 5: GRAND PROPOSAL & PLAYFUL "NO" BUTTON
     ========================================================= */
  const proposalObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          proposalSection.classList.add('box-open');
          proposalObserver.disconnect();
        }
      });
    },
    { threshold: 0.35 }
  );
  proposalObserver.observe(proposalSection);

  const noCaptions = [
    'Wait… did you see all 7 ways? 😊',
    'Coffee & adda is on me though! ☕',
    'At least pick your favorite way first!',
    'Give 2027 a fun plot twist? ✨',
    'Nice try, that button is shy!',
    'Okay, pretty please, Chiku? 🥺',
  ];
  let noAttempts = 0;

  function dodgeNoButton(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const arenaRect = proposalArena.getBoundingClientRect();
    const btnRect = noBtn.getBoundingClientRect();
    const yesRect = yesBtn.getBoundingClientRect();

    if (!noBtn.classList.contains('escaping')) {
      noBtn.classList.add('escaping');
    }

    const maxX = Math.max(8, arenaRect.width - btnRect.width - 8);
    const maxY = Math.max(8, arenaRect.height - btnRect.height - 8);

    // Choose a random spot away from the Yes button so it never overlaps on mobile or desktop
    let nextX = 0;
    let nextY = 0;
    const yesLeft = yesRect.left - arenaRect.left;
    const yesRight = yesLeft + yesRect.width;
    const yesTop = yesRect.top - arenaRect.top;
    const yesBottom = yesTop + yesRect.height;
    const yesCx = yesLeft + yesRect.width / 2;
    const yesCy = yesTop + yesRect.height / 2;
    let bestScore = -1;
    let bestX = maxX / 2;
    let bestY = maxY;

    for (let attempt = 0; attempt < 22; attempt++) {
      const cx = rand(8, maxX);
      const cy = rand(8, maxY);
      const overlapsYes =
        cx + btnRect.width + 8 > yesLeft &&
        cx - 8 < yesRight &&
        cy + btnRect.height + 8 > yesTop &&
        cy - 8 < yesBottom;
      const dist = Math.hypot(cx + btnRect.width / 2 - yesCx, cy + btnRect.height / 2 - yesCy);
      if (!overlapsYes && dist > bestScore) {
        bestScore = dist;
        bestX = cx;
        bestY = cy;
      }
      if (!overlapsYes && dist > 105) {
        nextX = cx;
        nextY = cy;
        break;
      }
      nextX = bestX;
      nextY = bestY;
    }

    noBtn.style.left = `${nextX}px`;
    noBtn.style.top = `${nextY}px`;
    const scale = Math.max(0.76, 1 - noAttempts * 0.045);
    noBtn.style.transform = `scale(${scale})`;

    // Gently grow Yes button (slightly capped on narrow phones so it never overflows)
    const maxYesScale = arenaRect.width < 360 ? 1.09 : 1.18;
    const yesScale = Math.min(maxYesScale, 1 + noAttempts * 0.03);
    yesBtn.style.transform = `scale(${yesScale})`;

    playfulMsg.textContent = noCaptions[noAttempts % noCaptions.length];
    noAttempts += 1;
  }

  noBtn.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') dodgeNoButton(e);
  });
  noBtn.addEventListener('pointerdown', dodgeNoButton);
  noBtn.addEventListener('click', dodgeNoButton);

  // THE BIG YES!
  yesBtn.addEventListener('click', () => {
    if (!TimeGuard.isUnlocked()) return;
    celebrationMode = true;
    document.body.classList.add('locked');
    if (celeFavWay) {
      if (favoriteWayIdx !== null) {
        const fw = sevenWays[favoriteWayIdx];
        celeFavWay.hidden = false;
        celeFavWay.className = 'cele-fav-way bn-text';
        celeFavWay.textContent = `তোমার প্রিয় উপায়: ${toBnNum(favoriteWayIdx + 1)} · ${fw.short} ${fw.emoji}`;
      } else {
        celeFavWay.hidden = true;
      }
    }
    celebrationOverlay.classList.add('active');
    MusicBox.celebrationChord();
    if (!MusicBox.playing) MusicBox.start();

    // Triple heart firework volley + floating hearts
    spawnHeartFirework(width * 0.5, height * 0.28, 1.4);
    setTimeout(() => spawnHeartFirework(width * 0.24, height * 0.34, 1.15), 320);
    setTimeout(() => spawnHeartFirework(width * 0.76, height * 0.34, 1.15), 620);
    spawnHeartShower(32);
  });

  /* =========================================================
     9. CHAPTER 6: CELEBRATION ACTIONS & KEEPSAKE PNG
     ========================================================= */
  fireworksBtn.addEventListener('click', () => {
    spawnHeartFirework(rand(0.2 * width, 0.8 * width), rand(0.18 * height, 0.42 * height), rand(1.1, 1.45));
    setTimeout(() => launchRocket(rand(0.25 * width, 0.75 * width), rand(0.16 * height, 0.36 * height), true), 260);
    MusicBox.chime(783.99);
  });

  heartsBtn.addEventListener('click', () => {
    spawnHeartShower(28);
    MusicBox.chime(659.25);
    showToast('Sending the warmest hug to Ahana (Chiku) ♥');
  });

  function downloadKeepsakePNG() {
    const W = 1200;
    const H = 750;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');

    // Deep romantic midnight gradient
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#090414');
    bg.addColorStop(0.5, '#1d092b');
    bg.addColorStop(1, '#2a0d2a');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // Warm rose & gold radial aura
    const aura1 = g.createRadialGradient(W * 0.5, H * 0.42, 40, W * 0.5, H * 0.42, 520);
    aura1.addColorStop(0, 'rgba(255, 107, 154, 0.28)');
    aura1.addColorStop(0.55, 'rgba(245, 215, 153, 0.08)');
    aura1.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = aura1;
    g.fillRect(0, 0, W, H);

    // Twinkling stars
    for (let i = 0; i < 160; i++) {
      g.fillStyle = pick(['rgba(255,255,255,0.75)', 'rgba(245,215,153,0.7)', 'rgba(255,194,212,0.7)']);
      g.beginPath();
      g.arc(rand(20, W - 20), rand(20, H - 20), rand(0.8, 2.3), 0, Math.PI * 2);
      g.fill();
    }

    // Luxury double gold border
    g.strokeStyle = 'rgba(245, 215, 153, 0.65)';
    g.lineWidth = 2.5;
    g.strokeRect(36, 36, W - 72, H - 72);
    g.strokeStyle = 'rgba(255, 194, 212, 0.35)';
    g.lineWidth = 1;
    g.strokeRect(50, 50, W - 100, H - 100);

    // Delicate top heart emblem
    g.fillStyle = '#ff87b2';
    g.font = '44px serif';
    g.textAlign = 'center';
    g.fillText('♥', W / 2, 132);

    // Eyebrow
    g.fillStyle = '#f5d799';
    g.font = '500 18px "Plus Jakarta Sans", sans-serif';
    g.fillText('HAPPY NEW YEAR 2027 · A NEW CHAPTER', W / 2, 185);

    // Headline
    const titleGrad = g.createLinearGradient(W * 0.25, 0, W * 0.75, 0);
    titleGrad.addColorStop(0, '#fff4dc');
    titleGrad.addColorStop(0.5, '#ffc2d4');
    titleGrad.addColorStop(1, '#f5d799');
    g.fillStyle = titleGrad;
    g.font = 'italic 600 96px "Cormorant Garamond", Georgia, serif';
    g.fillText('She Said Yes!', W / 2, 305);

    // Name
    g.fillStyle = '#fff7f2';
    g.font = '500 56px "Cormorant Garamond", Georgia, serif';
    g.fillText('Ahana Biswas (Chiku)', W / 2, 398);

    // Divider line
    g.strokeStyle = 'rgba(245, 215, 153, 0.45)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(W / 2 - 180, 438);
    g.lineTo(W / 2 + 180, 438);
    g.stroke();

    // Poetic quote (Bengali)
    g.fillStyle = 'rgba(255, 240, 245, 0.9)';
    g.font = '500 28px "Noto Serif Bengali", "Nirmala UI", Georgia, serif';
    g.fillText('“কথার মাঝে ভালোলাগাটা কবে যে এতটা বেড়ে গেল, বুঝতেই পারিনি।”', W / 2, 498);

    g.font = '500 22px "Noto Serif Bengali", "Nirmala UI", Georgia, serif';
    g.fillStyle = 'rgba(255, 224, 236, 0.78)';
    const subLine = favoriteWayIdx !== null
      ? `প্রিয় উপায়: ${sevenWays[favoriteWayIdx].short}  ·  সুন্দর কথাবার্তা আর ২০২৭-এর নতুন শুরু।`
      : '৭টা আলাদা উপায়ে বলা · সুন্দর কথাবার্তা আর ২০২৭-এর নতুন শুরু।';
    g.fillText(subLine, W / 2, 558);

    // Date pill text
    g.fillStyle = '#f5d799';
    g.font = '500 20px "Plus Jakarta Sans", sans-serif';
    g.fillText(`✦  ${DISPLAY_DATE}  ✦`, W / 2, 646);

    try {
      const link = document.createElement('a');
      link.download = 'For-Ahana-Biswas-Chiku-Keepsake.png';
      link.href = c.toDataURL('image/png');
      link.click();
      showToast('Keepsake card saved! ♥');
    } catch {
      showToast('Could not download keepsake in this browser.');
    }
  }

  keepsakeBtn.addEventListener('click', downloadKeepsakePNG);

  replayBtn.addEventListener('click', () => {
    celebrationMode = false;
    celebrationOverlay.classList.remove('active');
    introOpened = false;
    introOverlay.classList.remove('opening', 'hidden');
    hud.classList.remove('visible');
    chapterNav.classList.remove('visible');
    heroSection.classList.remove('constellation-active');
    document.body.classList.add('locked');

    // Reset No button & playful state
    noAttempts = 0;
    noBtn.classList.remove('escaping');
    noBtn.style.left = '';
    noBtn.style.top = '';
    noBtn.style.transform = '';
    yesBtn.style.transform = '';
    playfulMsg.textContent = '';

    window.scrollTo({ top: 0, behavior: 'auto' });
  });
})();
