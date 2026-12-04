/* 아기 단어 놀이 — iPad PWA */
'use strict';

const $ = (s) => document.querySelector(s);
const stage = $('#stage');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- layout: scale the 1180×820 design stage ---------- */
function fit() {
  const s = Math.min(window.innerWidth / 1180, window.innerHeight / 820);
  stage.style.transform = `translate(-50%, -50%) scale(${s})`;
  stage.style.transformOrigin = 'center center';
  stage.style.left = '50%';
  stage.style.top = '50%';
  stage.style.marginLeft = '0';
  stage.style.position = 'absolute';
  $('#rotate-hint').hidden = window.innerWidth >= window.innerHeight;
}
window.addEventListener('resize', fit);
window.addEventListener('orientationchange', () => setTimeout(fit, 200));
fit();

/* ---------- storage ---------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem('bw.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('bw.' + k, JSON.stringify(v)); } catch {} },
};
const DEFAULTS = { cats: { animals: true, fruits: true, vehicles: true, dinosaurs: true, colors: true, numbers: true, consonants: true, vowels: true, alphabet: true }, match: 'lenient', en: true, rate: 'normal', count: 5, advance: 4 };
const settings = Object.assign({}, DEFAULTS, store.get('settings', {}));
settings.cats = Object.assign({}, DEFAULTS.cats, settings.cats || {});
if (![5, 10].includes(Number(settings.count))) settings.count = 5; // 3 was removed
const saveSettings = () => store.set('settings', settings);

/* ---------- data ---------- */
let DATA = null;
const CAT_COVER = { animals: 'images/animals/dog.webp', fruits: 'images/fruits/apple.webp', vehicles: 'images/vehicles/car.webp', dinosaurs: 'images/dinosaurs/tyrannosaurus.webp',
  colors: 'images/colors/red.webp', numbers: 'images/numbers/n3.webp', consonants: 'images/consonants/g.webp', vowels: 'images/vowels/a.webp', alphabet: 'images/alphabet/a.webp' };

/* ---------- sound effects (Web Audio) ---------- */
let actx = null;
function audio() {
  if (!actx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    actx = new AC();
  }
  if (actx.state !== 'running') { try { actx.resume(); } catch {} } // iOS: 'suspended' or 'interrupted'
  return actx;
}
function tone(freq, at, dur, { type = 'sine', gain = 0.25, to = null } = {}) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + at;
  const o = a.createOscillator(); const g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.05);
}
const sfx = {
  ding() { tone(1320, 0, 0.25, { gain: 0.18 }); },
  dingdongdaeng() { tone(784, 0, 0.35); tone(659, 0.28, 0.35); tone(1047, 0.56, 0.7, { gain: 0.3 }); },
  boing() { tone(520, 0, 0.35, { to: 300, gain: 0.15, type: 'triangle' }); },
  clap(len = 1.2) {
    const a = audio(); if (!a) return;
    for (let i = 0; i < 18; i++) {
      const at = Math.random() * len;
      const buf = a.createBuffer(1, a.sampleRate * 0.06, a.sampleRate);
      const d = buf.getChannelData(0);
      for (let j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / d.length, 3);
      const src = a.createBufferSource(); src.buffer = buf;
      const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500 + Math.random() * 1500;
      const g = a.createGain(); g.gain.value = 0.35;
      src.connect(f).connect(g).connect(a.destination);
      src.start(a.currentTime + 0.7 + at);
    }
  },
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.14, 0.3)); tone(1047, 0.6, 0.8, { gain: 0.3 }); },
};

