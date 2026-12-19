{
const $ = s => document.querySelector(s);
const root = document.documentElement;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));
const enc = new TextEncoder(), dec = new TextDecoder();

// Das Jahr, um das es geht: bis Mitte Januar zählt noch das alte Jahr
const now = new Date();
const YEAR = now.getMonth() === 0 && now.getDate() <= 15 ? now.getFullYear() - 1 : now.getFullYear();
const NEXT = YEAR + 1;
const KEY = 'jahresrueckblick-v1';
const MARK = 'jahresrueckblick:v1:';
const QUARTERS = ['Jan–Mär', 'Apr–Jun', 'Jul–Sep', 'Okt–Dez'];
const yr = s => String(s ?? '').replaceAll('{next}', NEXT).replaceAll('{year}', YEAR);

// ---------- Fragen ----------
const MAIN = [
  { id: 'score', type: 'scale', part: 'Ankommen', q: 'Wie bewertest du dein Jahr von 1 bis 10?' },
  { id: 'curve', type: 'curve', part: 'Ankommen', q: 'Wie ging es dir in jedem Quartal?', lead: 'Schieb die Regler, die Kurve zeichnet sich mit.' },
  { id: 'moment', part: 'Rückblick', q: 'Was war dein schönster Moment?', lead: 'Denk an einen Tag, eine Begegnung oder ein Gefühl, das dieses Jahr besonders gemacht hat.', ph: 'Mein schönster Moment war …' },
  { id: 'proud', part: 'Rückblick', q: 'Worauf bist du am meisten stolz?', lead: 'Groß oder klein, für alle sichtbar oder nur für dich.', ph: 'Ich bin stolz darauf, dass …' },
  { id: 'first', part: 'Rückblick', q: 'Was hast du dieses Jahr zum ersten Mal gemacht?', lead: 'Ein Ort, eine Erfahrung, ein mutiger Moment.', ph: 'Zum ersten Mal habe ich …' },
  { id: 'place', part: 'Rückblick', q: 'Welcher Ort war dein Ort des Jahres?', lead: 'Und warum gerade dieser?', ph: 'Mein Ort des Jahres war …' },
  { id: 'challenge', part: 'Herausforderungen', q: 'Was war deine größte Herausforderung, und wie bist du damit umgegangen?', lead: 'Was war schwer, und was hat dir geholfen?', ph: 'Am schwersten war …' },
  { id: 'decision', part: 'Herausforderungen', q: 'Welche Entscheidung hat dein Jahr am meisten geprägt?', lead: 'Vielleicht auch eine, die du bewusst nicht getroffen hast.', ph: 'Die Entscheidung, …' },
  { id: 'learned', part: 'Herausforderungen', q: 'Was hast du dieses Jahr gelernt, über dich oder übers Leben, und was nimmst du mit?', lead: 'Eine Erkenntnis, die du nicht vergessen willst.', ph: 'Ich habe gelernt, dass …' },
  { id: 'letgo', part: 'Herausforderungen', q: 'Was hast du losgelassen?', lead: 'Eine Gewohnheit, eine Sorge, eine Erwartung.', ph: 'Ich habe losgelassen …' },
  { id: 'different', part: 'Herausforderungen', q: 'Was würdest du rückblickend anders machen?', lead: 'Ohne dich fertigzumachen: Was hättest du gern früher gewusst?', ph: 'Rückblickend würde ich …' },
  { id: 'people', part: 'Menschen', q: 'Wer hat dein Jahr besonders geprägt?', lead: 'Und auf welche Weise?', ph: 'Besonders geprägt hat mich …' },
  { id: 'more', type: 'fields', part: 'Ausblick {next}', q: 'Was willst du {next} mehr tun, was weniger?', fields: ['Mehr', 'Weniger'], ph: ['Mehr Zeit draußen …', 'Weniger am Handy …'] },
  { id: 'learn', part: 'Ausblick {next}', q: 'Was willst du lernen oder ausprobieren?', lead: 'Eine Fähigkeit, ein Hobby, ein Abenteuer.', ph: '{next} will ich …' },
];
const Q15 = { id: 'predictions', type: 'fields', part: 'Zeitkapsel', sealed: true, q: 'Drei Vorhersagen für {next}', lead: 'Was wird passieren? Du erfährst erst an Silvester {next}, ob du recht hattest.', fields: ['Für dich', 'Für eure Gruppe', 'Für die Welt'], ph: ['Ich werde {next} …', 'Wir werden …', '{next} wird die Welt …'] };
const BONUS_OPEN = [
  { id: 'words', type: 'fields', part: 'Bonusrunde', q: 'Beschreib dein Jahr in drei Wörtern.', fields: ['Wort 1', 'Wort 2', 'Wort 3'], ph: ['aufregend', 'wild', 'warm'] },
  { id: 'thanks', part: 'Bonusrunde', q: 'Wem möchtest du Danke sagen?', lead: 'Vielleicht sagst du es der Person heute noch.', ph: 'Danke an …' },
  { id: 'newpeople', part: 'Bonusrunde', q: 'Wer ist neu in dein Leben gekommen?', ph: 'Neu dabei ist …' },
  { id: 'moretime', part: 'Bonusrunde', q: 'Mit wem willst du {next} mehr Zeit verbringen?', ph: 'Mehr Zeit mit …' },
  { id: 'fear', part: 'Bonusrunde', q: 'Welches Ziel macht dir ein bisschen Angst?', lead: 'Die guten Ziele kribbeln ein wenig.', ph: 'Ein bisschen Angst macht mir …' },
];
const BONUS_SEALED = [
  { id: 'futureSay', part: 'Zeitkapsel', sealed: true, q: 'Was soll dein Ich an Silvester {next} über das Jahr sagen?', lead: 'Stell dir vor, du sitzt in einem Jahr wieder hier.', ph: '{next} war das Jahr, in dem …' },
  { id: 'letter', part: 'Zeitkapsel', sealed: true, long: true, q: 'Brief an dein Zukunfts-Ich', lead: 'Schreib dir selbst, was du in einem Jahr lesen möchtest.', ph: 'Hallo du, …' },
  { id: 'tips', type: 'fields', part: 'Zeitkapsel', sealed: true, q: 'Wer von uns wird {next} …?', lead: 'Deine Tipps für die Gruppe. Aufgelöst wird an Silvester {next}.', fields: ['Tipp 1', 'Tipp 2', 'Tipp 3'], ph: ['Wer zieht als Nächstes um? …', 'Wer läuft einen Marathon? …', 'Wer von uns …'] },
];
const ALL = [...MAIN, Q15, ...BONUS_OPEN, ...BONUS_SEALED];
const byId = Object.fromEntries(ALL.map(q => [q.id, q]));

