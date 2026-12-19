{
const $ = s => document.querySelector(s);
const root = document.documentElement;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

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

const fresh = () => ({ step: 0, answers: { score: 7, curve: [5, 6, 7, 8], moment: '', predictions: ['', '', ''], sealed: false } });
let state = fresh();
const card = $('#card');

// Wachssiegel: unregelmäßiger Rand, Prägering, Jahreszahl
const wax = cls => {
  let p = '';
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * Math.PI * 2, r = 31 + 2.2 * Math.sin(i * 1.7) + 1.6 * Math.sin(i * 3.3 + 1) + (i % 7 === 0 ? 2.5 : 0);
    p += (i ? 'L' : 'M') + (40 + r * Math.cos(a)).toFixed(1) + ',' + (40 + r * Math.sin(a)).toFixed(1);
  }
  return `<svg class="${cls}" viewBox="0 0 80 80" aria-hidden="true"><defs><radialGradient id="wg-${cls.replace(/\W/g, '')}" cx="38%" cy="32%" r="75%">
    <stop offset="0" class="w1"/><stop offset=".5" class="w2"/><stop offset="1" class="w3"/></radialGradient></defs>
    <path d="${p}Z" fill="url(#wg-${cls.replace(/\W/g, '')})"/><circle cx="40" cy="40" r="21" class="ring"/>
    <text x="40" y="45.8" text-anchor="middle" class="emb">2027</text><text x="40" y="45" text-anchor="middle" class="yr">2027</text></svg>`;
};

const STAMP = `<svg class="stamp" viewBox="0 0 64 120" aria-hidden="true"><defs>
  <linearGradient id="wood" x1="0" x2="1"><stop offset="0" stop-color="#5a3219"/><stop offset=".45" stop-color="#9a6438"/><stop offset="1" stop-color="#3f2210"/></linearGradient>
  <linearGradient id="brass" x1="0" x2="1"><stop offset="0" stop-color="#8a6a22"/><stop offset=".45" stop-color="#f1d38a"/><stop offset="1" stop-color="#7a5a18"/></linearGradient></defs>
  <ellipse cx="32" cy="15" rx="13" ry="12" fill="url(#wood)"/><path d="M25 24 Q32 30 39 24 L37 72 H27Z" fill="url(#wood)"/>
  <rect x="18" y="70" width="28" height="9" rx="3" fill="url(#brass)"/><path d="M14 79 H50 L52 114 Q32 119 12 114Z" fill="url(#brass)"/></svg>`;

const envelope = a => `<div class="sealing${a.sealed ? ' done' : ''}" id="sealing"${a.sealed ? '' : ' hidden'}>
  <div class="env">
    <div class="env-back"></div>
    <div class="letter">${a.predictions.map(p => `<p>${esc(p.trim()) || '…'}</p>`).join('')}</div>
    <svg class="env-front" viewBox="0 0 240 150" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0 L120 82 L240 0 V150 H0Z"/><path class="fold" d="M0 150 L104 72 M240 150 L136 72"/></svg>
    <svg class="env-flap" viewBox="0 0 240 92" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0 H240 L120 90Z"/></svg>
    ${wax('wax big')}${STAMP}
  </div>
  <p class="seal-caption">Versiegelt bis 31.12.2027</p>
</div>`;