/* ---------- text to speech ---------- */
const synth = window.speechSynthesis;
let voices = [];
function loadVoices() { voices = synth ? synth.getVoices() : []; }
if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }
// novelty / robotic voices that ship with Apple devices: never use them for a child
const BAD_VOICE = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley/i;
const GOOD_VOICE = { 'en': ['samantha', 'ava', 'allison', 'susan', 'nicky', 'zoe', 'joelle', 'evan', 'nathan', 'tom', 'aaron'], 'ko': ['yuna', 'sora', 'minsu', 'jian', 'suhyun'] };
function voiceScore(v, lang) {
  const vl = (v.lang || '').replace('_', '-');
  const name = (v.name || '').toLowerCase();
  let sc = 0;
  if (vl === lang) sc += 50;
  if (/premium/.test(name) || /premium/.test(v.voiceURI || '')) sc += 30;
  else if (/enhanced/.test(name) || /enhanced/.test(v.voiceURI || '')) sc += 20;
  const prefs = GOOD_VOICE[lang.slice(0, 2)] || [];
  const k = prefs.findIndex((p) => name.includes(p));
  if (k >= 0) sc += 20 - k;
  if (v.localService) sc += 2;
  return sc;
}
const voiceCache = {};
function pickVoice(lang) {
  if (voiceCache[lang] && voices.includes(voiceCache[lang])) return voiceCache[lang];
  const base = lang.slice(0, 2);
  const list = voices.filter((v) => v.lang && v.lang.replace('_', '-').toLowerCase().startsWith(base) && !BAD_VOICE.test(v.name || ''));
  list.sort((a, b) => voiceScore(b, lang) - voiceScore(a, lang));
  return (voiceCache[lang] = list[0] || null);
}
let speakToken = 0;
function speak(text, lang = 'ko-KR') {
  return new Promise((resolve) => {
    if (!synth || !text) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    const v = pickVoice(lang); if (v) u.voice = v;
    const en = lang.startsWith('en');
    // English is a second language for the child: slower and at natural pitch so each sound is clear
    u.rate = en ? (settings.rate === 'slow' ? 0.6 : 0.72) : (settings.rate === 'slow' ? 0.75 : 0.95);
    u.pitch = en ? 1.0 : 1.1;
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    u.onend = finish; u.onerror = finish;
    setTimeout(finish, 1500 + text.length * 450); // iOS sometimes never fires onend
    synth.speak(u);
  });
}
async function say(...parts) {
  const my = ++speakToken;
  if (synth) synth.cancel();
  for (const p of parts) {
    if (my !== speakToken) return false;
    if (typeof p === 'number') { await sleep(p); continue; }
    if (Array.isArray(p)) await speak(p[0], p[1]); else await speak(p);
  }
  return my === speakToken; // false when something else started talking meanwhile
}
function hush() { speakToken++; if (synth) synth.cancel(); }