const fresh = () => ({ year: YEAR, step: 0, max: 0, name: '', bonus: null, sealed: false, prev: null, answers: { score: 7, curve: [5, 5, 5, 5] } });
let state = fresh(), mode = 'flow', opened = null, busy = false;
const card = $('#card');

const ans = q => state.answers[q.id] ?? (q.fields ? q.fields.map(() => '') : '');
const filled = (q, a) => q.type === 'scale' || q.type === 'curve' || (Array.isArray(a) ? a.some(x => String(x).trim()) : String(a ?? '').trim() !== '');

function steps() {
  const list = [{ type: 'intro' }];
  MAIN.forEach((q, i) => list.push({ type: 'q', q, label: `Frage ${i + 1} von 15`, nr: i + 1, of: 15 }));
  list.push({ type: 'bonusAsk' });
  if (state.bonus) BONUS_OPEN.forEach((q, i) => list.push({ type: 'q', q, label: `Bonus ${i + 1} von 8`, nr: i + 1, of: 8 }));
  list.push({ type: 'q', q: Q15, label: 'Frage 15 von 15', nr: 15, of: 15 });
  if (state.bonus) BONUS_SEALED.forEach((q, i) => list.push({ type: 'q', q, label: `Bonus ${i + 6} von 8`, nr: i + 6, of: 8 }));
  list.push({ type: 'seal' }, { type: 'card' });
  return list;
}
const flowQuestions = () => [...MAIN, ...(state.bonus ? BONUS_OPEN : []), Q15, ...(state.bonus ? BONUS_SEALED : [])];

// ---------- Siegel, Stempel, Umschlag ----------
const wax = cls => {
  const id = 'wg-' + cls.replace(/\W/g, '');
  let p = '';
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * Math.PI * 2, r = 31 + 2.2 * Math.sin(i * 1.7) + 1.6 * Math.sin(i * 3.3 + 1) + (i % 7 === 0 ? 2.5 : 0);
    p += (i ? 'L' : 'M') + (40 + r * Math.cos(a)).toFixed(1) + ',' + (40 + r * Math.sin(a)).toFixed(1);
  }
  return `<svg class="${cls}" viewBox="0 0 80 80" aria-hidden="true"><defs><radialGradient id="${id}" cx="38%" cy="32%" r="75%">
    <stop offset="0" class="w1"/><stop offset=".5" class="w2"/><stop offset="1" class="w3"/></radialGradient></defs>
    <path d="${p}Z" fill="url(#${id})"/><circle cx="40" cy="40" r="21" class="ring"/>
    <text x="40" y="45.8" text-anchor="middle" class="emb">${NEXT}</text><text x="40" y="45" text-anchor="middle" class="yr">${NEXT}</text></svg>`;
};

const STAMP = `<svg class="stamp" viewBox="0 0 64 120" aria-hidden="true"><defs>
  <linearGradient id="wood" x1="0" x2="1"><stop offset="0" stop-color="#5a3219"/><stop offset=".45" stop-color="#9a6438"/><stop offset="1" stop-color="#3f2210"/></linearGradient>
  <linearGradient id="brass" x1="0" x2="1"><stop offset="0" stop-color="#8a6a22"/><stop offset=".45" stop-color="#f1d38a"/><stop offset="1" stop-color="#7a5a18"/></linearGradient></defs>
  <ellipse cx="32" cy="15" rx="13" ry="12" fill="url(#wood)"/><path d="M25 24 Q32 30 39 24 L37 72 H27Z" fill="url(#wood)"/>
  <rect x="18" y="70" width="28" height="9" rx="3" fill="url(#brass)"/><path d="M14 79 H50 L52 114 Q32 119 12 114Z" fill="url(#brass)"/></svg>`;

const envelope = (lines, cls, caption) => `<div class="sealing ${cls}" id="sealing">
  <div class="env">
    <div class="env-back"></div>
    <div class="letter">${lines.map(l => `<p>${esc(l)}</p>`).join('')}</div>
    <svg class="env-front" viewBox="0 0 240 150" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0 L120 82 L240 0 V150 H0Z"/><path class="fold" d="M0 150 L104 72 M240 150 L136 72"/></svg>
    <svg class="env-flap" viewBox="0 0 240 92" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0 H240 L120 90Z"/></svg>
    ${wax('wax big')}${STAMP}
  </div>
  <p class="seal-caption">${caption}</p>
</div>`;

// Was auf dem Briefbogen steht: die Vorhersagen und Stichworte zum Rest
function capsuleLines(s) {
  const lines = (s.predictions || []).map(x => String(x).trim()).filter(Boolean);
  if (String(s.futureSay || '').trim()) lines.push('Was ich in einem Jahr sagen will');
  if (String(s.letter || '').trim()) lines.push('Ein Brief an mich');
  if ((s.tips || []).some(x => String(x).trim())) lines.push('Meine Tipps für die Gruppe');
  return lines.length ? lines.slice(0, 5) : ['…', '…', '…'];
}
const secretNow = () => Object.fromEntries(flowQuestions().filter(q => q.sealed).map(q => [q.id, ans(q)]));

