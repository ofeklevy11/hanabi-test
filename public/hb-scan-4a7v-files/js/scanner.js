/* הסורק החי: מצלמה אחת, ארבעה אזורים. לכל אזור הסורק מזהה את הראש, אומר בקול דבר אחד קצר שצריך לתקן,
   ומצלם לבד כשהאור, המיקום והיציבות טובים. הזיהוי עצמו נמצא ב-vision.js. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const wait = ms => new Promise(r => setTimeout(r, ms));

const LOCK_MS = 1100;          // כמה זמן כל התנאים צריכים להתקיים ברצף לפני צילום
const CARD_MS = 4200;          // כמה זמן כרטיס האזור מוצג לפני שממשיכים לבד
const GUIDE = { cx: .5, cy: .4, rx: .36, k: 1.3 };   // מסגרת היעד: אליפסה, ry = rx * k בפיקסלים

/* כל מה שהסורק אומר. משפט אחד קצר לכל מצב, ואותו משפט מופיע גם על המסך.
   אם יש הקלטה למפתח (window.HB_VOICE = { base: 'audio/', keys: [...] }, קובץ mp3 לכל מפתח) היא מנוגנת במקום הקול של המכשיר. */
const SAY = {
  frame: 'כוונו את המצלמה אל הראש', face: 'הפנו את הפנים למצלמה', closer: 'קרבו את הטלפון', farther: 'הרחיקו מעט את הטלפון', center: 'מרכזו את הראש', straight: 'הביטו ישר',
  steady: 'החזיקו יציב', dark: 'צריך יותר אור', bright: 'אור חזק מדי',
  tilt: 'הטו את הראש קדימה', above: 'הרימו את הטלפון מעל הראש', behind: 'העבירו את הטלפון אל העורף',
  hold: 'מצוין, לא לזוז', got: 'נקלט', done: 'הסריקה הושלמה',
};
const VOICE = window.HB_VOICE || null;

const aCan = document.createElement('canvas'), aCtx = aCan.getContext('2d', { willReadFrequently: true });
const tCan = el('canvas', { width: 32, height: 40 }), tCtx = tCan.getContext('2d', { willReadFrequently: true });
const mCan = el('canvas', { width: 144, height: 144 }), mCtx = mCan.getContext('2d', { willReadFrequently: true });   // ריבוע סביב מסגרת היעד, למסכת הראש

let root, stage, video, fx, fxCtx, tgt, arrow, o = null, stream = null, facing = 'user', mirror = true;
let running = false, paused = true, zi = 0, shots = [], prev = null, motion = 0;
let lockMs = 0, lastT = 0, armed = false, armAt = 0, visionSince = 0, lastHint = '', lastBeep = 0;
let audio = null, muted = false, heVoice = null, cardDone = null, ell = null;