/* ---------- Korean matching ---------- */
const norm = (s) => (s || '').toLowerCase().normalize('NFC').replace(/[^0-9a-z가-힣]/g, '');
const syllables = (s) => [...(s || '').replace(/\s/g, '')];
// ㅔ/ㅐ, ㅖ/ㅒ sound the same in everyday Korean, so treat them as one vowel
const VOWEL_SAME = { 5: 1, 7: 3 };
function jamo(s) {
  const out = [];
  for (const ch of s) {
    const c = ch.charCodeAt(0) - 0xac00;
    if (c >= 0 && c < 11172) {
      const v = Math.floor((c % 588) / 28);
      out.push('c' + Math.floor(c / 588), 'v' + (VOWEL_SAME[v] ?? v));
      if (c % 28) out.push('j' + (c % 28));
    } else out.push(ch);
  }
  return out;
}
function edit(a, b) {
  const m = a.length, n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
const CHO_GROUP = [0, 0, 2, 3, 3, 5, 6, 7, 7, 9, 9, 11, 12, 12, 12, 0, 3, 7, 18]; // ㄱㄲㅋ, ㄷㄸㅌ, ㅂㅃㅍ, ㅅㅆ, ㅈㅉㅊ
function similarFirst(x, y) {
  const a = jamo(x)[0], b = jamo(y)[0];
  if (a === b) return true;
  if (!a || !b || a[0] !== 'c' || b[0] !== 'c') return false;
  return CHO_GROUP[+a.slice(1)] === CHO_GROUP[+b.slice(1)];
}
const PARTICLE = /^(야|이야|요|이요|예요|이에요|다|이다|네)$/;
const sameJamo = (a, b) => jamo(a).join() === jamo(b).join();
// 정답 판정: 글자 수가 같아야 하고, 비슷한 발음은 자모 1~2개 차이까지만 봐줌
function matchOne(heard, target, mode) {
  const a = norm(heard), t = norm(target);
  if (!a || !t) return false;
  if (sameJamo(a, t)) return true;
  // the whole word said, optionally followed by a particle: "사과야", "곰이요"
  if (a.startsWith(t) && PARTICLE.test(a.slice(t.length))) return true;
  if (mode === 'strict') return false;
  const isLatin = /^[a-z]+$/.test(t);
  if (isLatin) return t.length >= 3 && a.includes(t);
  if (!/^[가-힣]+$/.test(t)) return false; // digits ("10") and mixed text: exact only, so "11" is not 열
  const tc = [...t], L = tc.length;
  if (L >= 2 && a.includes(t)) return true; // "이건 사과" — the full word appears
  if (L === 1) return false; // 한 글자 단어는 정확히 그 글자일 때만 (배, 곰, 감, 귤)
  const tj = jamo(t);
  const allowed = mode === 'lenient' ? (L === 2 ? 1 : 2) : (L === 2 ? 0 : 1);
  if (!allowed) return false;
  const chars = [...a];
  // compare only windows with the same number of syllables as the answer
  for (let i = 0; i + L <= chars.length; i++) {
    const win = chars.slice(i, i + L);
    if (!similarFirst(win[0], tc[0])) continue; // first sound must match (ㄱ/ㅋ/ㄲ 같은 비슷한 소리는 봐줌)
    if (edit(jamo(win.join('')), tj) <= allowed) return true;
  }
  return false;
}
const namesOf = (w) => [w.ko, ...(w.aliases || []), w.en].map(norm).filter(Boolean);
// said exactly this word, optionally with a particle ("사과", "사과야")
const exactly = (h, t) => sameJamo(h, t) || (h.startsWith(t) && PARTICLE.test(h.slice(t.length)));
const longEnough = (n) => (/^[가-힣]+$/.test(n) ? n.length >= 2 : n.length >= 3);
function isCorrect(alts, word) {
  const targets = [word.ko, ...(word.aliases || []), word.en];
  const own = namesOf(word);
  // other words of the same tab: saying one of those is not this answer
  // (돌고래 is not 고래, 에이치 is not 에이, 트랙터 is not 트럭)
  const others = DATA ? DATA.words.filter((o) => o.category === word.category && o !== word).flatMap(namesOf) : [];
  return alts.some((raw) => {
    const h = norm(raw);
    if (!h) return false;
    if (own.some((t) => exactly(h, t))) return true;
    if (others.some((o) => exactly(h, o))) return false;
    if (others.some((o) => longEnough(o) && h.includes(o) && !own.some((t) => t.includes(o)))) return false;
    return targets.some((t) => matchOne(raw, t, settings.match));
  });
}

/* ---------- speech recognition ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let activeRec = null, activeFinish = null;
function listen(word, { silenceMs = 5000, maxMs = 9000 } = {}) {
  return new Promise((resolve) => {
    if (!SR) return resolve({ alts: [], error: 'unsupported' });
    const rec = new SR();
    activeRec = rec;
    rec.lang = 'ko-KR';
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 5;
    const alts = new Set();
    let error = null, done = false, gotSound = false;
    const finish = (matched) => {
      if (done) return; done = true;
      clearTimeout(t1); clearTimeout(t2);
      if (activeRec === rec) { activeRec = null; activeFinish = null; }
      try { rec.abort(); } catch {}
      resolve({ alts: [...alts], error, matched: !!matched });
    };
    activeFinish = () => { error = error || 'aborted'; finish(false); };
    rec.onresult = (e) => {
      gotSound = true;
      for (let i = 0; i < e.results.length; i++) for (let j = 0; j < e.results[i].length; j++) {
        const tr = e.results[i][j].transcript; if (tr && tr.trim()) alts.add(tr.trim());
      }
      if (word && isCorrect([...alts], word)) finish(true);
    };
    rec.onspeechstart = () => { gotSound = true; };
    rec.onerror = (e) => { error = e.error; };
    rec.onend = () => finish(word && isCorrect([...alts], word));
    const t1 = setTimeout(() => { if (!gotSound) { error = error || 'no-speech'; finish(false); } }, silenceMs);
    const t2 = setTimeout(() => { try { rec.stop(); } catch {} setTimeout(() => finish(word && isCorrect([...alts], word)), 1200); }, maxMs);
    try { rec.start(); } catch (err) { error = 'start-failed'; finish(false); }
  });
}
function stopListening() { if (activeFinish) activeFinish(); }

/* ---------- screens ---------- */
let shownAt = 0;
function show(id) {
  document.querySelectorAll('.screen').forEach((s) => { s.hidden = s.id !== 'screen-' + id; });
  shownAt = performance.now();
}
// a toddler's double tap must not hit the button that appears in the same spot on the next screen
// (다음 → 맞았어요 (부모) on the quiz, 맞았어요 → 다음 on the answer screen)
stage.addEventListener('click', (e) => {
  if (performance.now() - shownAt < 450 && e.target.closest('button')) { e.stopPropagation(); e.preventDefault(); }
}, true);
function stars(el, spots) {
  el.innerHTML = spots.map(([x, y, s], i) =>
    `<svg style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;animation-delay:${i * 0.07}s"><use href="#i-star"/></svg>`).join('');
}
const STARS_CORRECT = [[80, 150, 56], [480, 190, 44], [1000, 160, 64], [920, 380, 36], [70, 620, 40], [500, 640, 52]];
const STARS_SMALL = [[80, 170, 32], [1000, 180, 36], [500, 650, 30]];
const STARS_DONE = [[150, 90, 90], [940, 80, 110], [56, 340, 48], [1070, 360, 52], [110, 620, 40], [1020, 620, 46]];

/* ---------- home ---------- */
function renderHome() {
  const cats = Object.keys(DATA.categories).filter((c) => settings.cats[c]);
  $('#cats').innerHTML = cats.map((c) =>
    `<button class="cat" data-cat="${c}"><div class="art"><img src="${CAT_COVER[c]}" alt=""></div><span>${DATA.categories[c].ko}</span></button>`).join('');
  $('#cats').style.gap = cats.length < 3 ? '72px' : cats.length > 4 ? '' : cats.length > 3 ? '28px' : '40px';
  $('#cats').classList.toggle('four', cats.length === 4);
  $('#cats').classList.toggle('grid', cats.length > 4);
}
function goHome(talk = true) {
  cancelAutoNext(); game.loop++; hush(); hear.stop(); stopListening();
  renderHome(); show('home');
  if (talk) say('뭐랑 놀까?');
}
$('#cats').addEventListener('click', (e) => {
  const b = e.target.closest('.cat'); if (!b) return;
  audio();
  startRound(b.dataset.cat);
});

/* ---------- round ---------- */
const game = { cat: null, words: [], i: 0, attempts: 0, results: [], busy: false, loop: 0 };
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function pickWords(cat) {
  const all = DATA.words.filter((w) => w.category === cat);
  const n = Math.min(Number(settings.count) || 5, all.length);
  const last = new Set(store.get('last.' + cat, []));
  const fresh = shuffle(all.filter((w) => !last.has(w.id)));
  const old = shuffle(all.filter((w) => last.has(w.id)));
  return shuffle([...fresh, ...old].slice(0, n));
}
function startRound(cat) {
  game.cat = cat;
  game.words = pickWords(cat);
  store.set('last.' + cat, game.words.map((w) => w.id));
  game.words.forEach((w) => { const im = new Image(); im.src = w.image; });
  game.i = 0; game.results = [];
  showQuestion();
}
function renderProgress(el) {
  el.classList.toggle('many', game.words.length > 5);
  el.innerHTML = game.words.map((_, k) =>
    `<i class="${k < game.i || (k === game.i && game.results[k] != null) ? 'done' : ''} ${k === game.i ? 'now' : ''}"></i>`).join('');
}
function renderSyllables(word, reveal = 0) {
  const syl = syllables(word.ko);
  $('#syllables').innerHTML = syl.map((ch, k) =>
    k < reveal ? `<b class="reveal">${ch}</b>` : '<b></b>').join('');
}
function setListening(on) {
  $('#btn-mic').classList.toggle('listening', on);
  $('#screen-quiz').classList.toggle('listening', on);
}
function onQuiz() { return !$('#screen-quiz').hidden; }
/* ---------- continuous listener for the quiz ----------
   One recognition session stays open for the whole picture (continuous mode).
   If Safari ends it anyway, it is restarted quietly in the background while the
   screen keeps showing "listening", so the child never sees it switch off and on. */
const hear = {
  rec: null, active: false, word: null, muted: false, ignoreBelow: 0, seen: 0,
  handled: new Set(), settleTimer: null, restarts: [], lastHeard: 0, idleTimer: null,
  start(word) {
    this.word = word; this.handled.clear(); this.ignoreBelow = 0; this.seen = 0; this.muted = false;
    this.lastHeard = Date.now();
    if (!SR) { $('#heard').textContent = '이 브라우저는 음성 인식을 지원하지 않아요. 아이가 말하면 "맞았어요"를 눌러 주세요.'; return; }
    this.active = true; setListening(true);
    if (!this.rec) this.open();
    this.watchIdle();
  },
  open() {
    const rec = new SR();
    rec.lang = 'ko-KR'; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 5;
    rec.onresult = (e) => this.onResult(rec, e);
    rec.onerror = (e) => { rec._err = e.error; };
    rec.onend = () => this.onEnd(rec);
    this.rec = rec; this.handled.clear(); this.ignoreBelow = 0; this.seen = 0;
    try { rec.start(); } catch { rec._err = 'start-failed'; setTimeout(() => this.onEnd(rec), 0); }
  },
  onEnd(rec) {
    if (rec !== this.rec) return;
    this.rec = null; clearTimeout(this.settleTimer);
    if (!this.active) return;
    // a session that ends mid-word: judge what was heard so far instead of dropping it
    const pending = this.pending; this.pending = null;
    if (pending && !this.muted) { wrong(pending); if (!this.active) return; }
    const err = rec._err;
    if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(err)) {
      this.stop();
      $('#heard').textContent = '마이크를 쓸 수 없어요. 노란 마이크 버튼을 눌러 주세요. (계속 안 되면 설정 > 앱 > Safari > 마이크 확인)';
      return;
    }
    // quiet restart; back off a little if Safari keeps ending it right away
    const now = Date.now();
    this.restarts = this.restarts.filter((t) => now - t < 5000); this.restarts.push(now);
    setTimeout(() => { if (this.active && !this.rec) this.open(); }, this.restarts.length > 4 ? 1200 : 120);
  },
  onResult(rec, e) {
    if (rec !== this.rec || !this.active) return;
    this.seen = Math.max(this.seen, e.results.length);
    for (let i = e.resultIndex; i < e.results.length; i++) {
      if (i < this.ignoreBelow || this.handled.has(i)) continue;
      const r = e.results[i];
      const alts = [];
      for (let j = 0; j < r.length; j++) { const t = (r[j].transcript || '').trim(); if (t) alts.push(t); }
      if (!alts.length) continue;
      if (this.muted) continue;
      this.lastHeard = Date.now();
      const clean = alts.filter((t) => !isOwnEcho(t));
      if (clean.length) $('#heard').textContent = '들린 말: ' + clean.slice(0, 3).join(', ');
      if (isCorrect(clean, this.word)) { this.handled.add(i); return correct(); }
      clearTimeout(this.settleTimer); this.pending = null;
      if (r.isFinal) { this.handled.add(i); if (clean.length) wrong(clean); return; }
      if (clean.length) this.pending = clean;
      // Safari sometimes never marks a result final in continuous mode: settle it after a pause
      this.settleTimer = setTimeout(() => {
        if (!this.active || this.muted || this.handled.has(i)) return;
        this.handled.add(i); this.pending = null; if (clean.length) wrong(clean);
      }, 1600);
    }
  },
  // ignore everything heard while the app itself is talking
  mute() { this.muted = true; this.pending = null; clearTimeout(this.settleTimer); },
  unmute() { if (!this.active) return; this.ignoreBelow = this.seen; this.muted = false; this.lastHeard = Date.now(); },
  watchIdle() {
    clearInterval(this.idleTimer);
    this.idleTimer = setInterval(() => {
      if (!this.active) return clearInterval(this.idleTimer);
      if (Date.now() - this.lastHeard > 90000) { this.stop(); } // 1분 30초 동안 조용하면 쉬기 (마이크 버튼으로 다시)
    }, 5000);
  },
  stop() {
    this.active = false; this.muted = false; this.pending = null; clearTimeout(this.settleTimer); clearInterval(this.idleTimer);
    setListening(false);
    const rec = this.rec; this.rec = null;
    if (rec) { try { rec.abort(); } catch {} }
  },
};
async function speakWhileListening(...parts) {
  const my = game.loop;
  hear.mute();
  await say(...parts);
  await sleep(500); // let the room go quiet before listening again
  if (my === game.loop && onQuiz()) hear.unmute();
}

