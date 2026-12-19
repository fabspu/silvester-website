{
const $ = s => document.querySelector(s);
const root = document.documentElement;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const LOOKS = ['mitternacht', 'gala', 'disco'];
const TOTAL = 15;
const QUARTERS = ['Jan–Mär', 'Apr–Jun', 'Jul–Sep', 'Okt–Dez'];
const KEY = 'silvester-2026-prototyp';

// Prototyp: 4 der 15 Fragen aus der finalen Liste
const STEPS = [
  { type: 'intro' },
  { type: 'scale', nr: 1, part: 'Ankommen', q: 'Wie bewertest du dein Jahr von 1 bis 10?' },
  { type: 'curve', nr: 2, part: 'Ankommen', q: 'Wie ging es dir in jedem Quartal?' },
  { type: 'text', nr: 3, part: 'Rückblick', q: 'Was war dein schönster Moment?',
    lead: 'Denk an einen Tag, eine Begegnung oder ein Gefühl, das dieses Jahr besonders gemacht hat.',
    ph: 'Mein schönster Moment war …' },
  { type: 'capsule', nr: 15, part: 'Zeitkapsel', q: 'Drei Vorhersagen für 2027',
    fields: ['Für dich', 'Für eure Gruppe', 'Für die Welt'],
    ph: ['Ich werde 2027 …', 'Wir werden …', '2027 wird die Welt …'] },
  { type: 'card' },
];

const fresh = () => ({ step: 0, look: 'mitternacht', answers: { score: 7, curve: [5, 6, 7, 8], moment: '', predictions: ['', '', ''] } });
let state = fresh();
const card = $('#card');

const SEAL = (() => {
  let p = '';
  for (let i = 0; i < 32; i++) {
    const a = i / 32 * Math.PI * 2, r = i % 2 ? 28 : 31;
    p += (i ? 'L' : 'M') + (32 + r * Math.cos(a)).toFixed(1) + ',' + (32 + r * Math.sin(a)).toFixed(1);
  }
  return `<svg class="seal" viewBox="0 0 64 64" aria-hidden="true"><path d="${p}Z"/><circle cx="32" cy="32" r="20"/><text x="32" y="38" text-anchor="middle">27</text></svg>`;
})();

const head = s => `<div class="meta"><span>Frage ${s.nr} von ${TOTAL}</span><span>${s.part}</span></div>
  <div class="progress" aria-hidden="true">${Array.from({ length: TOTAL }, (_, i) => `<i class="${i < s.nr ? 'on' : ''}"></i>`).join('')}</div>`;
const nav = (next = 'Weiter') => `<div class="nav"><button class="btn ghost" type="button" data-act="prev">Zurück</button><button class="btn" type="button" data-act="next">${next}</button></div>`;

const views = {
  intro: () => `<h1>Dein Jahr 2026</h1>
    <p class="lead">15 Fragen, etwa eine halbe Stunde. Nimm dir Zeit, es gibt keine falschen Antworten. Am Ende bekommst du deine Jahreskarte, und ein Teil davon bleibt bis Silvester 2027 versiegelt.</p>
    <div class="nav"><span class="hint">31. Dezember 2026</span><button class="btn" type="button" data-act="next">Los geht's</button></div>`,
  scale: (s, a) => `${head(s)}<h2>${s.q}</h2>
    <div class="big" id="scoreOut">${a.score}</div>
    <input type="range" id="score" min="1" max="10" value="${a.score}" aria-label="${s.q}">
    <div class="scale-labels"><span>1 · zum Vergessen</span><span>10 · legendär</span></div>${nav()}`,
  curve: (s, a) => `${head(s)}<h2>${s.q}</h2>
    <p class="lead">Schieb die Regler, die Kurve zeichnet sich mit.</p>
    <svg class="curve" id="curve" role="img" aria-label="Stimmungskurve über das Jahr"></svg>
    <div class="quarters">${QUARTERS.map((q, i) => `<label class="quarter"><span>${q}</span><input type="range" min="1" max="10" id="q${i}" data-q="${i}" value="${a.curve[i]}"><output id="qo${i}">${a.curve[i]}</output></label>`).join('')}</div>${nav()}`,
  text: (s, a) => `${head(s)}<h2>${s.q}</h2><p class="lead">${s.lead}</p>
    <textarea id="moment" aria-label="${s.q}" placeholder="${s.ph}">${esc(a.moment)}</textarea>${nav()}`,
  capsule: (s, a) => `${head(s)}<h2>${s.q}</h2>
    <p class="lead">Diese Antworten werden versiegelt. Du siehst sie erst an Silvester 2027 wieder.</p>
    <div class="fields">${s.fields.map((f, i) => `<label class="f"><span>${f}</span><input type="text" id="p${i}" data-p="${i}" value="${esc(a.predictions[i])}" placeholder="${s.ph[i]}"></label>`).join('')}</div>
    <div class="seal-row">${SEAL}<span>Wird versiegelt bis 31.12.2027</span></div>${nav('Versiegeln')}`,
  card: (s, a) => {
    const sealed = a.predictions.filter(p => p.trim()).length;
    return `<p class="hint">Silvester 2026</p><h1>Deine Jahreskarte</h1>
    <div class="stats"><div class="score">${a.score}<small>/10</small></div><svg class="curve small" id="curve" role="img" aria-label="Stimmungskurve über das Jahr"></svg></div>
    <h3>Schönster Moment</h3>
    <blockquote>${a.moment.trim() ? esc(a.moment) : '<span class="hint">Noch nichts eingetragen</span>'}</blockquote>
    <div class="seal-row">${SEAL}<span>${sealed} von 3 Vorhersagen versiegelt bis 31.12.2027</span></div>
    <div class="nav"><button class="btn ghost" type="button" data-act="restart">Von vorn</button><button class="btn" type="button" disabled>PDF herunterladen</button></div>
    <p class="hint">Der PDF-Download mit eingebetteter Zeitkapsel kommt in der fertigen Version.</p>`;
  },
};

function drawCurve(svg, vals) {
  const W = svg.clientWidth || 300, H = svg.clientHeight || 170, px = 26, top = 26, bot = H - 30;
  const pts = vals.map((v, i) => [px + i * (W - 2 * px) / (vals.length - 1), bot - (v - 1) / 9 * (bot - top)]);
  let d = `M${pts[0]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1} ${c2} ${p2}`;
  }
  const area = `${d} L${pts.at(-1)[0]},${bot} L${pts[0][0]},${bot} Z`;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = `<defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--accent);stop-opacity:.45"/><stop offset="1" style="stop-color:var(--accent);stop-opacity:0"/></linearGradient></defs>
    <line class="base" x1="${px}" x2="${W - px}" y1="${bot}" y2="${bot}"/>
    <path class="area" d="${area}" fill="url(#cg)"/><path class="line" d="${d}"/>
    ${pts.map((p, i) => `<circle class="dot" cx="${p[0]}" cy="${p[1]}" r="5"/><text x="${p[0]}" y="${p[1] - 12}" text-anchor="middle">${vals[i]}</text><text class="l" x="${p[0]}" y="${H - 8}" text-anchor="middle">${QUARTERS[i]}</text>`).join('')}`;
}