const sealedNav = `<button class="btn ghost" type="button" data-act="unseal">Nochmal ändern</button><button class="btn" type="button" data-act="next">Zur Jahreskarte</button>`;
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
    <p class="lead" id="capLead">${a.sealed ? 'Deine Vorhersagen sind versiegelt. Du siehst sie erst an Silvester 2027 wieder.' : 'Diese Antworten werden versiegelt. Du siehst sie erst an Silvester 2027 wieder.'}</p>
    <div class="fields" id="capFields"${a.sealed ? ' hidden' : ''}>${s.fields.map((f, i) => `<label class="f"><span>${f}</span><input type="text" id="p${i}" data-p="${i}" value="${esc(a.predictions[i])}" placeholder="${s.ph[i]}"></label>`).join('')}</div>
    ${envelope(a)}
    <div class="nav" id="capNav">${a.sealed ? sealedNav : `<button class="btn ghost" type="button" data-act="prev">Zurück</button><button class="btn" type="button" data-act="seal">Versiegeln</button>`}</div>`,
  card: (s, a) => {
    const sealed = a.predictions.filter(p => p.trim()).length;
    return `<p class="hint">Silvester 2026</p><h1>Deine Jahreskarte</h1>
    <div class="stats"><div class="score">${a.score}<small>/10</small></div><svg class="curve small" id="curve" role="img" aria-label="Stimmungskurve über das Jahr"></svg></div>
    <h3>Schönster Moment</h3>
    <blockquote>${a.moment.trim() ? esc(a.moment) : '<span class="hint">Noch nichts eingetragen</span>'}</blockquote>
    <div class="seal-row">${wax('wax mini')}<span>${a.sealed ? `${sealed} von 3 Vorhersagen versiegelt bis 31.12.2027` : 'Zeitkapsel noch nicht versiegelt'}</span></div>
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

let busy = false;
function act(a) {
  if (busy) return;
  const type = STEPS[state.step].type;
  if (a === 'next' && type === 'capsule' && !state.answers.sealed) a = 'seal';
  if (a === 'seal') { sealUp(); return; }
  if (a === 'unseal') { state.answers.sealed = false; render(false); return; }
  if (a === 'next' && state.step < STEPS.length - 1) {
    state.step++;
    sky.launch(STEPS[state.step].type === 'card' ? 8 : 1);
  } else if (a === 'prev' && state.step > 0) {
    state.step--;
  } else if (a === 'restart') {
    state = fresh();
  } else return;
  render(true);
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
}