function showQuestion() {
  const w = game.words[game.i];
  game.attempts = 0; game.loop++;
  hush();
  show('quiz');
  $('#quiz-title').textContent = '';
  $('#heard').textContent = '';
  const img = $('#quiz-img'); img.src = w.image; img.alt = '';
  const wrap = $('#quiz-img-wrap'); wrap.classList.remove('pop', 'shake'); void wrap.offsetWidth; wrap.classList.add('pop');
  renderSyllables(w, 0);
  renderProgress($('#progress'));
  hear.start(w); // listen right away: no waiting for a spoken prompt
}
// what the app itself says; if the mic picks it up, ignore it
const OWN_PROMPTS = ['이게뭘까', '다시해볼까', '말해볼까', '뭐랑놀까'];
const isOwnEcho = (t) => { const n = norm(t); return OWN_PROMPTS.some((p) => n.includes(p)); };

function onMic() {
  audio();
  if (hear.active) return;
  hush(); hear.start(game.words[game.i]);
}
function wrong() {
  const w = game.words[game.i];
  game.attempts++;
  if (game.attempts >= 3) { revealAnswer(); return; }
  const syl = syllables(w.ko);
  const reveal = syl.length === 1 ? (game.attempts >= 2 ? 1 : 0) : Math.min(game.attempts, syl.length - 1);
  renderSyllables(w, reveal);
  const hint = syl.slice(0, reveal).join('');
  const t = $('#quiz-title'); t.textContent = ''; void t.offsetWidth; t.textContent = hint ? hint + '…?' : '다시 해볼까?';
  const wrap = $('#quiz-img-wrap'); wrap.classList.remove('shake', 'pop'); void wrap.offsetWidth; wrap.classList.add('shake');
  sfx.boing();
  speakWhileListening(200, '다시 해볼까?', ...(hint ? [200, hint + '?'] : []));
}
function fillAnswer(w) {
  $('#answer-img').src = w.image;
  const ko = $('#answer-ko'), en = $('#answer-en');
  ko.textContent = w.ko; en.textContent = w.en;
  ko.classList.toggle('long', syllables(w.ko).length >= 4);
  en.classList.toggle('long', w.en.length >= 9);
  // very long names (파키케팔로사우루스) shrink to fit the 560px answer column
  const kn = syllables(w.ko).length;
  ko.style.fontSize = kn > 5 ? Math.min(104, Math.floor(540 / (kn * 0.8))) + 'px' : '';
  en.style.fontSize = w.en.length > 11 ? Math.min(60, Math.floor(540 / (w.en.length * 0.56))) + 'px' : '';
  ko.classList.remove('show'); en.classList.remove('show');
  $('#btn-next').classList.remove('bounce'); cancelAutoNext();
}
async function readAnswer(w, my) {
  const ko = $('#answer-ko'), en = $('#answer-en');
  ko.classList.add('show');
  if (!await say(w.ko + '!')) return; // 다시 듣기 / 다음 took over
  if (my !== game.i || $('#screen-answer').hidden) return;
  if (w.en) en.classList.add('show');
  if (settings.en && w.en && !await say([w.en + '!', 'en-US'])) return;
  if (my !== game.i || $('#screen-answer').hidden) return;
  $('#btn-next').classList.add('bounce');
  startAutoNext();
}
/* 정답을 읽어준 뒤 몇 초 지나면 저절로 다음 그림으로 */
let autoNextTimer = null;
function cancelAutoNext() {
  clearTimeout(autoNextTimer); autoNextTimer = null;
  const btn = $('#btn-next'); btn.classList.remove('counting'); btn.style.removeProperty('--wait');
}
function startAutoNext() {
  cancelAutoNext();
  const sec = Number(settings.advance) || 0;
  if (!sec) return;
  const btn = $('#btn-next');
  btn.style.setProperty('--wait', sec + 's');
  void btn.offsetWidth; btn.classList.add('counting');
  const my = game.i;
  autoNextTimer = setTimeout(() => { autoNextTimer = null; if (my === game.i && !$('#screen-answer').hidden) next(); }, sec * 1000);
}
async function correct() {
  game.loop++; hush(); hear.stop();
  const w = game.words[game.i];
  game.results[game.i] = true;
  fillAnswer(w);
  const scr = $('#screen-answer'); scr.classList.remove('reveal');
  $('#answer-title').textContent = '딩동댕!';
  renderProgress($('#progress2'));
  show('answer');
  stars($('#stars'), STARS_CORRECT);
  sfx.dingdongdaeng(); sfx.clap(1.0);
  const my = game.i;
  await sleep(1300);
  if (my === game.i && !scr.hidden) readAnswer(w, my);
}
async function revealAnswer() {
  game.loop++; hush(); hear.stop();
  const w = game.words[game.i];
  game.results[game.i] = false;
  fillAnswer(w);
  const scr = $('#screen-answer'); scr.classList.add('reveal');
  $('#answer-title').textContent = '';
  renderProgress($('#progress2'));
  show('answer');
  stars($('#stars'), STARS_SMALL);
  const my = game.i;
  await sleep(500);
  if (my === game.i && !scr.hidden) readAnswer(w, my);
}
function next() {
  cancelAutoNext(); hush();
  game.i++;
  if (game.i < game.words.length) showQuestion(); else finish();
}
function finish() {
  show('done');
  stars($('#stars-done'), STARS_DONE);
  const got = game.words.filter((_, k) => game.results[k]);
  const list = got.length ? got : game.words;
  const st = $('#stickers');
  st.classList.toggle('many', list.length > 5);
  st.innerHTML = list.map((w, k) =>
    `<button class="sticker" data-k="${game.words.indexOf(w)}" style="animation-delay:${0.3 + k * 0.15}s"><img src="${w.image}" alt=""></button>`).join('');
  sfx.fanfare(); sfx.clap(1.4);
  say(900, '다 했어요!', 200, '잘했어요!');
}