function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

function render(animate) {
  const s = STEPS[state.step];
  card.innerHTML = views[s.type](s, state.answers);
  if (s.type === 'intro') card.querySelector('[data-act=prev]')?.remove();
  const svg = $('#curve');
  if (svg) drawCurve(svg, state.answers.curve);
  card.classList.remove('enter');
  if (animate) { void card.offsetWidth; card.classList.add('enter'); }
  save();
}

function act(a) {
  if (a === 'next' && state.step < STEPS.length - 1) {
    state.step++;
    sky.launch(STEPS[state.step].type === 'card' ? 8 : 1);
  } else if (a === 'prev' && state.step > 0) {
    state.step--;
  } else if (a === 'restart') {
    state = { ...fresh(), look: state.look };
  } else return;
  render(true);
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
}

card.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) act(b.dataset.act); });
card.addEventListener('input', e => {
  const t = e.target, a = state.answers;
  if (t.id === 'score') { a.score = +t.value; $('#scoreOut').textContent = t.value; }
  else if (t.dataset.q) { a.curve[+t.dataset.q] = +t.value; $('#qo' + t.dataset.q).textContent = t.value; drawCurve($('#curve'), a.curve); }
  else if (t.id === 'moment') a.moment = t.value;
  else if (t.dataset.p) a.predictions[+t.dataset.p] = t.value;
  save();
});
card.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  if (e.target.tagName === 'TEXTAREA' && !(e.ctrlKey || e.metaKey)) return;
  if (e.target.tagName === 'BUTTON') return;
  e.preventDefault();
  const fields = [...card.querySelectorAll('input[type=text]')];
  const i = fields.indexOf(e.target);
  if (i > -1 && i < fields.length - 1) fields[i + 1].focus();
  else act('next');
});