// ---------- Versiegeln: Brief in den Umschlag, Stempel drauf ----------
const wait = ms => new Promise(r => setTimeout(r, ms));
async function sealUp() {
  const el = $('#sealing'), fields = $('#capFields'), q = c => el.querySelector(c);
  busy = true;
  card.querySelectorAll('#capNav button').forEach(b => b.disabled = true);
  const done = () => {
    state.answers.sealed = true; save();
    $('#capLead').textContent = 'Deine Vorhersagen sind versiegelt. Du siehst sie erst an Silvester 2027 wieder.';
    $('#capNav').innerHTML = sealedNav;
    busy = false;
  };
  if (reduce) { fields.hidden = true; el.hidden = false; el.classList.add('done'); done(); return; }
  const o = { fill: 'forwards' };
  await fields.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(10px)' }], { duration: 280, ...o }).finished;
  fields.hidden = true; el.hidden = false;
  q('.letter').innerHTML = state.answers.predictions.map(p => `<p>${esc(p.trim()) || '…'}</p>`).join('');
  const letter = q('.letter'), flap = q('.env-flap'), stamp = q('.stamp'), big = q('.wax'), cap = q('.seal-caption');
  el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
  await letter.animate([{ transform: 'translateY(-96px)', opacity: 0 }, { transform: 'translateY(-96px)', opacity: 1 }], { duration: 350, ...o }).finished;
  await letter.animate([{ transform: 'translateY(-96px)' }, { transform: 'translateY(14px)' }], { duration: 700, easing: 'cubic-bezier(.6,0,.3,1)', ...o }).finished;
  flap.style.zIndex = 4;
  await flap.animate([{ transform: 'rotateX(180deg)' }, { transform: 'rotateX(0deg)' }], { duration: 480, easing: 'cubic-bezier(.4,0,.2,1)', ...o }).finished;
  await wait(150);
  await stamp.animate([
    { opacity: 0, transform: 'translateY(-150px) rotate(-20deg)' },
    { opacity: 1, transform: 'translateY(-60px) rotate(-10deg)', offset: .5 },
    { opacity: 1, transform: 'translateY(0) rotate(0deg)' }
  ], { duration: 520, easing: 'cubic-bezier(.55,0,1,.45)', ...o }).finished;
  // Aufprall
  stamp.animate([{ transform: 'scaleY(1)' }, { transform: 'scale(1.04,.86)' }, { transform: 'scaleY(1)' }], { duration: 240, ...o });
  big.animate([{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1.2)', offset: .6 }, { transform: 'scale(1)', opacity: 1 }], { duration: 420, easing: 'ease-out', ...o });
  card.animate([{ transform: 'none' }, { transform: 'translate(0,4px)' }, { transform: 'translate(-3px,-1px)' }, { transform: 'translate(2px,1px)' }, { transform: 'none' }], { duration: 300 });
  const b = big.getBoundingClientRect();
  sky.pop(b.left + b.width / 2, b.top + b.height / 2);
  await wait(520);
  await stamp.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-110px) rotate(8deg)', opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.2,.7,.3,1)', ...o }).finished;
  q('.yr').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, ...o });
  await cap.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 450, ...o }).finished;
  done();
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
  let W = 0, H = 0, k = 1, palette = [], stars = [], rockets = [], parts = [], running = false;
  let wins = [], beacons = [], last = 0;
  const LIGHTS = ['rgb(255,204,122)', 'rgb(255,222,160)', 'rgb(255,236,200)', 'rgb(255,190,110)'], COOL = 'rgb(196,214,255)';

  const seeded = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight; k = Math.max(.7, Math.min(1.4, H / 800));
    for (const c of [cv, bg, fv]) { c.width = W * dpr; c.height = H * dpr; c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); }
    paint();
  }

  function setPalette() {
    palette = getComputedStyle(root).getPropertyValue('--fw').split(',').map(s => s.trim()).filter(Boolean);
  }

  function paint() {
    const r = seeded(2026);
    setPalette();
    stars = []; wins = []; beacons = [];
    bx.clearRect(0, 0, W, H);
    const g = bx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#03061a'); g.addColorStop(.65, '#0c1545'); g.addColorStop(1, '#22307a');
    bx.fillStyle = g; bx.fillRect(0, 0, W, H);
    for (let i = 0; i < W * H / 4200; i++) stars.push({ x: r() * W, y: r() * H * .64, s: r() * 1.4 + .4, p: r() * 6.3 });
    city(r);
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
    const n = 70 + Math.random() * 50, max = (2.2 + Math.random() * 1.8) * k;
    const alt = palette[Math.floor(Math.random() * palette.length)];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = max * (i % 3 ? .75 + Math.random() * .25 : Math.random());
      const life = 55 + Math.random() * 40;
      parts.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life, max: life,
        c: i % 5 ? r.c : alt, w: 2 });
    }
  }

  function frame(t) {
    cx.clearRect(0, 0, W, H);
    cx.drawImage(bg, 0, 0, W, H);
    for (const s of stars) {
      cx.globalAlpha = reduce ? .7 : .45 + .55 * Math.sin(t / 650 + s.p) ** 2;
      cx.fillStyle = '#fff';
      cx.fillRect(s.x, s.y, s.s, s.s);
    }
    lights(t);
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
      fx.globalAlpha = Math.max(0, p.life / p.max);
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

  // kleiner Funkenregen an einer Stelle (beim Siegel)
  function pop(x, y) {
    if (reduce) return;
    for (let i = 0; i < 50; i++) {
      const a = Math.random() * Math.PI * 2, sp = (1 + Math.random() * 2.6) * k, life = 28 + Math.random() * 26;
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.2, life, max: life, c: palette[i % palette.length], w: 1.6 });
    }
    start();
  }

  return { launch, setPalette, pop };
})();

new ResizeObserver(() => { const svg = $('#curve'); if (svg) drawCurve(svg, state.answers.curve); }).observe(card);

// ---------- Start ----------
function boot(d) {
  let s = d && d.answers ? d : null;
  if (!s) try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (s && s.answers) {
    const f = fresh();
    state = { step: s.step, answers: { ...f.answers, ...s.answers } };
    state.step = Math.min(Math.max(0, state.step | 0), STEPS.length - 1);
  }
  render(false);
}
window.claude?.hot?.snapshot?.(() => state);
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
}