/* quiz controls */
$('#btn-mic').addEventListener('click', onMic);
$('#btn-replay').addEventListener('click', () => speakWhileListening('이게 뭘까?'));
$('#quiz-img-wrap').addEventListener('click', () => speakWhileListening('이게 뭘까?'));
$('#btn-home').addEventListener('click', () => goHome());
$('#btn-home2').addEventListener('click', () => goHome());
$('#btn-parent-ok').addEventListener('click', () => correct());
$('#btn-next').addEventListener('click', next);
$('#btn-listen-again').addEventListener('click', async () => {
  const w = game.words[game.i], my = game.i;
  cancelAutoNext();
  $('#answer-ko').classList.add('show'); if (w.en) $('#answer-en').classList.add('show');
  $('#btn-next').classList.add('bounce');
  await say(w.ko + '!', ...(settings.en && w.en ? [[w.en + '!', 'en-US']] : []));
  if (my === game.i && !$('#screen-answer').hidden && !autoNextTimer) startAutoNext();
});
$('#btn-again').addEventListener('click', () => startRound(game.cat));
$('#btn-done-home').addEventListener('click', () => goHome());
$('#stickers').addEventListener('click', (e) => {
  const b = e.target.closest('.sticker'); if (!b) return;
  const w = game.words[+b.dataset.k];
  say(w.ko + '!', ...(settings.en && w.en ? [[w.en + '!', 'en-US']] : []));
});