// ---------- Himmel: Hintergrund pro Look + Feuerwerk ----------
const sky = (() => {
  const cv = $('#sky'), cx = cv.getContext('2d'), fv = $('#fx'), fx = fv.getContext('2d');
  const bg = document.createElement('canvas'), bx = bg.getContext('2d');
  let W = 0, H = 0, k = 1, palette = [], stars = [], dust = [], rockets = [], parts = [], running = false;
  let wins = [], beacons = [], last = 0;
  const LIGHTS = ['rgb(255,204,122)', 'rgb(255,222,160)', 'rgb(255,236,200)', 'rgb(255,190,110)'], COOL = 'rgb(196,214,255)';

  const seeded = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight; k = Math.max(.7, Math.min(1.4, H / 800));
    for (const c of [cv, bg, fv]) { c.width = W * dpr; c.height = H * dpr; c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); }
    paint();
  }

  function paint() {
    const look = root.dataset.look, r = seeded(2026);
    palette = getComputedStyle(root).getPropertyValue('--fw').split(',').map(s => s.trim()).filter(Boolean);
    stars = []; dust = []; wins = []; beacons = [];
    bx.clearRect(0, 0, W, H);
    if (look === 'mitternacht') {
      const g = bx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#03061a'); g.addColorStop(.65, '#0c1545'); g.addColorStop(1, '#22307a');
      bx.fillStyle = g; bx.fillRect(0, 0, W, H);
      for (let i = 0; i < W * H / 4200; i++) stars.push({ x: r() * W, y: r() * H * .64, s: r() * 1.4 + .4, p: r() * 6.3 });
      city(r);
    } else if (look === 'gala') {
      bx.fillStyle = '#0b0a08'; bx.fillRect(0, 0, W, H);
      const ox = W / 2, oy = H + 10, R = Math.hypot(W, H);
      const glow = bx.createRadialGradient(ox, oy, 0, ox, oy, H * .8);
      glow.addColorStop(0, 'rgba(216,183,101,.16)'); glow.addColorStop(1, 'rgba(216,183,101,0)');
      bx.fillStyle = glow; bx.fillRect(0, 0, W, H);
      bx.strokeStyle = 'rgba(216,183,101,.09)'; bx.lineWidth = 1;
      for (let i = 0; i < 28; i++) {
        const a = Math.PI + Math.PI * (i + .5) / 28;
        bx.beginPath(); bx.moveTo(ox, oy); bx.lineTo(ox + Math.cos(a) * R, oy + Math.sin(a) * R); bx.stroke();
      }
      for (let i = 1; i <= 6; i++) {
        bx.strokeStyle = `rgba(216,183,101,${.26 - i * .03})`;
        bx.beginPath(); bx.arc(ox, oy, i * Math.min(W, H) * .1, Math.PI, 0); bx.stroke();
      }
      bx.strokeStyle = 'rgba(216,183,101,.35)'; bx.strokeRect(12.5, 12.5, W - 25, H - 25);
      bx.strokeStyle = 'rgba(216,183,101,.18)'; bx.strokeRect(18.5, 18.5, W - 37, H - 37);
      for (let i = 0; i < 80; i++) dust.push({ x: r() * W, y: r() * H, s: r() * 1.6 + .4, v: .12 + r() * .3, p: r() * 6.3 });
    } else {
      bx.fillStyle = '#2b1a12'; bx.fillRect(0, 0, W, H);
      const band = Math.max(14, H * .028), bands = ['#5fb3a1', '#e35d7a', '#f2b134', '#e8692b'];
      const horizon = H - band * bands.length;
      const R = Math.min(W * .5, H * .4), cx0 = W / 2;
      const g = bx.createLinearGradient(0, horizon - R, 0, horizon);
      g.addColorStop(0, '#f6c445'); g.addColorStop(.55, '#ef8a2e'); g.addColorStop(1, '#e35d7a');
      bx.fillStyle = g; bx.beginPath(); bx.arc(cx0, horizon, R, Math.PI, 0); bx.fill();
      bx.fillStyle = '#2b1a12';
      for (let i = 0, y = horizon - R * .45; y < horizon; i++) { const h = 2 + i * 1.6; bx.fillRect(cx0 - R, y, R * 2, h); y += h + 10; }
      bands.forEach((c, i) => { bx.fillStyle = c; bx.fillRect(0, horizon + i * band, W, band + 1); });
      for (let i = 0; i < 40; i++) stars.push({ x: r() * W, y: r() * (horizon - R) * .95, s: r() * 2 + 1, p: r() * 6.3, c: bands[i % 4] });
    }
    if (reduce) frame(0);
  }

  // Skyline: ferne Reihe fest ins Bild, vordere Reihe mit schaltbaren Fenstern
  function city(r) {
    const s = Math.max(.8, Math.min(1.3, H / 800));
    let x = -20;
    while (x < W) {
      const bw = (30 + r() * 70) * s, bh = H * (.14 + r() * .15);
      bx.fillStyle = '#0d1441';
      bx.fillRect(x, H - bh, bw, bh);
      if (r() < .35) bx.fillRect(x + bw * .35, H - bh - 7 * s, bw * .25, 7 * s);
      for (let wy = H - bh + 6 * s; wy < H - 4; wy += 8 * s)
        for (let wx = x + 4 * s; wx < x + bw - 5 * s; wx += 6 * s)
          if (r() < .07) { bx.fillStyle = `rgba(255,200,130,${.1 + r() * .14})`; bx.fillRect(wx, wy, 2 * s, 3 * s); }
      x += bw - 4 * s + r() * 12 * s;
    }
    // Fernsehturm zwischen den Reihen
    const tx = W * (W > 700 ? .85 : .8), ball = H * .6, br = Math.max(11, H * .019), top = H * .43;
    bx.fillStyle = '#080d2e';
    bx.beginPath(); bx.moveTo(tx - 7 * s, H); bx.lineTo(tx - 2.5 * s, ball); bx.lineTo(tx + 2.5 * s, ball); bx.lineTo(tx + 7 * s, H); bx.fill();
    bx.beginPath(); bx.arc(tx, ball, br, 0, Math.PI * 2); bx.fill();
    bx.fillRect(tx - 2 * s, ball - br - H * .05, 4 * s, H * .05 + 2);
    bx.fillRect(tx - 1, top, 2, ball - br - H * .05 - top + 1);
    bx.fillStyle = 'rgba(255,214,150,.4)';
    bx.fillRect(tx - br * .75, ball - 1.5 * s, br * 1.5, 3 * s);
    beacons.push({ x: tx, y: top, p: 0 });

    x = -12;
    while (x < W) {
      const t = r(), fh = (10 + r() * 2) * s;
      const cols = 2 + (r() * 6 | 0), ww = (3 + r() * 2) * s, gap = (3 + r() * 3) * s, pad = (4 + r() * 3) * s;
      const maxF = Math.max(3, Math.floor(H * .27 / fh));
      const floors = Math.min(maxF, t < .35 ? 3 + (r() * 3 | 0) : 5 + (r() * 15 | 0));
      const bw = pad * 2 + cols * ww + (cols - 1) * gap, bh = floors * fh + pad, y0 = H - bh;
      bx.fillStyle = '#04071a';
      bx.fillRect(x, y0, bw, bh);
      let extra = 0;
      if (t < .35) {
        // Altbau: Satteldach mit Schornstein
        const rh = bw * .3;
        bx.beginPath(); bx.moveTo(x - 2 * s, y0); bx.lineTo(x + bw / 2, y0 - rh); bx.lineTo(x + bw + 2 * s, y0); bx.fill();
        bx.fillRect(x + bw * .72, y0 - rh * .8, 4 * s, rh * .7);
      } else if (t < .6) {
        // Hochhaus mit Aufbau, ab 12 Etagen Antenne mit Warnlicht
        bx.fillRect(x + bw * .2, y0 - 6 * s, bw * .6, 6 * s);
        if (floors > 11) { bx.fillRect(x + bw / 2 - 1, y0 - 24 * s, 2, 18 * s); beacons.push({ x: x + bw / 2, y: y0 - 24 * s, p: r() * 6 }); }
      } else if (t < .8 && cols > 3) {
        // gestaffelter Aufsatz
        extra = 1 + (r() * 3 | 0);
      } else {
        // Flachdach mit Wassertank
        bx.fillRect(x + bw * .25, y0 - 7 * s, 8 * s, 7 * s);
        bx.fillRect(x + bw * .25 + 3 * s, y0 - 10 * s, 2 * s, 3 * s);
      }
      const grid = (gx, gy, c, f) => {
        for (let i = 0; i < f; i++) for (let j = 0; j < c; j++) {
          const wx = gx + j * (ww + gap), wy = gy + i * fh, wh = fh * .56;
          bx.fillStyle = '#0a1134'; bx.fillRect(wx, wy, ww, wh);
          const on = r() < .3;
          wins.push({ x: wx, y: wy, w: ww, h: wh, on, a: on ? 1 : 0, c: r() < .1 ? COOL : LIGHTS[r() * 4 | 0] });
        }
      };
      grid(x + pad, y0 + pad, cols, floors);
      if (extra) {
        const c2 = cols - 2, sw = pad * 2 + c2 * ww + (c2 - 1) * gap, sx = x + (bw - sw) / 2, sy = y0 - extra * fh;
        bx.fillStyle = '#04071a'; bx.fillRect(sx, sy, sw, extra * fh);
        grid(sx + pad, sy + pad * .6, c2, extra);
      }
      x += bw + (r() < .55 ? 0 : r() * 6 * s);
    }
  }

  function lights(t) {
    const dt = Math.min(100, t - last || 16); last = t;
    if (!reduce && wins.length) {
      // pro Sekunde etwa ein Fenster je 300; an:aus bleibt bei rund 30 %
      let n = wins.length / 300 * dt / 1000;
      while (n > 0) {
        if (Math.random() < n) {
          const w = wins[Math.random() * wins.length | 0];
          if (w.on) w.on = false; else if (Math.random() < .43) w.on = true;
        }
        n--;
      }
    }
    for (const w of wins) {
      const goal = w.on ? 1 : 0;
      if (w.a !== goal) w.a = reduce ? goal : w.a < goal ? Math.min(1, w.a + dt / 900) : Math.max(0, w.a - dt / 700);
      if (w.a < .02) continue;
      cx.fillStyle = w.c;
      cx.globalAlpha = w.a * .14; cx.fillRect(w.x - 2, w.y - 2, w.w + 4, w.h + 4);
      cx.globalAlpha = w.a * .9; cx.fillRect(w.x, w.y, w.w, w.h);
    }
    cx.fillStyle = '#ff3b5c';
    for (const b of beacons) {
      const a = reduce ? 1 : .15 + .85 * Math.max(0, Math.sin(t / 650 + b.p)) ** 6;
      cx.globalAlpha = a * .25; cx.beginPath(); cx.arc(b.x, b.y, 5, 0, Math.PI * 2); cx.fill();
      cx.globalAlpha = a; cx.beginPath(); cx.arc(b.x, b.y, 1.8, 0, Math.PI * 2); cx.fill();
    }
    cx.globalAlpha = 1;
  }

  function launch(n = 1) {
    if (reduce) return;
    for (let i = 0; i < n; i++) setTimeout(() => {
      const ty = H * (.1 + Math.random() * .32), g = .12 * k;
      rockets.push({ x: W * (.15 + Math.random() * .7), y: H, vx: (Math.random() - .5) * 1.4, vy: -Math.sqrt(2 * g * (H - ty)), g, c: palette[Math.floor(Math.random() * palette.length)] });
      start();
    }, i * 260);
  }

  function burst(r) {
    const look = root.dataset.look, n = 70 + Math.random() * 50, max = (2.2 + Math.random() * 1.8) * k;
    const alt = palette[Math.floor(Math.random() * palette.length)];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = max * (i % 3 ? .75 + Math.random() * .25 : Math.random());
      const life = 55 + Math.random() * 40;
      parts.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life, max: life,
        c: i % 5 ? r.c : alt, w: look === 'disco' ? 3 : look === 'gala' ? 1.4 : 2, tw: look === 'gala' });
    }
  }

  function frame(t) {
    cx.clearRect(0, 0, W, H);
    cx.drawImage(bg, 0, 0, W, H);
    for (const s of stars) {
      cx.globalAlpha = reduce ? .7 : .45 + .55 * Math.sin(t / 650 + s.p) ** 2;
      cx.fillStyle = s.c || '#fff';
      cx.fillRect(s.x, s.y, s.s, s.s);
    }
    lights(t);
    for (const d of dust) {
      if (!reduce) { d.y -= d.v; if (d.y < -4) d.y = H + 4; }
      cx.globalAlpha = .3 + .5 * Math.sin(t / 500 + d.p) ** 2;
      cx.fillStyle = '#e9cf86';
      cx.beginPath(); cx.arc(d.x, d.y, d.s, 0, Math.PI * 2); cx.fill();
    }
    cx.globalAlpha = 1;
    fx.clearRect(0, 0, W, H);
    fx.globalCompositeOperation = 'lighter';
    rockets = rockets.filter(r => {
      r.x += r.vx; r.y += r.vy; r.vy += r.g;
      fx.strokeStyle = r.c; fx.lineWidth = 2;
      fx.beginPath(); fx.moveTo(r.x, r.y); fx.lineTo(r.x - r.vx * 4, r.y - r.vy * 4); fx.stroke();
      if (r.vy >= -.4) { burst(r); return false; }
      return true;
    });
    parts = parts.filter(p => {
      const ox = p.x, oy = p.y;
      p.vx *= .982; p.vy = p.vy * .982 + .045 * k; p.x += p.vx; p.y += p.vy; p.life--;
      fx.globalAlpha = Math.max(0, p.life / p.max) * (p.tw && Math.random() < .3 ? .3 : 1);
      fx.strokeStyle = p.c; fx.lineWidth = p.w;
      fx.beginPath(); fx.moveTo(ox, oy); fx.lineTo(p.x, p.y); fx.stroke();
      return p.life > 0;
    });
    fx.globalAlpha = 1;
    fx.globalCompositeOperation = 'source-over';
  }

  function loop(t) { frame(t); requestAnimationFrame(loop); }
  function start() { if (!running && !reduce) { running = true; requestAnimationFrame(loop); } }

  addEventListener('resize', size);
  size();
  start();
  // ab und zu eine Rakete, aber nicht beim Schreiben
  if (!reduce) setInterval(() => {
    if (document.hidden || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
    launch(1);
  }, 7000);

  return { launch, repaint: paint };
})();