/* ---------- קול ---------- */
const clips = {}, spoken = []; let clipSrc = null, clipsAsked = false, lastVia = '', clipPlays = 0;
let coachKey = '', coachSince = 0, saidKey = '', saidAt = 0, quietUntil = 0;
function pickVoice() {
  try {
    const rank = v => (/enhanced|premium|natural|neural|online|google/i.test(v.name) ? 2 : 0) + (v.localService === false ? 1 : 0);   // הקול הטוב ביותר שיש במכשיר
    heVoice = speechSynthesis.getVoices().filter(v => /^(he|iw)/i.test(v.lang)).sort((a, b) => rank(b) - rank(a))[0] || null;
  } catch { heVoice = null; }
}
async function loadClips() {
  if (!VOICE || !audio || clipsAsked) return; clipsAsked = true;
  await Promise.all(VOICE.keys.map(async k => {
    try { const r = await fetch(new URL(`${VOICE.base}${k}.mp3`, document.baseURI)); if (r.ok) clips[k] = await audio.decodeAudioData(await r.arrayBuffer()); } catch { /* נשאר הקול של המכשיר */ }
  }));
}
function hush() { try { clipSrc?.stop(); } catch { /* */ } clipSrc = null; try { speechSynthesis.cancel(); } catch { /* */ } }
function speak(key, text = SAY[key]) {
  const now = performance.now(); saidKey = key; saidAt = now; quietUntil = now + 650 + (text || '').length * 80;
  spoken.push(key); if (spoken.length > 80) spoken.shift(); lastVia = '';
  if (muted || !text) return;
  if (clips[key] && audio) {
    hush(); try { const s = audio.createBufferSource(); s.buffer = clips[key]; s.connect(audio.destination); s.start(); clipSrc = s; lastVia = 'clip'; clipPlays++; quietUntil = now + clips[key].duration * 1000 + 350; } catch { /* */ }
    return;
  }
  if (!heVoice) return;
  try { hush(); const u = new SpeechSynthesisUtterance(text); u.voice = heVoice; u.lang = heVoice.lang; u.rate = 1; u.pitch = 1; speechSynthesis.speak(u); lastVia = 'device'; } catch { /* אין קול בדפדפן הזה */ }
}
/* המאמן: אומר רק בעיה שנמשכת, לא קוטע משפט באמצע, ולא חוזר על אותו משפט ברצף */
function coach(key, now) {
  if (key !== coachKey) { coachKey = key; coachSince = now; }
  if (!key || now - coachSince < 650 || now < quietUntil) return;
  if (key === saidKey && now - saidAt < 6500) return;
  speak(key);
}
function tone(f, d = .09, type = 'sine', vol = .07, at = 0) {
  if (muted || !audio) return;
  try {
    const t = audio.currentTime + at, osc = audio.createOscillator(), g = audio.createGain();
    osc.type = type; osc.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    osc.connect(g).connect(audio.destination); osc.start(t); osc.stop(t + d + .03);
  } catch { /* בלי צליל */ }
}
/* כשאי אפשר לראות את המסך (הטלפון מעל הראש או מאחוריו): תקתוק שקט שמתקרב ועולה ככל שהראש נכנס טוב יותר למסגרת, כמו חיישן חנייה */
let lastTick = 0;
function sonar(fit, now) { if (now < quietUntil || now - lastTick < 860 - fit * 640) return; lastTick = now; tone(300 + fit * 340, .05, 'sine', .04); }
const sfx = {
  lock: p => tone(520 + p * 520, .07, 'sine', .05),
  shutter: () => { tone(1500, .04, 'square', .05); tone(800, .09, 'square', .04, .05); },
  done: () => { tone(660, .12); tone(880, .14, 'sine', .07, .13); tone(1320, .22, 'sine', .07, .28); },
};

/* ---------- מצלמה ---------- */
async function openCam() {
  if (stream) stream.getTracks().forEach(t => t.stop());
  stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 960 } } });
  video.srcObject = stream; await video.play().catch(() => {});
  const s = stream.getVideoTracks()[0]?.getSettings?.() || {};
  mirror = (s.facingMode || facing) === 'user'; stage.classList.toggle('mirror', mirror);
}
function layout() {
  const W = stage.clientWidth, Hh = stage.clientHeight; if (!W || !Hh) return;
  // הטבעת יושבת באמצע השטח הפנוי, בין הכותרת לבין ההנחיות שלמטה, ובגודל שנכנס בו
  const freeTop = 60, freeBot = Math.max(freeTop + 200, Hh - $('.sc-bottom').offsetHeight + 46);
  const ry = Math.min(W * GUIDE.rx * GUIDE.k, (freeBot - freeTop) / 2 - 4), rx = ry / GUIDE.k, cx = W * GUIDE.cx, cy = (freeTop + freeBot) / 2;
  GUIDE.cy = cy / Hh;
  const g = $('#scGuide'); g.setAttribute('viewBox', `0 0 ${W} ${Hh}`);
  g.querySelectorAll('ellipse').forEach(e => { const out = e.classList.contains('gt') ? 9 : 0; e.setAttribute('cx', cx); e.setAttribute('cy', cy); e.setAttribute('rx', rx + out); e.setAttribute('ry', ry + out); });
  $('#scProg').setAttribute('d', `M${cx} ${cy - ry}A${rx} ${ry} 0 1 1 ${cx} ${cy + ry}A${rx} ${ry} 0 1 1 ${cx} ${cy - ry}`);   // קשת ההתקדמות: על הטבעת עצמה, מתחילה למעלה
  fx.width = Math.min(480, Math.round(W)); fx.height = Math.round(fx.width * Hh / W);
  ell = { cx: GUIDE.cx, cy: GUIDE.cy, rx: rx / W, ry: ry / Hh, asp: W / Hh, sq: { cx: .5, cy: .5, rx: rx / W, ry: ry / W } };   // sq: אותה מסגרת בתוך הריבוע
}
async function grab() {
  const vw = video.videoWidth, vh = video.videoHeight, k = Math.min(1, 1400 / Math.max(vw, vh));
  const c = el('canvas', { width: Math.round(vw * k), height: Math.round(vh * k) });
  c.getContext('2d').drawImage(video, 0, 0, c.width, c.height);          // הפריים המלא, לא במראה
  return new Promise(r => c.toBlob(r, 'image/jpeg', .88));
}