/* ---------- iPad sleep / app switch ----------
   Safari stops the mic and speech in the background; pause cleanly and pick up again on return. */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    hush(); cancelAutoNext();
    if (hear.active) { hear.stop(); hear.paused = true; }
    return;
  }
  audio();
  if (hear.paused && onQuiz()) { hear.paused = false; hear.start(game.words[game.i]); }
  else if (!$('#screen-answer').hidden) {
    $('#answer-ko').classList.add('show'); if (game.words[game.i]?.en) $('#answer-en').classList.add('show');
    $('#btn-next').classList.add('bounce'); startAutoNext();
  }
  hear.paused = false;
});

/* ---------- parent lock: 3-second long press ---------- */
(function lock() {
  const btn = $('#btn-lock'); let t = null;
  const cancel = () => { clearTimeout(t); t = null; btn.classList.remove('holding'); };
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault(); btn.classList.add('holding');
    t = setTimeout(() => { cancel(); openSettings(); }, 3000);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, cancel));
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
})();

/* ---------- settings ---------- */
function renderSettings() {
  $('#set-cats').innerHTML = Object.keys(DATA.categories).map((c) =>
    `<button class="chip ${settings.cats[c] ? 'on' : ''}" data-c="${c}">${settings.cats[c] ? '✓ ' : ''}${DATA.categories[c].ko}</button>`).join('');
  document.querySelectorAll('.seg').forEach((seg) => {
    const v = String(settings[seg.dataset.key]);
    seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
  });
  $('#set-en').classList.toggle('on', !!settings.en);
  $('#set-en').setAttribute('aria-checked', String(!!settings.en));
  const standalone = window.navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  $('#support-info').textContent = [
    SR ? '음성 인식: 사용 가능' : '음성 인식: 이 화면에서는 지원 안 됨',
    synth ? `읽어주기: 한국어 ${pickVoice('ko-KR')?.name || '없음'}, 영어 ${pickVoice('en-US')?.name || '없음'}` : '읽어주기: 지원 안 됨',
    standalone ? '홈 화면 앱으로 실행 중' : 'Safari에서 실행 중',
    `버전 ${APP_VERSION}`,
  ].join(' · ');
}
function openSettings() { game.loop++; hear.stop(); stopListening(); hush(); loadVoices(); renderSettings(); show('settings'); }
$('#btn-close-settings').addEventListener('click', () => goHome(false));
$('#set-cats').addEventListener('click', (e) => {
  const b = e.target.closest('.chip'); if (!b) return;
  const c = b.dataset.c;
  const onCount = Object.values(settings.cats).filter(Boolean).length;
  if (settings.cats[c] && onCount <= 1) return; // keep at least one
  settings.cats[c] = !settings.cats[c]; saveSettings(); renderSettings();
});
document.querySelectorAll('.seg').forEach((seg) => seg.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const k = seg.dataset.key;
  settings[k] = (k === 'count' || k === 'advance') ? Number(b.dataset.v) : b.dataset.v;
  saveSettings(); renderSettings();
  if (k === 'rate') say('강아지!', ['dog!', 'en-US']);
}));
$('#set-en').addEventListener('click', () => { settings.en = !settings.en; saveSettings(); renderSettings(); });
$('#btn-mic-test').addEventListener('click', async () => {
  const btn = $('#btn-mic-test'), out = $('#mic-test-out');
  if (btn.classList.contains('on')) { stopListening(); return; }
  hush();
  btn.classList.add('on'); btn.textContent = '듣는 중… (말해 보세요)';
  out.textContent = '"사과"라고 말해 보세요';
  const r = await listen(null, { silenceMs: 6000, maxMs: 8000 });
  btn.classList.remove('on'); btn.textContent = '테스트하기';
  if (r.alts.length) out.textContent = '들린 말: ' + r.alts.slice(0, 4).join(', ');
  else out.textContent = r.error === 'unsupported' ? '이 화면에서는 음성 인식을 지원하지 않아요. Safari에서 열어 보세요.'
    : r.error === 'not-allowed' || r.error === 'service-not-allowed' ? '마이크 권한이 꺼져 있어요. 설정 > 앱 > Safari > 마이크를 확인해 주세요.'
    : '아무 소리도 못 들었어요' + (r.error && r.error !== 'no-speech' ? ` (${r.error})` : '');
});

