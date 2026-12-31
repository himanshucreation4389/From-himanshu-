/* =========================================================
   A Little Surprise — handmade by Himanshu
   Vanilla JavaScript. The visitor's name lives only in memory:
   no storage, no network requests, no analytics.
   ========================================================= */
(() => {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rand = (min, max) => Math.random() * (max - min) + min;
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const COLORS = ['#f3d9a4', '#ff7eb6', '#b9a2ff', '#fff6e9', '#ffc46b'];

  let visitor = '';

  /* ---------- Canvas setup ---------- */
  const sky = $('#sky');
  const fx = $('#fx');
  const skyCtx = sky.getContext('2d');
  const fxCtx = fx.getContext('2d');
  let W = 0;
  let H = 0;

  function sizeCanvas(canvas, ctx, width, height) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /** Draws a heart centred at (x, y). */
  function heart(ctx, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.75);
    ctx.bezierCurveTo(x - s * 1.4, y - s * 0.15, x - s * 0.65, y - s * 1.1, x, y - s * 0.35);
    ctx.bezierCurveTo(x + s * 0.65, y - s * 1.1, x + s * 1.4, y - s * 0.15, x, y + s * 0.75);
    ctx.fill();
  }

  /* ---------- Background sky ---------- */
  let stars = [];
  let motes = [];
  let hearts = [];

  function buildSky() {
    W = window.innerWidth;
    H = window.innerHeight;
    sizeCanvas(sky, skyCtx, W, H);
    sizeCanvas(fx, fxCtx, W, H);
    const count = Math.min(220, Math.round((W * H) / 6000));
    stars = Array.from({ length: count }, () => ({
      x: rand(0, W), y: rand(0, H), r: rand(0.4, 1.6), p: rand(0, 6.28), s: rand(0.0006, 0.0022)
    }));
    motes = Array.from({ length: Math.round(count / 6) }, () => ({
      x: rand(0, W), y: rand(0, H), r: rand(1.5, 3.5), v: rand(0.08, 0.3), c: pick(COLORS), p: rand(0, 6.28)
    }));
    hearts = Array.from({ length: W < 600 ? 9 : 18 }, () => ({
      x: rand(0, W), y: rand(0, H), s: rand(5, 11), v: rand(0.2, 0.55), p: rand(0, 6.28)
    }));
  }

  function drawSky(t) {
    skyCtx.clearRect(0, 0, W, H);

    // Twinkling stars
    skyCtx.fillStyle = '#fff6e9';
    for (const s of stars) {
      skyCtx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * s.s + s.p));
      skyCtx.beginPath();
      skyCtx.arc(s.x, s.y, s.r, 0, 6.28);
      skyCtx.fill();
    }

    // Glowing particles (a soft ring stands in for costly blur)
    for (const m of motes) {
      m.y -= m.v;
      if (m.y < -10) { m.y = H + 10; m.x = rand(0, W); }
      const x = m.x + Math.sin(t * 0.0006 + m.p) * 18;
      skyCtx.fillStyle = m.c;
      for (const [scale, alpha] of [[3.5, 0.08], [1, 0.7]]) {
        skyCtx.globalAlpha = alpha;
        skyCtx.beginPath();
        skyCtx.arc(x, m.y, m.r * scale, 0, 6.28);
        skyCtx.fill();
      }
    }

    // Floating hearts
    skyCtx.fillStyle = '#ff7eb6';
    skyCtx.globalAlpha = 0.32;
    for (const h of hearts) {
      h.y -= h.v;
      if (h.y < -20) { h.y = H + 20; h.x = rand(0, W); }
      heart(skyCtx, h.x + Math.sin(t * 0.001 + h.p) * 14, h.y, h.s);
    }
    skyCtx.globalAlpha = 1;
  }

  /* ---------- Effects: fireworks, confetti, hearts, sparkles ---------- */
  let effects = [];
  let rockets = [];
  const MAX_EFFECTS = 900;

  function add(p) { if (effects.length < MAX_EFFECTS) effects.push(p); }

  function burst(x, y, n = 70) {
    const main = pick(COLORS);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + rand(-0.1, 0.1);
      const sp = rand(1, 5.5);
      add({ type: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.045, drag: 0.97,
            life: rand(55, 95), size: rand(1.2, 2.8), color: Math.random() < 0.75 ? main : '#f3d9a4' });
    }
  }

  function sparkle(x, y, n = 18) {
    for (let i = 0; i < n; i++) {
      add({ type: 'spark', x, y, vx: rand(-3, 3), vy: rand(-3.5, 1.5), g: 0.08, drag: 0.97,
            life: rand(30, 55), size: rand(1, 2.6), color: pick(COLORS) });
    }
  }

  function confetti(n) {
    for (let i = 0; i < n; i++) {
      add({ type: 'confetti', x: rand(0, W), y: rand(-H * 0.6, -10), vx: rand(-0.8, 0.8), vy: rand(1.5, 3.8),
            g: 0.005, drag: 1, life: 420, size: rand(5, 10), color: pick(COLORS), rot: rand(0, 6.28), spin: rand(-0.15, 0.15) });
    }
  }

  function launch(x = rand(W * 0.12, W * 0.88), targetY = rand(H * 0.12, H * 0.45)) {
    rockets.push({ x, y: H + 10, targetY, v: Math.max(9, H / 75) });
  }

  function show() {
    if (reduceMotion) { burst(W * 0.3, H * 0.3, 40); burst(W * 0.7, H * 0.25, 40); return; }
    for (let i = 0; i < 7; i++) setTimeout(launch, i * 260);
    confetti(W < 600 ? 90 : 170);
  }

  /** Hearts that rise from a point, plus a large heart drawn in the sky. */
  function sendSmile(x, y) {
    for (let i = 0; i < 45; i++) {
      add({ type: 'heart', x, y, vx: rand(-5, 5), vy: rand(-10, -2), g: 0.09, drag: 0.975,
            life: rand(80, 140), size: rand(6, 15), color: pick(['#ff7eb6', '#ffb4cf', '#f3d9a4']) });
    }
    const scale = Math.min(W, H) / 42;
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * 6.283;
      const hx = 16 * Math.pow(Math.sin(a), 3);
      const hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
      // Velocity is chosen so each heart eases out to its place on the outline
      add({ type: 'heart', x: W / 2, y: H * 0.42, vx: hx * scale * 0.08, vy: hy * scale * 0.08, g: 0, drag: 0.92,
            life: 150, size: 7, color: '#ff7eb6' });
    }
  }

  function drawEffects() {
    fxCtx.clearRect(0, 0, W, H);

    rockets = rockets.filter((r) => {
      r.y -= r.v;
      fxCtx.fillStyle = '#fff2cc';
      fxCtx.fillRect(r.x - 1.5, r.y, 3, 14);
      if (r.y > r.targetY) return true;
      burst(r.x, r.y, W < 600 ? 55 : 85);
      return false;
    });

    effects = effects.filter((p) => {
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.g;
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      if (p.life <= 0 || p.y > H + 30) return false;

      fxCtx.globalAlpha = Math.min(1, p.life / 35);
      fxCtx.fillStyle = p.color;
      if (p.type === 'confetti') {
        p.rot += p.spin;
        fxCtx.save();
        fxCtx.translate(p.x + Math.sin(p.rot) * 6, p.y);
        fxCtx.rotate(p.rot);
        fxCtx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        fxCtx.restore();
      } else if (p.type === 'heart') {
        heart(fxCtx, p.x, p.y, p.size);
      } else {
        fxCtx.beginPath();
        fxCtx.arc(p.x, p.y, p.size, 0, 6.28);
        fxCtx.fill();
      }
      return true;
    });
    fxCtx.globalAlpha = 1;
  }

  /* ---------- The visitor's name written in stars ---------- */
  const nameCanvas = $('#starName');
  const nameCtx = nameCanvas.getContext('2d');
  let nameDots = [];
  let nameW = 0;
  let nameH = 0;
  let nameVisible = false;

  function buildName() {
    const rect = nameCanvas.getBoundingClientRect();
    if (!rect.width) return;
    nameW = Math.round(rect.width);
    nameH = Math.round(rect.height);
    sizeCanvas(nameCanvas, nameCtx, nameW, nameH);

    // Draw the name off-screen, then keep the pixels that are filled
    const off = document.createElement('canvas');
    off.width = nameW;
    off.height = nameH;
    const o = off.getContext('2d', { willReadFrequently: true });
    const font = (px) => `700 ${px}px "Playfair Display", Georgia, serif`;
    // The largest size at which every line fits the canvas
    const fit = (lines) => {
      o.font = font(100);
      const widest = Math.max(...lines.map((l) => o.measureText(l).width));
      return Math.min((nameH * 0.7) / lines.length, (nameW * 0.92 * 100) / widest);
    };

    // Long names with spaces wrap onto two balanced lines if that makes them bigger
    let lines = [visitor];
    let size = fit(lines);
    const words = visitor.split(' ');
    for (let i = 1; i < words.length; i++) {
      const option = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
      const optionSize = fit(option);
      if (optionSize > size) { lines = option; size = optionSize; }
    }

    o.font = font(size);
    o.textAlign = 'center';
    o.textBaseline = 'middle';
    lines.forEach((line, i) => {
      o.fillText(line, nameW / 2, nameH / 2 + (i - (lines.length - 1) / 2) * size * 1.15);
    });

    const data = o.getImageData(0, 0, nameW, nameH).data;
    const gap = size < 52 ? 2 : size < 80 ? 3 : 4;
    nameDots = [];
    for (let y = 0; y < nameH; y += gap) {
      for (let x = 0; x < nameW; x += gap) {
        if (data[(y * nameW + x) * 4 + 3] > 128) {
          nameDots.push({
            tx: x, ty: y,
            x: reduceMotion ? x : rand(0, nameW),
            y: reduceMotion ? y : rand(0, nameH),
            r: rand(0.8, gap * 0.48), p: rand(0, 6.28), ease: rand(0.025, 0.07),
            c: Math.random() < 0.8 ? '#f3d9a4' : pick(['#ff7eb6', '#fff6e9'])
          });
        }
      }
    }
  }

  function drawName(t) {
    if (!nameVisible) return;
    nameCtx.clearRect(0, 0, nameW, nameH);
    for (const d of nameDots) {
      d.x += (d.tx - d.x) * d.ease;
      d.y += (d.ty - d.y) * d.ease;
      nameCtx.globalAlpha = reduceMotion ? 1 : 0.7 + 0.3 * Math.sin(t * 0.004 + d.p);
      nameCtx.fillStyle = d.c;
      nameCtx.beginPath();
      nameCtx.arc(d.x, d.y, d.r, 0, 6.28);
      nameCtx.fill();
    }
  }

  nameCanvas.addEventListener('click', () => {
    for (const d of nameDots) { d.x = rand(0, nameW); d.y = rand(0, nameH); }
  });

  /* ---------- Animation loop ---------- */
  function frame(t) {
    drawSky(reduceMotion ? 0 : t);
    drawEffects();
    drawName(t);
    requestAnimationFrame(frame);
  }

  /* ---------- Text reveal: wrap each word in a span ---------- */
  $$('.words').forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    words.forEach((word, i) => {
      const span = document.createElement('span');
      span.className = 'w';
      span.style.setProperty('--i', i);
      span.textContent = word;
      el.append(span, ' ');
    });
  });

  /* ---------- Scroll-triggered behaviour ---------- */
  let celebrating = null;

  function watchSections() {
    const revealer = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        revealer.unobserve(e.target);
      });
    }, { threshold: 0.15 });
    $$('.reveal, .words').forEach((el) => revealer.observe(el));

    new IntersectionObserver(([e]) => { nameVisible = e.isIntersecting; }).observe(nameCanvas);

    // Fireworks play while the celebration screen is in view
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !celebrating) {
        show();
        if (!reduceMotion) celebrating = setInterval(() => { if (!document.hidden) launch(); }, 1700);
      } else if (!e.isIntersecting && celebrating) {
        clearInterval(celebrating);
        celebrating = null;
      }
    }, { threshold: 0.4 }).observe($('#celebration'));
  }

  function updateProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    $('#progressBar').style.transform = `scaleX(${ratio})`;
    $('#progressLabel').textContent = `${Math.round(ratio * 100)}% explored`;
  }
  window.addEventListener('scroll', updateProgress, { passive: true });

  // Smooth in-page links, without adding anything to the address bar
  $$('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      $(link.getAttribute('href')).scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });

  /* ---------- Name entry ---------- */
  const form = $('#nameForm');
  const input = $('#nameInput');
  let opened = false;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (opened) return;
    const cleaned = input.value.replace(/\s+/g, ' ').trim();
    if (!cleaned) {
      $('#nameError').textContent = 'Tell me your name first, so this can be yours 💛';
      form.classList.remove('shake');
      void form.offsetWidth; // restart the shake animation
      form.classList.add('shake');
      input.focus();
      return;
    }
    opened = true;
    visitor = cleaned.charAt(0).toLocaleUpperCase() + cleaned.slice(1);
    $$('.name').forEach((el) => { el.textContent = visitor; });
    document.title = `For ${visitor} ❤️ Happy New Year 2027`;
    input.blur();
    sparkle(W / 2, H / 2, 90);
    $('#welcome').classList.add('leaving');
    setTimeout(openJourney, reduceMotion ? 0 : 700);
  });

  async function openJourney() {
    $('#welcome').hidden = true;
    $('#journey').hidden = false;
    $('#progress').hidden = false;
    document.body.classList.remove('locked');
    window.scrollTo({ top: 0, behavior: 'instant' });
    watchSections();
    updateProgress();
    $('#greetTitle').focus({ preventScroll: true });
    confetti(60);
    // Wait briefly for the web font so the star lettering uses it
    try {
      await Promise.race([
        document.fonts.load('700 100px "Playfair Display"', visitor),
        new Promise((done) => setTimeout(done, 1500))
      ]);
    } catch (err) { /* the fallback serif is fine */ }
    buildName();
  }

  /* ---------- Buttons ---------- */
  $$('.card').forEach((card) => {
    card.addEventListener('click', () => {
      const r = card.getBoundingClientRect();
      sparkle(r.left + 45, r.top + 45, 30);
      card.classList.add('lit');
      setTimeout(() => card.classList.remove('lit'), 900);
    });
  });

  $('#celebrateBtn').addEventListener('click', show);

  let smiles = 0;
  $('#smileBtn').addEventListener('click', (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    sendSmile(r.left + r.width / 2, r.top);
    const lines = [
      `There’s your smile, ${visitor}. Keep it on. 😊`,
      `One more for you, ${visitor}. Pass it to someone you love. 💛`,
      `${visitor}, your smile looks good on 2027. ✨`
    ];
    $('#smileMsg').textContent = lines[smiles++ % lines.length];
  });

  // A tiny sparkle wherever the visitor taps on empty sky
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('button, a, input, canvas')) sparkle(e.clientX, e.clientY, 8);
  });

  /* ---------- Countdown to midnight (visitor's own clock) ---------- */
  const midnight = new Date(2027, 0, 1).getTime();
  let waiting = Date.now() < midnight;

  function tick() {
    const left = midnight - Date.now();
    const el = $('#countdown');
    if (left > 0) {
      const s = Math.floor(left / 1000);
      const d = Math.floor(s / 86400);
      const h = Math.floor(s / 3600) % 24;
      const m = Math.floor(s / 60) % 60;
      el.textContent = `Midnight is ${d ? d + 'd ' : ''}${h}h ${m}m ${s % 60}s away where you are.`;
    } else {
      el.textContent = 'It’s officially 2027 where you are ✨';
      if (waiting && opened) show(); // the clock struck twelve while they were here
      waiting = false;
    }
  }
  tick();
  setInterval(tick, 1000);

  /* ---------- Music: a soft music box made with the Web Audio API ----------
     No audio files are needed, and nothing plays until the button is pressed. */
  const musicBtn = $('#musicBtn');
  const CHORDS = [
    [261.63, 329.63, 392.00, 493.88], // Cmaj7
    [220.00, 261.63, 329.63, 392.00], // Am7
    [174.61, 220.00, 261.63, 329.63], // Fmaj7
    [196.00, 246.94, 293.66, 329.63]  // G6
  ];
  let audio = null;
  let master = null;
  let timer = null;
  let nextBar = 0;
  let bar = 0;
  let playing = false;

  function tone(freq, start, length, volume, type) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + (type === 'sine' ? 0.8 : 0.02));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain).connect(master);
    osc.start(start);
    osc.stop(start + length + 0.05);
  }

  function schedule() {
    while (nextBar < audio.currentTime + 1) {
      const chord = CHORDS[bar % CHORDS.length];
      chord.slice(0, 3).forEach((f) => tone(f / 2, nextBar, 4.4, 0.05, 'sine'));
      [0, 2, 1, 3, 2, 3].forEach((n, i) => tone(chord[n] * 2, nextBar + i * 0.66, 1.6, 0.07, 'triangle'));
      nextBar += 4;
      bar++;
    }
  }

  function setMusicUI(on) {
    musicBtn.setAttribute('aria-pressed', String(on));
    musicBtn.setAttribute('aria-label', on ? 'Pause background music' : 'Play background music');
    $('#musicText').textContent = on ? 'Pause music' : 'Play music';
  }

  async function toggleMusic() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) { $('#musicText').textContent = 'Music unavailable'; return; }
    if (!audio) {
      audio = new AudioCtx();
      master = audio.createGain();
      master.gain.value = 0.7;
      master.connect(audio.destination);
    }
    playing = !playing;
    setMusicUI(playing);
    if (playing) {
      await audio.resume();
      nextBar = Math.max(nextBar, audio.currentTime + 0.05);
      schedule();
      clearInterval(timer);
      timer = setInterval(schedule, 250);
    } else {
      clearInterval(timer);
      await audio.suspend();
    }
  }
  musicBtn.addEventListener('click', toggleMusic);

  // Pause when the visitor leaves the tab
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing) toggleMusic();
  });

  /* ---------- Start ---------- */
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      // Mobile address bars change only the height; rebuild only when it matters
      if (window.innerWidth !== W || Math.abs(window.innerHeight - H) > 120) {
        const widthChanged = window.innerWidth !== W;
        buildSky();
        if (visitor && widthChanged) buildName();
      }
      updateProgress();
    }, 200);
  });

  buildSky();
  requestAnimationFrame(frame);
})();