/* ---------- שיפוט המיקום לפי האזור: מחזיר דבר אחד לתקן (key), ואם צריך גם איפה הראש עכשיו (at) ---------- */
function judge(z, r) {
  const f = r.face, m = r.mask;
  if (z.need === 'face') {
    if (!f) return { pos: false, key: m.area > .1 ? 'face' : 'frame' };
    if (f.w < .3) return { pos: false, key: 'closer' };
    if (f.w > .8) return { pos: false, key: 'farther' };
    if (Math.abs(f.cx - ell.cx) > .17 || Math.abs(f.cy - ell.cy - .05) > .2) return { pos: false, key: 'center', at: [f.cx, f.cy - .05] };
    if (Math.abs(f.yaw) > 22) return { pos: false, key: 'straight' };
    return { pos: true };
  }
  if (m.fill < .58 && m.tone < .72) {
    const hy = GUIDE.cy + (m.cy - .5) * ell.asp, fit = Math.min(1, Math.max(m.fill / .58, m.tone / .72));   // מרכז הראש ביחידות של המסך, וכמה הוא ממלא את המסגרת
    if (m.area < .1) return m.area > .025 ? { pos: false, key: 'frame', at: [m.cx, hy], fit } : { pos: false, key: 'frame' };
    if (Math.abs(m.cx - ell.cx) > .15 || Math.abs(hy - ell.cy) > .13) return { pos: false, key: 'center', at: [m.cx, hy], fit };
    return { pos: false, key: 'closer', fit };
  }
  if (f && !(z.need === 'tilt' && Math.abs(f.pitch) >= 25)) return { pos: false, key: z.faceKey || 'above' };   // אמצע הראש: הטיה של ממש, אחרת מצטלמות הפנים ולא הקרקפת
  return { pos: true };
}

/* ---------- מעקב: מסגרת קטנה שנצמדת לאזור שמצלמים, וחץ שמראה לאן להזיז ---------- */
function track(z, r, j) {
  const f = r.face, m = r.mask, W = stage.clientWidth, Hh = stage.clientHeight; let b = null;
  if (f && z.need !== 'none') { const top = f.cy - f.h / 2; b = z.need === 'face' ? [f.cx, top - f.h * .06, f.w * 1.16, f.h * .56] : [f.cx, top - f.h * .3, f.w * 1.2, f.h * .6]; }
  else if (!f && z.need !== 'face' && m.area > .1 && m.sx) b = [m.cx, GUIDE.cy + (m.cy - .5) * ell.asp, Math.min(.84, m.sx * 3.1), Math.min(.7, m.sy * 3.1 * ell.asp)];
  if (b) {
    const L = (ell.cx - ell.rx) * W, T = (ell.cy - ell.ry) * Hh, R = (ell.cx + ell.rx) * W, B = (ell.cy + ell.ry) * Hh;      // המסגרת נשארת בתוך הטבעת
    let w = b[2] * W, h = b[3] * Hh, x = (mirror ? 1 - b[0] : b[0]) * W - w / 2, y = b[1] * Hh - h / 2;
    const x1 = Math.min(R, x + w), y1 = Math.min(B, y + h); x = Math.max(L, x); y = Math.max(T, y); w = Math.max(24, x1 - x); h = Math.max(24, y1 - y);
    tgt.style.width = w.toFixed(1) + 'px'; tgt.style.height = h.toFixed(1) + 'px'; tgt.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  }
  tgt.classList.toggle('on', !!b);
  if (j.at) {
    const hx = mirror ? 1 - j.at[0] : j.at[0], dx = (ell.cx - hx) * W, dy = (ell.cy - j.at[1]) * Hh, a = Math.atan2(dy, dx);
    arrow.style.transform = `translate(${(ell.cx * W - Math.cos(a) * ell.rx * W * .5).toFixed(1)}px,${(ell.cy * Hh - Math.sin(a) * ell.ry * Hh * .5).toFixed(1)}px) rotate(${a.toFixed(3)}rad)`;   // בצד של הראש, מצביע אל המרכז
    arrow.classList.add('on');
  } else arrow.classList.remove('on');
}