/* ---------- first run: mic permission ---------- */
$('#btn-show-a2hs').addEventListener('click', () => { $('#perm-a2hs').hidden = !$('#perm-a2hs').hidden; });
$('#btn-skip-perm').addEventListener('click', () => { audio(); store.set('perm', 'skipped'); goHome(); });
$('#btn-mic-on').addEventListener('click', async () => {
  audio();
  const status = $('#perm-status');
  status.textContent = '';
  if (!window.isSecureContext) { status.textContent = 'https 주소에서 열어야 마이크를 쓸 수 있어요.'; return; }
  try {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      s.getTracks().forEach((t) => t.stop());
    }
    if (!SR) {
      status.textContent = '마이크는 허용됐지만 이 화면에서는 음성 인식이 안 돼요. 부모님이 "맞았어요"로 진행할 수 있어요.';
      store.set('perm', 'granted');
      await sleep(2500);
    } else store.set('perm', 'granted');
    goHome();
  } catch (err) {
    status.textContent = '마이크가 허용되지 않았어요. iPad 설정 > 앱 > Safari > 마이크에서 "허용"으로 바꾼 뒤 다시 눌러 주세요.';
  }
});

/* ---------- boot ---------- */
const APP_VERSION = '1.9.1';
(async function boot() {
  try {
    const res = await fetch('words.json', { cache: 'no-cache' });
    DATA = await res.json();
  } catch {
    document.body.insertAdjacentHTML('beforeend', '<p style="position:fixed;top:20px;left:20px;font-family:sans-serif">단어 데이터를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p>');
    return;
  }
  if (!['granted', 'skipped'].includes(store.get('perm', null))) show('permission');
  else { renderHome(); show('home'); }
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();

// test hooks (used by automated checks)
window.__bw = { matchOne, isCorrect, jamo, syllables, settings, game, pickWords };