// ---------- Ansichten ----------
const head = st => `<div class="meta"><span>${st.label}</span><span>${esc(yr(st.q.part))}</span></div>
  <div class="progress" style="--n:${st.of}" aria-hidden="true">${Array.from({ length: st.of }, (_, i) => `<i class="${i < st.nr ? 'on' : ''}"></i>`).join('')}</div>`;
const nav = (next = 'Weiter') => `<div class="nav"><button class="btn ghost" type="button" data-act="prev">Zurück</button><button class="btn" type="button" data-act="next">${next}</button></div>`;
const sealedText = `Versiegelt. Erst an Silvester ${NEXT} lässt sich der Umschlag wieder öffnen.`;
const sealedNav = `<button class="btn ghost" type="button" data-act="unseal">Nochmal ändern</button><button class="btn" type="button" data-act="next">Zur Jahreskarte</button>`;

function prevBlock(q) {
  const p = state.prev;
  if (!p || q.sealed || p.answers?.[q.id] == null) return '';
  const v = p.answers[q.id];
  const text = q.type === 'curve' ? v.map((x, i) => `${QUARTERS[i]}: ${x}`).join(' · ')
    : q.id === 'more' ? `Mehr: ${v[0] || '–'} · Weniger: ${v[1] || '–'}`
    : Array.isArray(v) ? v.filter(x => String(x).trim()).join(' · ') : String(v);
  if (!String(text).trim()) return '';
  return `<details class="prev"><summary>Deine Antwort von ${p.year}</summary><p>${esc(text)}</p></details>`;
}

function qView(st) {
  const q = st.q, a = ans(q), title = yr(q.q);
  let body;
  if (q.type === 'scale') body = `<div class="big" id="scoreOut">${a}</div>
    <input type="range" data-id="score" min="1" max="10" value="${a}" aria-label="${esc(title)}">
    <div class="scale-labels"><span>1 · zum Vergessen</span><span>10 · legendär</span></div>`;
  else if (q.type === 'curve') body = `<svg class="curve" id="curve" role="img" aria-label="Stimmungskurve über das Jahr"></svg>
    <div class="quarters">${QUARTERS.map((m, i) => `<label class="quarter"><span>${m}</span><input type="range" min="1" max="10" data-id="curve" data-i="${i}" value="${a[i]}"><output id="qo${i}">${a[i]}</output></label>`).join('')}</div>
    ${state.prev?.answers?.curve ? `<p class="legend"><i></i>${YEAR}<i class="d"></i>${state.prev.year}</p>` : ''}`;
  else if (q.type === 'fields') body = `<div class="fields">${q.fields.map((f, i) => `<label class="f"><span>${f}</span><input type="text" data-id="${q.id}" data-i="${i}" value="${esc(a[i])}" placeholder="${esc(yr(q.ph[i]))}" maxlength="240"></label>`).join('')}</div>`;
  else body = `<textarea data-id="${q.id}"${q.long ? ' class="long"' : ''} aria-label="${esc(title)}" placeholder="${esc(yr(q.ph))}">${esc(a)}</textarea>`;
  return `${head(st)}<h2>${esc(title)}</h2>${q.lead ? `<p class="lead">${esc(yr(q.lead))}</p>` : ''}
    ${q.sealed ? `<p class="badge">${wax('wax tiny')}<span>Kommt in die Zeitkapsel</span></p>` : ''}${body}${prevBlock(q)}${nav()}`;
}