/* ---------- שכבת התצוגה. הזיהוי רץ כמה פעמים בשנייה, והציור רץ בכל פריים ומחליק ביניהם:
   הרקע מוחשך סביב הראש, קו אור עוקב אחרי קו המתאר שלו, ופס סריקה עובר רק עליו ---------- */
const can256 = () => el('canvas', { width: 256, height: 256 });
const lay = { mA: can256(), mB: can256(), eA: can256(), eB: can256(), mix: can256(), sw: can256(), img: null, edge: null, at: 0, n: 0, face: null, on: false, hot: false };
function feed(r, hot) {
  [lay.mA, lay.mB] = [lay.mB, lay.mA]; [lay.eA, lay.eB] = [lay.eB, lay.eA];
  const cm = lay.mA.getContext('2d'), ce = lay.eA.getContext('2d');
  lay.img = lay.img || cm.createImageData(256, 256); lay.edge = lay.edge || ce.createImageData(256, 256);
  const d = r.mask.data, im = lay.img.data, ie = lay.edge.data, cr = 255, cg = hot ? 96 : 255, cb = hot ? 96 : 255;
  for (let y = 0, i = 0; y < 256; y++) for (let x = 0; x < 256; x++, i++) {
    const v = d[i], j = i * 4;
    im[j + 3] = v >= .8 ? 255 : v <= 0 ? 0 : v * 318;
    const g = x && y && x < 255 && y < 255 ? Math.abs(d[i + 1] - d[i - 1]) + Math.abs(d[i + 256] - d[i - 256]) : 0;
    ie[j] = cr; ie[j + 1] = cg; ie[j + 2] = cb; ie[j + 3] = g >= .7 ? 255 : g * 364;
  }
  cm.putImageData(lay.img, 0, 0); ce.putImageData(lay.edge, 0, 0);
  lay.at = performance.now(); lay.n++; lay.face = r.face; lay.on = r.mask.area > .06; lay.hot = hot;
}
function paint(now) {
  if (!running) return;
  requestAnimationFrame(paint);
  const W = fx.width, Hh = fx.height; if (!W) return;
  fxCtx.globalCompositeOperation = 'source-over'; fxCtx.globalAlpha = 1; fxCtx.clearRect(0, 0, W, Hh);
  if (paused || !lay.n) return;
  const top = GUIDE.cy * Hh - W / 2, t = lay.n > 1 ? Math.min(1, (now - lay.at) / 150) : 1;   // המסכה מכסה ריבוע ברוחב המסך
  const mx = lay.mix.getContext('2d');                                                        // מעבר חלק בין שתי תוצאות זיהוי
  mx.globalCompositeOperation = 'source-over'; mx.globalAlpha = 1; mx.clearRect(0, 0, 256, 256); mx.globalCompositeOperation = 'lighter';
  if (t < 1) { mx.globalAlpha = 1 - t; mx.drawImage(lay.mB, 0, 0); } mx.globalAlpha = t; mx.drawImage(lay.mA, 0, 0);
  fxCtx.fillStyle = 'rgba(0,0,0,.56)'; fxCtx.fillRect(0, 0, W, Hh);
  fxCtx.globalCompositeOperation = 'destination-out'; fxCtx.drawImage(lay.mix, 0, top, W, W);
  fxCtx.globalCompositeOperation = 'lighter';
  if (lay.on) {
    const per = lay.hot ? 1000 : 2600, y = -30 + ((now % per) / per) * 330, sw = lay.sw.getContext('2d');       // פס הסריקה, רק על הראש
    sw.globalCompositeOperation = 'source-over'; sw.clearRect(0, 0, 256, 256); sw.drawImage(lay.mix, 0, 0); sw.globalCompositeOperation = 'source-in';
    const g = sw.createLinearGradient(0, y - 54, 0, y + 5); g.addColorStop(0, 'rgba(255,70,70,0)'); g.addColorStop(.8, 'rgba(255,70,70,.3)'); g.addColorStop(.95, 'rgba(255,240,240,.95)'); g.addColorStop(1, 'rgba(255,70,70,0)');
    sw.fillStyle = g; sw.fillRect(0, 0, 256, 256);
    fxCtx.drawImage(lay.sw, 0, top, W, W);
    if (t < 1) { fxCtx.globalAlpha = 1 - t; fxCtx.drawImage(lay.eB, 0, top, W, W); }
    fxCtx.globalAlpha = t; fxCtx.drawImage(lay.eA, 0, top, W, W); fxCtx.drawImage(lay.eA, 0, top, W, W);               // קו המתאר, פעמיים כדי שיזהר
  }
  fxCtx.globalAlpha = 1; fxCtx.globalCompositeOperation = 'source-over';
  if (lay.face) { fxCtx.fillStyle = lay.hot ? 'rgba(255,150,150,.9)' : 'rgba(255,255,255,.8)'; const p = lay.face.mesh, s = Math.max(1.4, W / 240); for (let i = 0; i < p.length; i += 2) fxCtx.fillRect(p[i] * W - s / 2, p[i + 1] * Hh - s / 2, s, s); }
}