// ---------- Look-Umschalter ----------
function setLook(l) {
  if (!LOOKS.includes(l)) l = 'mitternacht';
  state.look = l;
  root.dataset.look = l;
  document.querySelectorAll('.looks button').forEach(b => b.setAttribute('aria-pressed', b.dataset.look === l));
  if (location.hash.slice(1) !== l) history.replaceState(null, '', '#' + l);
  sky.repaint();
  save();
}
document.querySelector('.looks').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) { setLook(b.dataset.look); sky.launch(2); const svg = $('#curve'); if (svg) drawCurve(svg, state.answers.curve); }
});
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (LOOKS.includes(h) && h !== state.look) setLook(h); });
new ResizeObserver(() => { const svg = $('#curve'); if (svg) drawCurve(svg, state.answers.curve); }).observe(card);

// ---------- Start ----------
function boot(d) {
  let s = d && d.answers ? d : null;
  if (!s) try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (s && s.answers) {
    const f = fresh();
    state = { ...f, ...s, answers: { ...f.answers, ...s.answers } };
    state.step = Math.min(Math.max(0, state.step | 0), STEPS.length - 1);
  }
  const h = location.hash.slice(1);
  setLook(LOOKS.includes(h) ? h : state.look);
  render(false);
}
window.claude?.hot?.snapshot?.(() => state);
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
}