const views = {
  intro: () => `<p class="hint">Silvester ${YEAR}</p><h1>Dein Jahr ${YEAR}</h1>
    <p class="lead">15 Fragen, etwa eine halbe Stunde, danach eine freiwillige Bonusrunde. Nimm dir Zeit, es gibt keine falschen Antworten. Am Ende bekommst du deine Jahreskarte als PDF, und ein Teil davon bleibt bis Silvester ${NEXT} versiegelt.</p>
    <label class="f"><span>Wie heißt du?</span><input type="text" id="name" data-name value="${esc(state.name)}" placeholder="Dein Name" autocomplete="given-name" maxlength="60"></label>
    <div class="nav">${state.max > 0
      ? `<button class="btn ghost" type="button" data-act="reset">Neu anfangen</button><button class="btn" type="button" data-act="resume">Weitermachen</button>`
      : `<span></span><button class="btn" type="button" data-act="next">Los geht's</button>`}</div>
    <div class="upload"><p class="hint">Hast du eine Jahreskarte vom letzten Silvester?</p>
      <label class="btn ghost file">Zeitkapsel öffnen<input type="file" id="file" accept="application/pdf,.pdf"></label></div>
    <p class="error" id="err" hidden></p>`,

  q: qView,

  bonusAsk: () => `<div class="meta"><span>Bonusrunde</span><span>freiwillig</span></div>
    <h2>Lust auf ein paar Fragen mehr?</h2>
    <p class="lead">Acht weitere Fragen, etwa 10 bis 15 Minuten. Drei davon kommen mit in die Zeitkapsel, darunter ein Brief an dein Zukunfts-Ich.</p>
    <div class="choice"><button class="btn" type="button" data-act="bonus-yes">Bonusrunde starten</button>
      <button class="btn ghost" type="button" data-act="bonus-no">Überspringen, weiter zur Zeitkapsel</button></div>
    <div class="nav"><button class="btn ghost" type="button" data-act="prev">Zurück</button></div>`,

  seal: () => `<div class="meta"><span>Zeitkapsel</span><span>bis 31.12.${NEXT}</span></div>
    <h2>Deine Zeitkapsel</h2>
    <p class="lead" id="capLead">${state.sealed ? sealedText : `Alles, was du für ${NEXT} aufgeschrieben hast, kommt jetzt in den Umschlag. Öffnen lässt er sich erst an Silvester ${NEXT}.`}</p>
    ${envelope(capsuleLines(secretNow()), state.sealed ? 'done' : 'ready', `Versiegelt bis 31.12.${NEXT}`)}
    <div class="nav" id="capNav">${state.sealed ? sealedNav : `<button class="btn ghost" type="button" data-act="prev">Zurück</button><button class="btn" type="button" data-act="seal">Versiegeln</button>`}</div>`,

  card: () => {
    const a = state.answers, p = state.prev?.answers ? state.prev : null;
    const words = (a.words || []).filter(w => String(w).trim());
    const hl = [['moment', 'Schönster Moment'], ['proud', 'Am meisten stolz'], ['place', 'Ort des Jahres']].filter(([id]) => String(a[id] || '').trim());
    return `<p class="hint">Silvester ${YEAR}${state.name.trim() ? ` · ${esc(state.name.trim())}` : ''}</p><h1>Deine Jahreskarte</h1>
    ${words.length ? `<p class="words">${words.map(esc).join(' · ')}</p>` : ''}
    <div class="stats"><div class="score">${a.score}<small>/10</small>${p?.answers.score ? `<span class="was">${p.year}: ${p.answers.score}/10</span>` : ''}</div>
      <div><svg class="curve small" id="curve" role="img" aria-label="Stimmungskurve über das Jahr"></svg>${p?.answers.curve ? `<p class="legend"><i></i>${YEAR}<i class="d"></i>${p.year}</p>` : ''}</div></div>
    ${hl.map(([id, t]) => `<h3>${t}</h3><blockquote>${esc(a[id])}</blockquote>`).join('')}
    <div class="seal-row">${wax('wax mini')}<span>${state.sealed ? `Zeitkapsel versiegelt bis 31.12.${NEXT}` : 'Zeitkapsel noch nicht versiegelt'}</span></div>
    <div class="nav">${state.sealed
      ? `<button class="btn ghost" type="button" data-act="edit">Antworten ansehen</button><button class="btn" type="button" data-act="pdf">PDF herunterladen</button>`
      : `<button class="btn ghost" type="button" data-act="prev">Zurück</button><button class="btn" type="button" data-act="toseal">Zeitkapsel versiegeln</button>`}</div>
    <p class="hint">Das PDF enthält alle deine Antworten und die versiegelte Zeitkapsel. Heb es gut auf und lade es an Silvester ${NEXT} hier wieder hoch.</p>
    <p class="error" id="err" hidden></p>
    <div class="nav end"><button class="btn ghost small" type="button" data-act="reset">Von vorn anfangen</button></div>`;
  },
};

function openView() {
  const d = opened, today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.ceil((new Date(d.year + 1, 11, 31) - today) / 864e5), unlocked = d.demo || days <= 0;
  return `<p class="hint">Zeitkapsel von Silvester ${d.year}${d.name ? ` · ${esc(d.name)}` : ''}${d.demo ? ' · Beispiel' : ''}</p>
    <h1>${unlocked ? 'Zeit, sie zu öffnen' : 'Noch versiegelt'}</h1>
    <p class="lead" id="openLead">${unlocked
      ? `Ein Jahr ist vorbei. Brich das Siegel und lies, was ${d.demo ? 'jemand sich' : 'du dir'} an Silvester ${d.year} aufgeschrieben ${d.demo ? 'hat' : 'hast'}.`
      : `Diese Zeitkapsel öffnet sich an Silvester ${d.year + 1}. Noch ${days} ${days === 1 ? 'Tag' : 'Tage'}.`}</p>
    ${envelope(['…', '…', '…'], 'done', `Versiegelt bis 31.12.${d.year + 1}`).replaceAll(`>${NEXT}</text>`, `>${d.year + 1}</text>`)}
    <div id="opened" class="opened" hidden></div>
    <div class="nav" id="openNav"><button class="btn ghost" type="button" data-act="home">Zurück</button>${unlocked
      ? `<button class="btn" type="button" data-act="break">Siegel brechen</button>`
      : `<button class="btn" type="button" data-act="demo">Öffnen als Demo ansehen</button>`}</div>
    ${!d.demo && d.year < YEAR ? `<p class="hint">Deine übrigen Antworten von ${d.year} siehst du ab jetzt bei den Fragen zum Vergleich.</p>` : ''}
    <p class="error" id="err" hidden></p>`;
}

function openedHtml(s, y) {
  const list = arr => (arr || []).filter(x => String(x).trim());
  const preds = list(s.predictions), tips = list(s.tips);
  const items = arr => `<ul class="preds">${arr.map(p => `<li><span>${esc(p)}</span><button class="tick" type="button" data-tick aria-pressed="false">Eingetroffen?</button></li>`).join('')}</ul>`;
  let h = '';
  if (preds.length) h += `<h3>Vorhersagen für ${y + 1}</h3>${items(preds)}`;
  if (String(s.futureSay || '').trim()) h += `<h3>Was du an Silvester ${y + 1} über das Jahr sagen wolltest</h3><blockquote>${esc(s.futureSay)}</blockquote>`;
  if (String(s.letter || '').trim()) h += `<h3>Brief an dich</h3><div class="paper">${esc(s.letter)}</div>`;
  if (tips.length) h += `<h3>Tipps für die Gruppe</h3>${items(tips)}`;
  return h || '<p class="lead">Die Zeitkapsel ist leer.</p>';
}

const demoData = () => ({
  demo: true, year: YEAR - 1, name: '', answers: {},
  secret: {
    predictions: ['Ich laufe meinen ersten Halbmarathon', 'Wir schaffen endlich den gemeinsamen Urlaub', 'Es gibt das erste Konzert auf dem Mond'],
    futureSay: 'Es war ein mutiges Jahr, und ich bin drangeblieben.',
    letter: 'Hallo du,\nwenn du das liest, ist ein Jahr vergangen. Ich hoffe, du hast öfter Ja gesagt, wenn es sich gut angefühlt hat, und Nein, wenn nicht.\n\nBis bald,\ndein Ich von damals',
    tips: ['Wer zieht als Nächstes um? Lena', 'Wer lernt ein Instrument? Jonas', ''],
  },
});

// ---------- Kurve ----------
function drawCurve(svg, vals, prev) {
  const W = svg.clientWidth || 300, H = svg.clientHeight || 170, px = 26, top = 26, bot = H - 30;
  const pts = v => v.map((x, i) => [px + i * (W - 2 * px) / (v.length - 1), bot - (x - 1) / 9 * (bot - top)]);
  const smooth = P => {
    let d = `M${P[0]}`;
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
      d += ` C${[p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]} ${[p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]} ${p2}`;
    }
    return d;
  };
  const P = pts(vals), d = smooth(P);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = `<defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--accent);stop-opacity:.45"/><stop offset="1" style="stop-color:var(--accent);stop-opacity:0"/></linearGradient></defs>
    <line class="base" x1="${px}" x2="${W - px}" y1="${bot}" y2="${bot}"/>
    <path class="area" d="${d} L${P.at(-1)[0]},${bot} L${P[0][0]},${bot} Z" fill="url(#cg)"/>
    ${prev ? `<path class="prevline" d="${smooth(pts(prev))}"/>` : ''}
    <path class="line" d="${d}"/>
    ${P.map((p, i) => `<circle class="dot" cx="${p[0]}" cy="${p[1]}" r="5"/><text x="${p[0]}" y="${p[1] - 12}" text-anchor="middle">${vals[i]}</text><text class="l" x="${p[0]}" y="${H - 8}" text-anchor="middle">${QUARTERS[i]}</text>`).join('')}`;
}
const redrawCurve = () => { const svg = $('#curve'); if (svg) drawCurve(svg, state.answers.curve, state.prev?.answers?.curve || null); };

function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

function showErr(msg) { const el = $('#err'); if (el) { el.textContent = msg; el.hidden = false; } }

function render(animate) {
  if (mode === 'open') card.innerHTML = openView();
  else {
    const list = steps();
    state.step = Math.min(Math.max(0, state.step), list.length - 1);
    const st = list[state.step];
    card.innerHTML = views[st.type](st);
  }
  redrawCurve();
  card.classList.remove('enter');
  if (animate && !reduce) { void card.offsetWidth; card.classList.add('enter'); }
  save();
}

function act(a) {
  if (busy) return;
  const list = steps(), st = list[state.step];
  switch (a) {
    case 'next':
      if (st.type === 'seal' && !state.sealed) return sealUp();
      if (state.step >= list.length - 1) return;
      state.step++;
      state.max = Math.max(state.max, state.step);
      sky.launch(list[state.step].type === 'card' ? 8 : 1);
      break;
    case 'prev': state.step = Math.max(0, state.step - 1); break;
    case 'resume': state.step = Math.min(Math.max(1, state.max), list.length - 1); break;
    case 'bonus-yes': case 'bonus-no': {
      const b = a === 'bonus-yes';
      if (state.bonus !== b) state.sealed = false;
      state.bonus = b;
      state.step++;
      state.max = Math.max(state.max, state.step);
      sky.launch(b ? 2 : 1);
      break;
    }
    case 'seal': return sealUp();
    case 'unseal': state.sealed = false; state.step = list.findIndex(s => s.q?.id === 'predictions'); break;
    case 'toseal': state.step = list.findIndex(s => s.type === 'seal'); break;
    case 'edit': state.step = 1; break;
    case 'pdf': return downloadPdf();
    case 'reset': {
      const b = card.querySelector('[data-act=reset]');
      if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Sicher? Alles wird gelöscht'; return; }
      state = { ...fresh(), prev: state.prev };
      break;
    }
    case 'home': mode = 'flow'; opened = null; state.step = 0; break;
    case 'demo': opened = demoData(); break;
    case 'break': return breakSeal();
    default: return;
  }
  render(true);
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
}

// ---------- Versiegeln: Brief in den Umschlag, Stempel drauf ----------
async function sealUp() {
  const el = $('#sealing'), q = c => el.querySelector(c);
  busy = true;
  card.querySelectorAll('#capNav button').forEach(b => b.disabled = true);
  const done = () => {
    state.sealed = true; save();
    $('#capLead').textContent = sealedText;
    $('#capNav').innerHTML = sealedNav;
    busy = false;
  };
  if (reduce) { el.className = 'sealing done'; return done(); }
  const o = { fill: 'forwards' };
  const letter = q('.letter'), flap = q('.env-flap'), stamp = q('.stamp'), big = q('.wax.big'), cap = q('.seal-caption');
  await letter.animate([{ transform: 'translateY(-96px)' }, { transform: 'translateY(14px)' }], { duration: 750, easing: 'cubic-bezier(.6,0,.3,1)', ...o }).finished;
  flap.style.zIndex = 4;
  await flap.animate([{ transform: 'rotateX(180deg)' }, { transform: 'rotateX(0deg)' }], { duration: 480, easing: 'cubic-bezier(.4,0,.2,1)', ...o }).finished;
  await wait(150);
  await stamp.animate([
    { opacity: 0, transform: 'translateY(-150px) rotate(-20deg)' },
    { opacity: 1, transform: 'translateY(-60px) rotate(-10deg)', offset: .5 },
    { opacity: 1, transform: 'translateY(0) rotate(0deg)' },
  ], { duration: 520, easing: 'cubic-bezier(.55,0,1,.45)', ...o }).finished;
  stamp.animate([{ transform: 'scaleY(1)' }, { transform: 'scale(1.04,.86)' }, { transform: 'scaleY(1)' }], { duration: 240, ...o });
  big.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.2)', offset: .6 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out', ...o });
  card.animate([{ transform: 'none' }, { transform: 'translate(0,4px)' }, { transform: 'translate(-3px,-1px)' }, { transform: 'translate(2px,1px)' }, { transform: 'none' }], { duration: 300 });
  const b = big.getBoundingClientRect();
  sky.pop(b.left + b.width / 2, b.top + b.height / 2);
  await wait(520);
  await stamp.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-110px) rotate(8deg)', opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.2,.7,.3,1)', ...o }).finished;
  q('.wax.big .yr').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, ...o });
  await cap.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 450, ...o }).finished;
  done();
}

// ---------- Öffnen: Siegel bricht, Lasche auf, Brief kommt heraus ----------
async function breakSeal() {
  busy = true;
  const navEl = $('#openNav');
  navEl.querySelectorAll('button').forEach(b => b.disabled = true);
  let secret;
  try { secret = opened.secret || await unsealData(opened.sealed); }
  catch (e) {
    busy = false;
    navEl.querySelectorAll('button').forEach(b => b.disabled = false);
    return showErr('Die Zeitkapsel ließ sich nicht öffnen. Ist die Datei vielleicht beschädigt?');
  }
  const el = $('#sealing'), q = c => el.querySelector(c), env = q('.env');
  q('.letter').innerHTML = capsuleLines(secret).map(l => `<p>${esc(l)}</p>`).join('');
  const show = () => {
    el.hidden = true;
    const box = $('#opened');
    box.innerHTML = openedHtml(secret, opened.year);
    box.hidden = false;
    $('#openLead').textContent = opened.demo ? `So sieht eine geöffnete Zeitkapsel aus. Deine eigene öffnet sich an Silvester ${NEXT}.` : `Das hast du dir an Silvester ${opened.year} aufgeschrieben.`;
    navEl.innerHTML = `<span></span><button class="btn" type="button" data-act="home">Zurück zum Start</button>`;
    busy = false;
    sky.launch(6);
    if (!reduce) box.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 600 });
  };
  if (reduce) return show();
  const o = { fill: 'forwards' }, big = q('.wax.big'), flap = q('.env-flap'), letter = q('.letter');
  await big.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-7deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(0)' }], { duration: 450 }).finished;
  big.style.visibility = 'hidden';
  const half = side => `<div class="half ${side}">${wax('wax')}</div>`.replaceAll(`>${NEXT}</text>`, `>${opened.year + 1}</text>`);
  env.insertAdjacentHTML('beforeend', half('l') + half('r'));
  const [l, r] = env.querySelectorAll('.half');
  const b = l.getBoundingClientRect();
  sky.pop(b.left + b.width / 2, b.top + b.height / 2);
  l.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(-34px,70px) rotate(-40deg)', opacity: 0 }], { duration: 800, easing: 'cubic-bezier(.4,0,.9,.6)', ...o });
  await r.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(34px,80px) rotate(34deg)', opacity: 0 }], { duration: 800, easing: 'cubic-bezier(.4,0,.9,.6)', ...o }).finished;
  const fl = flap.animate([{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(180deg)' }], { duration: 520, easing: 'cubic-bezier(.4,0,.2,1)', ...o });
  await wait(260);
  flap.style.zIndex = 1;
  await fl.finished;
  await letter.animate([{ transform: 'translateY(14px)' }, { transform: 'translateY(-110px)' }], { duration: 750, easing: 'cubic-bezier(.3,0,.2,1)', ...o }).finished;
  await wait(300);
  await el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, ...o }).finished;
  show();
}

// ---------- Verschlüsseln der Zeitkapsel ----------
// Der Schlüssel steckt in der Seite: ein Siegel unter Freunden, kein Tresor.
const PASS = 'silvester-zeitkapsel-v1';
const toB64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };
const fromB64 = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
async function capsuleKey(salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(PASS), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function sealData(obj) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await capsuleKey(salt), enc.encode(JSON.stringify(obj)));
  return { salt: toB64(salt), iv: toB64(iv), data: toB64(new Uint8Array(data)) };
}
async function unsealData(s) {
  const buf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(s.iv) }, await capsuleKey(fromB64(s.salt)), fromB64(s.data));
  return JSON.parse(dec.decode(buf));
}

// ---------- PDF ----------
let pdfLib = null;
const loadPdf = () => pdfLib ||= new Promise((res, rej) => {
  if (window.PDFLib) return res(window.PDFLib);
  const s = document.createElement('script');
  s.src = 'vendor/pdf-lib.min.js';
  s.onload = () => res(window.PDFLib);
  s.onerror = () => { pdfLib = null; rej(new Error('pdf-lib konnte nicht geladen werden')); };
  document.head.append(s);
});

async function buildData() {
  const open = { score: state.answers.score, curve: state.answers.curve }, secret = {};
  for (const q of flowQuestions()) {
    const a = ans(q);
    if (q.sealed) secret[q.id] = a;
    else if (filled(q, a)) open[q.id] = a;
  }
  return { app: 'jahresrueckblick', v: 1, year: YEAR, name: state.name.trim(), created: new Date().toISOString(), bonus: !!state.bonus, answers: open, sealed: await sealData(secret) };
}

// Standardschriften im PDF können nur Westeuropäisch: alles andere (z. B. Emojis) fällt weg
const clean = s => String(s ?? '').replace(/\r/g, '').replace(/[^\n\x20-\x7E\xA0-\xFF€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/g, '');
const seed = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

function wrap(text, font, size, w) {
  const out = [];
  for (const para of clean(text).split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const t = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(t, size) <= w) { line = t; continue; }
      if (line) out.push(line);
      let rest = word;
      while (font.widthOfTextAtSize(rest, size) > w) {
        let k = rest.length;
        while (k > 1 && font.widthOfTextAtSize(rest.slice(0, k), size) > w) k--;
        out.push(rest.slice(0, k));
        rest = rest.slice(k);
      }
      line = rest;
    }
    out.push(line);
  }
  return out;
}

function answerText(q, a) {
  if (q.id === 'more') return `Mehr: ${String(a[0] || '').trim() || '–'}\nWeniger: ${String(a[1] || '').trim() || '–'}`;
  if (Array.isArray(a)) return a.filter(x => String(x).trim()).join('  ·  ');
  return String(a);
}

async function makePdf() {
  const { PDFDocument, StandardFonts, rgb } = await loadPdf();
  const data = await buildData();
  const doc = await PDFDocument.create();
  const F = {
    serif: await doc.embedFont(StandardFonts.TimesRomanBold),
    sans: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
  };
  const C = { bg: rgb(.035, .06, .19), ink: rgb(.96, .95, 1), muted: rgb(.71, .74, .9), gold: rgb(.953, .784, .459), wax: rgb(.85, .62, .25), dark: rgb(.3, .17, .02) };
  const PW = 595.28, PH = 841.89, M = 56, TW = PW - 2 * M;
  let page, y;
  const newPage = () => {
    page = doc.addPage([PW, PH]);
    page.drawRectangle({ x: 0, y: 0, width: PW, height: PH, color: C.bg });
    const r = seed(doc.getPageCount() * 31);
    for (let i = 0; i < 80; i++) page.drawCircle({ x: r() * PW, y: r() * PH, size: r() * .9 + .2, color: C.ink, opacity: .15 + r() * .45 });
    y = PH - M;
  };
  const ensure = h => { if (y - h < M) newPage(); };
  const block = (text, font, size, color, lh = size * 1.45) => {
    for (const line of wrap(text, font, size, TW)) { ensure(lh); y -= lh; if (line) page.drawText(line, { x: M, y, size, font, color }); }
  };
  const section = title => {
    ensure(70); y -= 30;
    page.drawText(clean(title), { x: M, y, size: 16, font: F.serif, color: C.gold });
    y -= 9;
    page.drawLine({ start: { x: M, y }, end: { x: PW - M, y }, thickness: .6, color: C.gold, opacity: .45 });
    y -= 4;
  };
  const qa = q => {
    const a = ans(q);
    if (!filled(q, a)) return;
    ensure(48); y -= 10;
    block(yr(q.q), F.bold, 10, C.muted, 14);
    y -= 3;
    block(answerText(q, a), F.sans, 11.5, C.ink, 16.5);
  };

  newPage();
  const name = clean(state.name.trim());
  page.drawText(`Silvester ${YEAR}`, { x: M, y: y - 10, size: 11, font: F.sans, color: C.muted });
  y -= 52;
  page.drawText(`Jahreskarte ${YEAR}`, { x: M, y, size: 40, font: F.serif, color: C.gold });
  y -= 24;
  const d = new Date();
  page.drawText(`${name ? `von ${name} · ` : ''}erstellt am ${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`, { x: M, y, size: 11, font: F.sans, color: C.muted });

  // Bewertung und Stimmungskurve
  y -= 40;
  const a = state.answers, top = y, h = 120;
  page.drawText(String(a.score), { x: M, y: top - 70, size: 76, font: F.serif, color: C.gold });
  page.drawText('/10', { x: M + F.serif.widthOfTextAtSize(String(a.score), 76) + 6, y: top - 70, size: 18, font: F.sans, color: C.muted });
  page.drawText('Mein Jahr', { x: M, y: top - 96, size: 10, font: F.sans, color: C.muted });
  const cx0 = M + 170, cw = PW - M - cx0, base = top - h + 22, ch = h - 50;
  const pt = (v, i) => ({ x: cx0 + 14 + i * (cw - 28) / 3, y: base + (v - 1) / 9 * ch });
  page.drawLine({ start: { x: cx0, y: base }, end: { x: PW - M, y: base }, thickness: .5, color: C.muted, opacity: .5 });
  const pc = state.prev?.answers?.curve;
  if (pc) for (let i = 0; i < 3; i++) page.drawLine({ start: pt(pc[i], i), end: pt(pc[i + 1], i + 1), thickness: 1.5, color: C.muted, dashArray: [4, 3], opacity: .8 });
  for (let i = 0; i < 3; i++) page.drawLine({ start: pt(a.curve[i], i), end: pt(a.curve[i + 1], i + 1), thickness: 2.5, color: C.gold });
  a.curve.forEach((v, i) => {
    const p = pt(v, i);
    page.drawCircle({ x: p.x, y: p.y, size: 4, color: C.gold });
    page.drawText(String(v), { x: p.x - F.bold.widthOfTextAtSize(String(v), 10) / 2, y: p.y + 9, size: 10, font: F.bold, color: C.ink });
    const lab = clean(QUARTERS[i]);
    page.drawText(lab, { x: p.x - F.sans.widthOfTextAtSize(lab, 9) / 2, y: base - 15, size: 9, font: F.sans, color: C.muted });
  });
  if (pc) page.drawText(`gestrichelt: ${state.prev.year}`, { x: PW - M - F.sans.widthOfTextAtSize(`gestrichelt: ${state.prev.year}`, 8.5), y: top + 4, size: 8.5, font: F.sans, color: C.muted });
  y = top - h - 10;

  if (state.bonus) {
    const w = (a.words || []).filter(x => String(x).trim());
    if (w.length) { y -= 10; block(w.join('  ·  '), F.serif, 20, C.gold, 26); }
  }
  for (const part of ['Rückblick', 'Herausforderungen', 'Menschen', 'Ausblick {next}']) {
    const qs = MAIN.filter(q => q.part === part && filled(q, ans(q)));
    if (!qs.length) continue;
    section(yr(part));
    qs.forEach(qa);
  }
  if (state.bonus && BONUS_OPEN.some(q => q.id !== 'words' && filled(q, ans(q)))) {
    section('Bonusrunde');
    BONUS_OPEN.filter(q => q.id !== 'words').forEach(qa);
  }

  // Zeitkapsel mit gezeichnetem Siegel
  ensure(170); y -= 40;
  const sx = M + 40, sy = y - 44;
  page.drawCircle({ x: sx, y: sy, size: 38, color: C.wax });
  page.drawCircle({ x: sx, y: sy, size: 25, borderColor: C.dark, borderWidth: 1.2, borderOpacity: .7 });
  page.drawText(String(NEXT), { x: sx - F.serif.widthOfTextAtSize(String(NEXT), 14) / 2, y: sy - 5, size: 14, font: F.serif, color: C.dark });
  const tx = M + 100, tw = PW - M - tx;
  let ty = y - 14;
  page.drawText('Zeitkapsel', { x: tx, y: ty, size: 18, font: F.serif, color: C.gold });
  const count = flowQuestions().filter(q => q.sealed && filled(q, ans(q))).length;
  const url = location.href.split('#')[0].split('?')[0];
  const lines = [
    ...wrap(`Versiegelt bis 31.12.${NEXT}. ${count} ${count === 1 ? 'Antwort liegt' : 'Antworten liegen'} verschlüsselt in dieser Datei.`, F.sans, 11, tw),
    ...wrap(`Lade dieses PDF an Silvester ${NEXT} wieder hoch, um die Zeitkapsel zu öffnen:`, F.sans, 11, tw),
  ];
  for (const l of lines) { ty -= 16; page.drawText(l, { x: tx, y: ty, size: 11, font: F.sans, color: C.ink }); }
  for (const l of wrap(url, F.bold, 10.5, tw)) { ty -= 15; page.drawText(l, { x: tx, y: ty, size: 10.5, font: F.bold, color: C.gold }); }
  y = Math.min(ty, sy - 40);

  doc.setTitle(`Jahreskarte ${YEAR}${name ? ` – ${name}` : ''}`);
  doc.setSubject('Jahresrückblick mit Zeitkapsel');
  doc.setCreator('Jahresrückblick');
  doc.setKeywords(['jahresrueckblick', MARK + toB64(enc.encode(JSON.stringify(data)))]);
  return doc.save();
}

async function downloadPdf() {
  const btn = card.querySelector('[data-act=pdf]');
  busy = true;
  btn.disabled = true;
  btn.textContent = 'PDF wird erstellt …';
  try {
    const bytes = await makePdf();
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    const link = document.createElement('a');
    const slug = state.name.trim().replace(/[^\wäöüÄÖÜß-]+/g, '-').replace(/^-|-$/g, '');
    link.href = url;
    link.download = `Jahreskarte-${YEAR}${slug ? `-${slug}` : ''}.pdf`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    btn.textContent = 'Nochmal herunterladen';
    sky.launch(3);
  } catch (e) {
    console.error(e);
    btn.textContent = 'PDF herunterladen';
    showErr('Das PDF konnte nicht erstellt werden. Lade die Seite neu und versuch es noch einmal.');
  }
  btn.disabled = false;
  busy = false;
}

async function readPdf(file) {
  const { PDFDocument } = await loadPdf();
  const doc = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false, ignoreEncryption: true });
  const tok = (doc.getKeywords() || '').split(/\s+/).find(t => t.startsWith(MARK));
  if (!tok) throw new Error('keine Zeitkapsel');
  const data = JSON.parse(dec.decode(fromB64(tok.slice(MARK.length))));
  if (data.app !== 'jahresrueckblick' || !data.sealed) throw new Error('falsches Format');
  return data;
}

// ---------- Eingaben ----------
card.addEventListener('click', e => {
  const t = e.target.closest('[data-tick]');
  if (t) { const on = t.getAttribute('aria-pressed') !== 'true'; t.setAttribute('aria-pressed', on); t.textContent = on ? 'Eingetroffen ✓' : 'Eingetroffen?'; return; }
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled) act(b.dataset.act);
});
card.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.name !== undefined) { state.name = t.value; return save(); }
  const id = t.dataset.id;
  if (!id) return;
  const q = byId[id], val = t.type === 'range' ? +t.value : t.value;
  if (t.dataset.i !== undefined) {
    const arr = [...ans(q)];
    arr[+t.dataset.i] = val;
    state.answers[id] = arr;
  } else state.answers[id] = val;
  if (id === 'score') $('#scoreOut').textContent = t.value;
  if (id === 'curve') { $('#qo' + t.dataset.i).textContent = t.value; redrawCurve(); }
  if (q.sealed) state.sealed = false;
  save();
});
card.addEventListener('change', async e => {
  if (e.target.id !== 'file') return;
  const f = e.target.files[0];
  if (!f) return;
  try {
    const data = await readPdf(f);
    if (data.year < YEAR) { state.prev = { year: data.year, answers: data.answers }; save(); }
    opened = data;
    mode = 'open';
    render(true);
  } catch (err) {
    console.error(err);
    showErr('In dieser Datei steckt keine Zeitkapsel. Nimm das PDF, das du an Silvester hier heruntergeladen hast.');
  }
  e.target.value = '';
});
card.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.target.tagName === 'BUTTON') return;
  if (e.target.tagName === 'TEXTAREA' && !(e.ctrlKey || e.metaKey)) return;
  if (e.target.type === 'file') return;
  e.preventDefault();
  const fields = [...card.querySelectorAll('input[type=text]')];
  const i = fields.indexOf(e.target);
  if (i > -1 && i < fields.length - 1) fields[i + 1].focus();
  else card.querySelector('.nav .btn:not(.ghost):not([disabled])')?.click();
});

// ---------- Himmel: Skyline, Sterne und Feuerwerk ----------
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

new ResizeObserver(redrawCurve).observe(card);

// ---------- Start ----------
function boot(d) {
  let s = d && d.answers ? d : null;
  if (!s) try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (s && s.answers) {
    const f = fresh();
    if (s.year === YEAR) state = { ...f, ...s, answers: { ...f.answers, ...s.answers } };
    else state = { ...f, prev: s.prev || null };
  }
  render(false);
}
window.claude?.hot?.snapshot?.(() => state);
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
}