/* ---------- לולאת הבדיקה ---------- */
function setCheck(k, v) { const li = $(`#scChecks [data-k="${k}"]`); li.className = v === true ? 'ok' : v === false ? 'no' : ''; }
function setHint(text) { if (text !== lastHint) { lastHint = text; $('#scHint').textContent = text; } }
function setProg(p) { const e = $('#scProg'); e.setAttribute('stroke-dasharray', `${Math.max(0, Math.min(100, p * 100)).toFixed(1)} 100`); e.style.opacity = p > .02 ? 1 : 0; }
function setState(s) { if (root.dataset.st !== s) root.dataset.st = s; }
function engineLabel() {
  const s = window.HBVision?.state, e = $('#scEngine');
  e.textContent = s === 'ready' ? 'זיהוי ראש ופנים פעיל' : s === 'failed' ? 'זיהוי בסיסי: אור ויציבות' : 'מנוע הזיהוי נטען…';
  e.className = 'sc-engine ' + (s === 'ready' ? 'ok' : '');
}

async function step(now) {
  const W = stage.clientWidth, Hh = stage.clientHeight; if (!W || !video.videoWidth) return;
  if (!ell) layout();
  const AW = 160, AH = Math.round(AW * Hh / W);
  if (aCan.width !== AW || aCan.height !== AH) { aCan.width = AW; aCan.height = AH; }
  const vr = video.videoWidth / video.videoHeight, sr = W / Hh; let sw, sh, sx, sy;       // אותו חיתוך שהמשתמש רואה
  if (vr > sr) { sh = video.videoHeight; sw = sh * sr; sx = (video.videoWidth - sw) / 2; sy = 0; } else { sw = video.videoWidth; sh = sw / sr; sx = 0; sy = (video.videoHeight - sh) / 2; }
  aCtx.drawImage(video, sx, sy, sw, sh, 0, 0, AW, AH);
  mCtx.fillRect(0, 0, 144, 144); mCtx.drawImage(video, sx, sy + GUIDE.cy * sh - sw / 2, sw, sw, 0, 0, 144, 144);

  // אור ותנועה, מתמונה מוקטנת
  tCtx.drawImage(aCan, 0, 0, 32, 40);
  const px = tCtx.getImageData(0, 0, 32, 40).data, g = new Uint8Array(1280); let sum = 0;
  for (let i = 0, j = 0; i < px.length; i += 4, j++) { const v = (px[i] * 54 + px[i + 1] * 183 + px[i + 2] * 19) >> 8; g[j] = v; sum += v; }
  const luma = sum / 1280; let diff = 40;
  if (prev) { diff = 0; for (let j = 0; j < 1280; j++) diff += Math.abs(g[j] - prev[j]); diff /= 1280; }
  prev = g; motion = motion * .5 + diff * .5;
  const light = luma > 52 && luma < 230, still = motion < 7;
  $('#hudLight').textContent = Math.round(luma / 2.55) + '%';
  if (!armed && (diff > 14 || now > armAt)) armed = true;

  // זיהוי
  const z = o.zones[zi], vs = window.HBVision?.state; let pos = null, j = {};
  if (vs === 'ready') {
    const r = await window.HBVision.analyze(aCan, { face: true, square: mCan, ellipse: ell.sq });
    if (!running || paused) return;
    j = judge(z, r); pos = j.pos; feed(r, pos === true); track(z, r, j);
    $('#hudFill').textContent = Math.round(Math.max(r.mask.fill, r.mask.tone) * 100) + '%'; $('#hudAngle').textContent = r.face ? Math.abs(r.face.pitch) + '°' : '–';
  } else { lay.n = 0; tgt.classList.remove('on'); arrow.classList.remove('on'); $('#hudFill').textContent = $('#hudAngle').textContent = '–'; }
  engineLabel();
  const basic = vs === 'failed' || (vs !== 'ready' && now - visionSince > 20000);        // בלי מנוע: אור ויציבות בלבד

  setCheck('light', light); setCheck('pos', pos); setCheck('still', armed ? still : null);
  const posOk = pos === true || (pos === null && basic);
  const ok = light && still && armed && posOk;
  const dt = Math.min(450, now - lastT); lastT = now;
  lockMs = ok ? lockMs + dt : Math.max(0, lockMs - dt * 1.5);
  setState(ok ? 'lock' : posOk ? 'track' : 'search');

  // דבר אחד לתקן בכל רגע, לפי סדר החשיבות: אור, מיקום, יציבות
  let key = '';
  if (ok) { setHint(SAY.hold); if (now - lastBeep > 300) { lastBeep = now; sfx.lock(lockMs / LOCK_MS); } }
  else if (!light) key = luma <= 52 ? 'dark' : 'bright';
  else if (pos === false) key = j.key;
  else if (pos === null && !basic) setHint('מנוע הזיהוי נטען…');
  else if (!armed) setHint(z.cue || z.tip);
  else if (!still) key = 'steady';
  if (key) setHint(SAY[key]);
  coach(key, now);
  if (light && z.need !== 'face' && pos === false && j.fit != null) sonar(j.fit, now);
  setProg(lockMs / LOCK_MS);
  if (lockMs >= LOCK_MS) await capture();
}
async function loop() {
  if (!running) return;
  const t0 = performance.now();
  try { if (!paused && !document.hidden && video.readyState >= 2) await step(t0); } catch (e) { console.warn('scanner step', e); }
  setTimeout(loop, Math.max(50, 130 - (performance.now() - t0)));
}

/* ---------- צילום ומעבר בין אזורים ---------- */
function strip() {
  $('#scStrip').replaceChildren(...o.zones.map((z, i) => {
    const li = el('li', { className: shots[i] ? 'got' : i === zi ? 'now' : '' });
    if (shots[i]) li.append(el('img', { src: shots[i].url, alt: '' }));
    li.append(el('span', { textContent: z.short })); return li;
  }));
}
/* התמונה שנקלטה עפה מהמסגרת אל המקום שלה בשורת התמונות */
function fly(url, i) {
  const slot = $(`#scStrip li:nth-child(${i + 1})`); if (!slot || !root.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
  const R = root.getBoundingClientRect(), s = slot.getBoundingClientRect(), W = stage.clientWidth, Hh = stage.clientHeight;
  const w = ell.rx * W * 2, h = ell.ry * Hh * 2, x = ell.cx * W - w / 2, y = ell.cy * Hh - h / 2;
  const im = el('img', { className: 'sc-fly', src: url, alt: '' }); Object.assign(im.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); root.append(im);
  const dx = s.left - R.left + s.width / 2 - (x + w / 2), dy = s.top - R.top + s.height / 2 - (y + h / 2);
  im.animate([{ transform: 'none', borderRadius: '50%' }, { transform: `translate(${dx}px,${dy}px) scale(${s.width / w},${s.height / h})`, borderRadius: '22%' }], { duration: 560, delay: 180, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).onfinish = () => im.remove();
  return 740;
}
async function capture() {
  if (paused) return; paused = true; lockMs = 0; setProg(0);
  const blob = await grab(); if (!running) return;
  if (shots[zi]) URL.revokeObjectURL(shots[zi].url);
  shots[zi] = { blob, url: URL.createObjectURL(blob), note: '', auto: true };
  sfx.shutter(); try { navigator.vibrate?.(40); } catch { /* */ } const fl = $('#scFlash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
  const gd = $('#scGuide'); gd.classList.remove('ping'); void gd.getBoundingClientRect(); gd.classList.add('ping');
  tgt.classList.remove('on'); arrow.classList.remove('on'); setState('got');
  setHint(SAY.got); speak('got');
  const ms = fly(shots[zi].url, zi); if (ms) await wait(ms); if (!running) return;
  strip();
  await wait(ms ? 260 : 850); if (!running) return;
  const next = o.zones.findIndex((_, i) => !shots[i]);
  if (next < 0) return finish();
  zi = next; await card(); if (!running) return;
  resume();
}
function resume() {
  prev = null; motion = 20; armed = zi === 0 && !shots.some(Boolean); armAt = performance.now() + 3200; lastT = performance.now(); lastHint = '';
  lay.n = 0; coachKey = ''; setState('search'); paused = false; header(); strip();
}
function header() { const z = o.zones[zi]; $('#scZone').textContent = z.title; $('#scStep').textContent = `אזור ${zi + 1} מתוך ${o.zones.length}`; $('#scPip').innerHTML = o.zoneHTML(z); $('#scTgtName').textContent = z.short; }
function card() {
  const z = o.zones[zi], c = $('#scCard');
  $('#scCardArt').innerHTML = o.zoneHTML(z); $('#scCardStep').textContent = `אזור ${zi + 1} מתוך ${o.zones.length}, ${z.angle}`;
  $('#scCardTitle').textContent = z.title; $('#scCardTip').textContent = z.tip;
  header(); strip(); c.hidden = false; speak('z_' + z.id, z.say || z.title);
  return new Promise(res => {
    const t = setTimeout(done, CARD_MS); function done() { clearTimeout(t); cardDone = null; c.hidden = true; res(); }
    cardDone = done;
  });
}
function finish() { sfx.done(); speak('done'); const list = shots; close(true, true); o.onDone?.(list); }
function close(silent, keepVoice) {
  running = false; paused = true; cardDone?.(); if (!keepVoice) hush();
  if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
  if (video) video.srcObject = null;
  if (root) root.hidden = true; document.documentElement.classList.remove('sc-open');
  if (!silent) o?.onCancel?.(shots);
}

/* ---------- הפעלה ---------- */
function bind() {
  root = $('#scanner'); stage = $('#scStage'); video = $('#scVideo'); fx = $('#scFx'); fxCtx = fx.getContext('2d'); tgt = $('#scTgt'); arrow = $('#scArrow');
  $('#scClose').onclick = () => close(false);
  $('#scShot').onclick = () => { if (!paused) capture(); };
  $('#scFlip').onclick = async () => { facing = facing === 'user' ? 'environment' : 'user'; try { await openCam(); } catch { facing = facing === 'user' ? 'environment' : 'user'; } };
  $('#scMute').onclick = e => { muted = !muted; e.currentTarget.setAttribute('aria-pressed', String(muted)); e.currentTarget.classList.toggle('off', muted); if (muted) hush(); };
  $('#scCardGo').onclick = () => cardDone?.();
  addEventListener('resize', () => { if (running) layout(); });
  try { pickVoice(); speechSynthesis.addEventListener('voiceschanged', pickVoice); } catch { /* */ }
}
async function start(opts) {
  if (!root) bind();
  if (!navigator.mediaDevices?.getUserMedia) { opts.onUnavailable?.(new Error('no-camera-api')); return; }
  o = opts; shots = opts.photos ? opts.photos.slice() : [];
  zi = Math.max(0, o.zones.findIndex((_, i) => !shots[i]));
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); } catch { audio = null; }
  loadClips();
  root.hidden = false; document.documentElement.classList.add('sc-open'); setProg(0); setState('search'); setHint('פותחים את המצלמה…'); ['light', 'pos', 'still'].forEach(k => setCheck(k, null));
  try { await openCam(); } catch (e) { root.hidden = true; document.documentElement.classList.remove('sc-open'); opts.onUnavailable?.(e); return; }
  visionSince = performance.now(); window.HBVision?.ready(); engineLabel();
  running = true; paused = true; lay.n = 0; layout(); loop(); requestAnimationFrame(paint);
  await card(); if (!running) return;
  resume();
}
window.HBScanner = { start, close: () => close(false), get open() { return running; }, SAY, voice: { get spoken() { return spoken.slice(); }, get clips() { return Object.keys(clips); }, get via() { return lastVia; }, get clipPlays() { return clipPlays; } } };
})();
