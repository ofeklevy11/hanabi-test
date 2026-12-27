/* הסורק החי. בשיער: מצלמה אחת, ארבעה אזורים. לכל אזור הסורק מזהה את הראש, אומר בקול דבר אחד קצר שצריך לתקן,
   ומצלם לבד כשהאור, המיקום והיציבות טובים.
   בגבות: המצלמה הקדמית בלבד ושלושה שלבים. מבט ישר (מיפוי הגבות וקווי העיצוב), תקריב (נחתך ממנו תקריב לכל גבה),
   וסיבוב של הראש מצד לצד (זווית לכל גבה). הזיהוי עצמו נמצא ב-vision.js. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const wait = ms => new Promise(r => setTimeout(r, ms));

const LOCK_MS = 1100;          // כמה זמן כל התנאים צריכים להתקיים ברצף לפני צילום
const CARD_MS = 4200;          // כמה זמן כרטיס האזור מוצג לפני שממשיכים לבד
const GUIDE = { cx: .5, cy: .4, rx: .36, k: 1.3 };   // מסגרת היעד: אליפסה, ry = rx * k בפיקסלים
const GUIDE0 = { rx: .36, k: 1.3 };                  // צורת המסגרת הרגילה. אזור יכול להגדיר צורה משלו (guide), למשל פס רחב לתקריב הגבות
const BI = { rU: [70, 63, 105, 66, 107], rL: [46, 53, 52, 65, 55], lU: [300, 293, 334, 296, 336], lL: [276, 283, 282, 295, 285] };   // נקודות הגבה ברשת הפנים: קצה עליון ותחתון, מהזנב אל הראש. r = הגבה הימנית של האדם
const TURN_MIN = .11, TURN_MAX = .34;                // כמה האף זז מהאמצע שבין העיניים כשהראש מסובב מספיק, ועד כמה

/* כל מה שהסורק אומר. משפט אחד קצר לכל מצב, ואותו משפט מופיע גם על המסך.
   אם יש הקלטה למפתח (window.HB_VOICE = { base: 'audio/', keys: [...] }, קובץ mp3 לכל מפתח) היא מנוגנת במקום הקול של המכשיר. */
const SAY = {
  frame: 'כוונו את המצלמה אל הראש', face: 'הפנו את הפנים למצלמה', closer: 'קרבו את הטלפון', farther: 'הרחיקו מעט את הטלפון', center: 'מרכזו את הראש', straight: 'הביטו ישר',
  steady: 'החזיקו יציב', dark: 'צריך יותר אור', bright: 'אור חזק מדי',
  tilt: 'הטו את הראש קדימה', above: 'הרימו את הטלפון מעל הראש', behind: 'העבירו את הטלפון אל העורף',
  turn: 'סובבו את הראש לאט לצד', other: 'עכשיו לצד השני', less: 'קצת פחות',
  hold: 'מצוין, לא לזוז', got: 'נקלט', done: 'הסריקה הושלמה',
};
const VOICE = window.HB_VOICE || null;

const aCan = document.createElement('canvas'), aCtx = aCan.getContext('2d', { willReadFrequently: true });
const tCan = el('canvas', { width: 32, height: 40 }), tCtx = tCan.getContext('2d', { willReadFrequently: true });
const mCan = el('canvas', { width: 144, height: 144 }), mCtx = mCan.getContext('2d', { willReadFrequently: true });   // ריבוע סביב מסגרת היעד, למסכת הראש

let root, stage, video, fx, fxCtx, fx2, fx2Ctx, tgt, arrow, o = null, stream = null, facing = 'user', mirror = true;
let view = null, lastGeo = null, lastSide = '', focusMax = 0, focusAt = 0, gd = null, gAnim = 0, gShape = null;   // view: החלק של פריים המצלמה שרואים על המסך. gd: המסגרת כפי שהיא מצוירת עכשיו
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
  const hi = !!(o && o.brows);            // בגבות מבקשים רזולוציה גבוהה יותר, כדי שהתקריב של כל גבה יהיה חד
  stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: facing }, width: { ideal: hi ? 1920 : 1280 }, height: { ideal: hi ? 1440 : 960 } } });
  video.srcObject = stream; await video.play().catch(() => {});
  const s = stream.getVideoTracks()[0]?.getSettings?.() || {};
  mirror = (s.facingMode || facing) === 'user'; stage.classList.toggle('mirror', mirror);
}
function drawGuide(q) {
  gd = q;
  $('#scGuide').querySelectorAll('ellipse').forEach(e => { const out = e.classList.contains('gt') ? 9 : 0; e.setAttribute('cx', q.cx); e.setAttribute('cy', q.cy); e.setAttribute('rx', q.rx + out); e.setAttribute('ry', q.ry + out); });
  $('#scProg').setAttribute('d', `M${q.cx} ${q.cy - q.ry}A${q.rx} ${q.ry} 0 1 1 ${q.cx} ${q.cy + q.ry}A${q.rx} ${q.ry} 0 1 1 ${q.cx} ${q.cy - q.ry}`);   // קשת ההתקדמות: על הטבעת עצמה, מתחילה למעלה
}
function layout(morph) {
  const W = stage.clientWidth, Hh = stage.clientHeight; if (!W || !Hh) return;
  // הטבעת יושבת באמצע השטח הפנוי, בין הכותרת לבין ההנחיות שלמטה, ובגודל שנכנס בו
  const freeTop = 60, freeBot = Math.max(freeTop + 200, Hh - $('.sc-bottom').offsetHeight + 46);
  const zg = (o && o.zones[zi] && o.zones[zi].guide) || GUIDE0; gShape = zg;
  const ry = Math.min(W * zg.rx * zg.k, (freeBot - freeTop) / 2 - 4), rx = ry / zg.k, cx = W * GUIDE.cx, cy = (freeTop + freeBot) / 2;
  GUIDE.cy = cy / Hh;
  $('#scGuide').setAttribute('viewBox', `0 0 ${W} ${Hh}`);
  // המסגרת משנה צורה בתנועה כשעוברים לשלב עם צורה אחרת (מטבעת של פנים לפס רחב של גבות, וחזרה)
  const to = { cx, cy, rx, ry }, from = morph && gd && !matchMedia('(prefers-reduced-motion: reduce)').matches ? { ...gd } : null, id = ++gAnim, t0 = performance.now();
  if (!from) drawGuide(to);
  else (function tick(now) { if (id !== gAnim) return; const u = Math.min(1, (now - t0) / 460), e = 1 - Math.pow(1 - u, 3), m = k => from[k] + (to[k] - from[k]) * e; drawGuide({ cx: m('cx'), cy: m('cy'), rx: m('rx'), ry: m('ry') }); if (u < 1) requestAnimationFrame(tick); })(t0);
  fx.width = Math.min(480, Math.round(W)); fx.height = Math.round(fx.width * Hh / W);
  if (fx2) { const s = Math.min(2, window.devicePixelRatio || 1); fx2.width = Math.round(W * s); fx2.height = Math.round(Hh * s); }
  ell = { cx: GUIDE.cx, cy: GUIDE.cy, rx: rx / W, ry: ry / Hh, asp: W / Hh, sq: { cx: .5, cy: .5, rx: rx / W, ry: ry / W } };   // sq: אותה מסגרת בתוך הריבוע
}
async function grab(max = 1400) {
  const vw = video.videoWidth, vh = video.videoHeight, k = Math.min(1, max / Math.max(vw, vh));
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
  const f = r.face, m = r.mask; let b = null;
  if (f && z.need !== 'none') { const top = f.cy - f.h / 2; b = z.need === 'face' ? [f.cx, top - f.h * .06, f.w * 1.16, f.h * .56] : [f.cx, top - f.h * .3, f.w * 1.2, f.h * .6]; }
  else if (!f && z.need !== 'face' && m.area > .1 && m.sx) b = [m.cx, GUIDE.cy + (m.cy - .5) * ell.asp, Math.min(.84, m.sx * 3.1), Math.min(.7, m.sy * 3.1 * ell.asp)];
  frameAt(b, j);
}
function frameAt(b, j) {
  const W = stage.clientWidth, Hh = stage.clientHeight;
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
  if (o.brows && fx2.width) paintB(now); else if (fx2.width) fx2Ctx.clearRect(0, 0, fx2.width, fx2.height);
  fxCtx.globalCompositeOperation = 'source-over'; fxCtx.globalAlpha = 1; fxCtx.clearRect(0, 0, W, Hh);
  if (paused || !lay.n) return;
  const top = GUIDE.cy * Hh - W / 2, t = lay.n > 1 ? Math.min(1, (now - lay.at) / 150) : 1;   // המסכה מכסה ריבוע ברוחב המסך
  const mx = lay.mix.getContext('2d');                                                        // מעבר חלק בין שתי תוצאות זיהוי
  mx.globalCompositeOperation = 'source-over'; mx.globalAlpha = 1; mx.clearRect(0, 0, 256, 256); mx.globalCompositeOperation = 'lighter';
  if (t < 1) { mx.globalAlpha = 1 - t; mx.drawImage(lay.mB, 0, 0); } mx.globalAlpha = t; mx.drawImage(lay.mA, 0, 0);
  fxCtx.fillStyle = 'rgba(0,0,0,.56)'; fxCtx.fillRect(0, 0, W, Hh);
  fxCtx.globalCompositeOperation = 'destination-out'; fxCtx.drawImage(lay.mix, 0, top, W, W);
  fxCtx.globalCompositeOperation = 'lighter';
  if (lay.on && !(o.brows && layB.need === 'bclose')) {
    const per = lay.hot ? 1000 : 2600, y = -30 + ((now % per) / per) * 330, sw = lay.sw.getContext('2d');       // פס הסריקה, רק על הראש
    sw.globalCompositeOperation = 'source-over'; sw.clearRect(0, 0, 256, 256); sw.drawImage(lay.mix, 0, 0); sw.globalCompositeOperation = 'source-in';
    const g = sw.createLinearGradient(0, y - 54, 0, y + 5); g.addColorStop(0, 'rgba(255,70,70,0)'); g.addColorStop(.8, 'rgba(255,70,70,.3)'); g.addColorStop(.95, 'rgba(255,240,240,.95)'); g.addColorStop(1, 'rgba(255,70,70,0)');
    sw.fillStyle = g; sw.fillRect(0, 0, 256, 256);
    fxCtx.drawImage(lay.sw, 0, top, W, W);
    if (t < 1) { fxCtx.globalAlpha = 1 - t; fxCtx.drawImage(lay.eB, 0, top, W, W); }
    fxCtx.globalAlpha = t; fxCtx.drawImage(lay.eA, 0, top, W, W); fxCtx.drawImage(lay.eA, 0, top, W, W);               // קו המתאר, פעמיים כדי שיזהר
  }
  fxCtx.globalAlpha = 1; fxCtx.globalCompositeOperation = 'source-over';
  if (lay.face && !o.brows) { fxCtx.fillStyle = lay.hot ? 'rgba(255,150,150,.9)' : 'rgba(255,255,255,.8)'; const p = lay.face.mesh, s = Math.max(1.4, W / 240); for (let i = 0; i < p.length; i += 2) fxCtx.fillRect(p[i] * W - s / 2, p[i + 1] * Hh - s / 2, s, s); }
}

/* ======================= מצב גבות ======================= */
const slotsOf = z => z.slots || [o.zones.indexOf(z)];           // לאילו תמונות האזור אחראי. בשיער: תמונה אחת לכל אזור
const zoneDone = z => slotsOf(z).every(s => shots[s]);

/* מידות מתוך רשת הפנים, ביחידות של המסך (0 עד 1): המרחק בין זוויות העיניים החיצוניות, איפה האף ביניהן, ותיבה לכל גבה */
function geo(f) {
  const p = f.raw, bb = idx => { let x0 = 1, x1 = 0, y0 = 1, y1 = 0; for (const i of idx) { const q = p[i]; if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; } return [x0, y0, x1, y1]; };
  const ro = p[33], ri = p[133], li = p[362], lo = p[263], n = p[1];
  const span = lo[0] - ro[0], R = bb(BI.rU.concat(BI.rL)), L = bb(BI.lU.concat(BI.lL));
  const eyR = (ro[1] + ri[1]) / 2, eyL = (li[1] + lo[1]) / 2, k = Math.max(.01, span * ell.asp);
  const hR = (eyR - R[1]) / k, hL = (eyL - L[1]) / k, wR = (R[2] - R[0]) / Math.max(.01, span), wL = (L[2] - L[0]) / Math.max(.01, span);   // גובה הקשת מעל העין ואורך הגבה, יחסית למרחק בין העיניים
  const sym = Math.max(0, 1 - 1.6 * (Math.abs(hR - hL) / Math.max(hR, hL, .01) + Math.abs(wR - wL) / Math.max(wR, wL, .01)) / 2);
  return { span, ratio: span > .02 ? (n[0] - ro[0]) / span : .5, mx: (ro[0] + lo[0]) / 2, ey: (eyR + eyL) / 2, R, L, sym, box: [Math.min(R[0], L[0]), Math.min(R[1], L[1]), Math.max(R[2], L[2]), Math.max(R[3], L[3])] };
}
/* שיפוט בגבות. מבט ישר: פנים שלמות במרכז. תקריב: העיניים והגבות ממלאות את הרוחב. סיבוב: האף זז הצידה מספיק, פעם לכל צד */
function judgeB(z, r) {
  const f = r.face; r.g = null;
  if (!f || !f.raw) return { pos: false, key: r.mask.area > .1 ? 'face' : 'frame' };
  const g = r.g = geo(f), dev = g.ratio - .5;
  if (z.need === 'bturn') {
    const S = slotsOf(z), have = { r: !!shots[S[0]], l: !!shots[S[1]] }, side = dev > 0 ? 'r' : 'l', a = Math.abs(dev);   // האף פונה לשמאל של האדם: רואים את הצד הימני שלו
    if (g.span < .17) return { pos: false, key: 'closer', turn: dev };
    if (g.span > .64) return { pos: false, key: 'farther', turn: dev };
    if (Math.abs(g.mx - ell.cx) > .2 || Math.abs(g.ey - ell.cy) > .22) return { pos: false, key: 'center', at: [g.mx, g.ey], turn: dev };
    if (a < TURN_MIN) return { pos: false, key: have.r || have.l ? 'other' : 'turn', turn: dev };
    if (have[side]) return { pos: false, key: 'other', turn: dev };
    if (a > TURN_MAX) return { pos: false, key: 'less', turn: dev };
    return { pos: true, side, turn: dev };
  }
  const close = z.need === 'bclose';
  if (g.span < (close ? .5 : .25)) return { pos: false, key: 'closer' };
  if (g.span > (close ? .84 : .5)) return { pos: false, key: 'farther' };
  if (close) { if (g.box[0] < .005 || g.box[2] > .995 || g.box[1] < .04 || Math.abs(g.mx - ell.cx) > .1 || Math.abs(g.ey - ell.cy) > .17) return { pos: false, key: 'center', at: [g.mx, g.ey] }; }
  else { const fy = g.ey + g.span * ell.asp * .2; if (Math.abs(g.mx - ell.cx) > .14 || Math.abs(fy - ell.cy) > .17) return { pos: false, key: 'center', at: [g.mx, fy] }; }
  if (Math.abs(dev) > .1 || Math.abs(f.roll) > 15) return { pos: false, key: 'straight' };
  return { pos: true };
}
function trackB(z, r, j) {
  const g = r.g; let b = null;
  if (g && z.need !== 'bturn') b = [(g.box[0] + g.box[2]) / 2, (g.box[1] + g.box[3]) / 2, (g.box[2] - g.box[0]) * 1.14, (g.box[3] - g.box[1]) * 2.5];
  frameAt(b, j);
}
/* חדות: כמה פרטים עדינים יש בשתי הגבות, בפיקסלים המקוריים של המצלמה. הערך נמדד מול השיא של השניות האחרונות, כדי לצלם רק כשהמיקוד התייצב */
const fCan = el('canvas', { width: 192, height: 72 }), fCtx = fCan.getContext('2d', { willReadFrequently: true });
function focus(g) {
  if (!view) return 0; let acc = 0;
  for (const b of [g.R, g.L]) {
    const cx = view.sx + (b[0] + b[2]) / 2 * view.sw, cy = view.sy + (b[1] + b[3]) / 2 * view.sh;
    fCtx.drawImage(video, cx - 96, cy - 36, 192, 72, 0, 0, 192, 72);
    const d = fCtx.getImageData(0, 0, 192, 72).data, gr = new Float32Array(13824);
    for (let i = 0, k = 0; i < d.length; i += 4, k++) gr[k] = d[i] * .21 + d[i + 1] * .72 + d[i + 2] * .07;
    let s = 0, s2 = 0;
    for (let y = 1; y < 71; y++) for (let x = 1; x < 191; x++) { const k = y * 192 + x, v = 4 * gr[k] - gr[k - 1] - gr[k + 1] - gr[k - 192] - gr[k + 192]; s += v; s2 += v * v; }
    acc += s2 / 13300 - (s / 13300) ** 2;
  }
  return acc / 2;
}
/* תקריב לכל גבה, נחתך מהפריים המלא של המצלמה ברזולוציה המקורית שלו. בלי מיפוי (מנוע הזיהוי לא זמין): שני החצאים של מסגרת היעד */
const padBrow = (b, right) => { const w = b[2] - b[0], h = Math.max(b[3] - b[1], w * .22 * ell.asp), out = w * .42, inn = w * .2; return [b[0] - (right ? out : inn), b[1] - h, b[2] + (right ? inn : out), b[3] + h * 1.15]; };   // הרוחב ביחידות של רוחב המסך והגובה ביחידות של גובהו, ולכן ההמרה ביחס המסך
async function browCrops(S) {
  if (!view) return [];
  const vw = video.videoWidth, vh = video.videoHeight, g = lastGeo, out = [];
  const boxes = g ? [padBrow(g.R, true), padBrow(g.L, false)] : [[ell.cx - ell.rx, ell.cy - ell.ry, ell.cx, ell.cy + ell.ry], [ell.cx, ell.cy - ell.ry, ell.cx + ell.rx, ell.cy + ell.ry]];
  for (let n = 0; n < 2; n++) {
    const b = boxes[n], x = Math.max(0, view.sx + b[0] * view.sw), y = Math.max(0, view.sy + b[1] * view.sh), w = Math.min(vw, view.sx + b[2] * view.sw) - x, h = Math.min(vh, view.sy + b[3] * view.sh) - y;   // גבולות הפריים של המצלמה, שרחב ממה שרואים על המסך
    if (w < 110 || h < 48) continue;                 // תקריב קטן מדי לא מוסיף מידע
    const k = Math.min(1, 1600 / w), c = el('canvas', { width: Math.round(w * k), height: Math.round(h * k) });
    c.getContext('2d').drawImage(video, x, y, w, h, 0, 0, c.width, c.height);
    out.push({ slot: S[n], blob: await new Promise(res => c.toBlob(res, 'image/jpeg', .92)), from: b.map(v => Math.max(0, Math.min(1, v))) });
  }
  return out;
}
/* שכבת הגבות, על קנבס חד משלה: רשת הנקודות של הפנים עם גל אור, קו מתאר זוהר לכל גבה, שלושת קווי העיצוב (ראש, קשת, זנב)
   שנמתחים מכנף האף דרך העין, פס סריקה בתקריב, ומד סיבוב בשלב של צד לצד */
const layB = { cur: null, prev: null, at: 0, t0: 0, g: null, need: '', hot: false, turn: 0 };
function feedB(r, j, z) {
  const f = r.face, now = performance.now();
  if (!f || !f.raw) { layB.cur = null; return; }
  layB.prev = layB.cur && now - layB.at < 420 ? layB.cur : null; layB.cur = f.raw; layB.at = now; layB.g = r.g; layB.need = z.need; layB.hot = j.pos === true; layB.turn = j.turn || 0;
  if (!layB.t0) layB.t0 = now;
}
function paintB(now) {
  const W = fx2.width, Hh = fx2.height, g = fx2Ctx; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, Hh);
  const B = layB; if (paused || !B.cur || now - B.at > 900) return;
  const t = B.prev ? Math.min(1, (now - B.at) / 150) : 1, s = W / stage.clientWidth, hot = B.hot, col = hot ? '255,130,130' : '255,255,255', age = now - B.t0;
  const P = i => { const b = B.cur[i]; if (t >= 1) return [b[0] * W, b[1] * Hh]; const a = B.prev[i]; return [(a[0] + (b[0] - a[0]) * t) * W, (a[1] + (b[1] - a[1]) * t) * Hh]; };
  // רשת הנקודות
  const top = B.cur[10][1], bot = B.cur[152][1], wave = ((now % 2400) / 2400) * 1.3 - .15, d = 1.25 * s;
  for (let i = 0; i < 468; i++) { const q = P(i), ny = (B.cur[i][1] - top) / Math.max(.01, bot - top), a = .15 + .75 * Math.max(0, 1 - Math.abs(ny - wave) / .09); g.fillStyle = `rgba(${col},${a.toFixed(2)})`; g.fillRect(q[0] - d / 2, q[1] - d / 2, d, d); }
  // קו המתאר של כל גבה
  g.lineJoin = 'round'; g.shadowColor = 'rgba(220,38,38,.95)'; g.shadowBlur = 10 * s;
  for (const [U, L] of [[BI.rU, BI.rL], [BI.lU, BI.lL]]) {
    g.beginPath(); U.forEach((i, n) => { const q = P(i); if (n) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); for (let n = L.length - 1; n >= 0; n--) { const q = P(L[n]); g.lineTo(q[0], q[1]); } g.closePath();
    g.fillStyle = hot ? 'rgba(220,38,38,.2)' : 'rgba(255,255,255,.07)'; g.fill(); g.strokeStyle = `rgba(${col},.95)`; g.lineWidth = 1.8 * s; g.stroke();
  }
  g.shadowBlur = 0;
  if (B.need !== 'bturn') {
    // קווי העיצוב: מכנף האף דרך זווית העין הפנימית, האישון וזווית העין החיצונית, עד מעל הגבה
    const names = ['ראש', 'קשת', 'זנב'], big = B.need === 'bclose' && B.g && (B.g.R[2] - B.g.R[0]) * stage.clientWidth > 104;   // שמות רק כשהגבה גדולה מספיק על המסך
    for (const [al, inn, pu, out, U] of [[48, 133, [159, 145], 33, BI.rU], [278, 362, [386, 374], 263, BI.lU]]) {
      const A = P(al), p1 = P(pu[0]), p2 = P(pu[1]), yT = Math.min(...U.map(i => P(i)[1])) - 15 * s;
      [P(inn), [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2], P(out)].forEach((C, n) => {
        const k = Math.min(1, Math.max(0, (age - 250 - n * 240) / 480)); if (k <= 0 || A[1] - C[1] < 4) return;
        const u = (yT - A[1]) / (C[1] - A[1]), E = [A[0] + (C[0] - A[0]) * u, yT], X = [A[0] + (E[0] - A[0]) * k, A[1] + (E[1] - A[1]) * k];
        g.setLineDash([3 * s, 5 * s]); g.strokeStyle = 'rgba(255,255,255,.72)'; g.lineWidth = 1.05 * s; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(X[0], X[1]); g.stroke(); g.setLineDash([]);
        if (k < 1) return;
        g.fillStyle = hot ? '#FF8A8A' : '#fff'; g.beginPath(); g.arc(E[0], E[1], 2.6 * s, 0, 6.29); g.fill();
        if (big) { g.save(); g.translate(E[0], E[1] - 7 * s); if (mirror) g.scale(-1, 1); g.font = `500 ${Math.round(11 * s)}px Heebo, sans-serif`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 4 * s; g.fillText(names[n], 0, 0); g.restore(); }
      });
    }
  }
  if (B.need === 'bclose' && B.g) {
    // פס סריקה שעובר לאורך שתי הגבות
    const bx = B.g.box, x0 = bx[0] * W - 8 * s, x1 = bx[2] * W + 8 * s, y0 = bx[1] * Hh - 12 * s, y1 = bx[3] * Hh + 12 * s, per = hot ? 900 : 1700, x = x0 + (x1 - x0) * ((now % per) / per);
    const gr = g.createLinearGradient(x - 28 * s, 0, x + 3 * s, 0); gr.addColorStop(0, 'rgba(255,70,70,0)'); gr.addColorStop(.85, 'rgba(255,90,90,.32)'); gr.addColorStop(1, 'rgba(255,245,245,.95)');
    g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(x - 28 * s, y0, 31 * s, y1 - y0); g.globalCompositeOperation = 'source-over';
  }
  if (B.need === 'bturn') {
    // מד הסיבוב: נקודה שזזה עם האף, ושני אזורי יעד. צד שכבר צולם נצבע בירוק
    const z = o.zones[zi], S = slotsOf(z), cx = ell.cx * W, y = (ell.cy + ell.ry * .8) * Hh, half = ell.rx * W * .78, X = v => cx + Math.max(-1, Math.min(1, v / .4)) * half;
    g.lineCap = 'round'; g.lineWidth = 4 * s; g.strokeStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(cx - half, y); g.lineTo(cx + half, y); g.stroke();
    [[TURN_MIN, TURN_MAX, shots[S[0]]], [-TURN_MAX, -TURN_MIN, shots[S[1]]]].forEach(([a, b, got]) => { g.lineWidth = 7 * s; g.strokeStyle = got ? '#5CE0A0' : `rgba(255,120,120,${(.55 + .35 * Math.sin(now / 260)).toFixed(2)})`; g.beginPath(); g.moveTo(X(a), y); g.lineTo(X(b), y); g.stroke(); });
    g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 6 * s; g.beginPath(); g.arc(X(B.turn), y, 7 * s, 0, 6.29); g.fill(); g.shadowBlur = 0;
  }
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
  const brows = !!o.brows, AW = brows ? 384 : 160, AH = brows ? 384 : Math.round(AW * Hh / W);     // בגבות הזיהוי רץ על ריבוע גדול סביב מסגרת היעד: תמונה לא מעוותת, ונקודות גבה מדויקות
  if (aCan.width !== AW || aCan.height !== AH) { aCan.width = AW; aCan.height = AH; }
  const vr = video.videoWidth / video.videoHeight, sr = W / Hh; let sw, sh, sx, sy;       // אותו חיתוך שהמשתמש רואה
  if (vr > sr) { sh = video.videoHeight; sw = sh * sr; sx = (video.videoWidth - sw) / 2; sy = 0; } else { sw = video.videoWidth; sh = sw / sr; sx = 0; sy = (video.videoHeight - sh) / 2; }
  view = { sx, sy, sw, sh };
  // הריבוע רחב מהמסך עד פי אחד וחצי, כדי שפנים קרובות מאוד ייראו בו בשלמותן (הפריים של המצלמה רחב ממה שרואים על המסך)
  const A = Math.min(video.videoWidth, sw * 1.5), ax = sx + sw / 2 - A / 2, ay = sy + GUIDE.cy * sh - A / 2;
  if (brows) { aCtx.fillRect(0, 0, AW, AH); aCtx.drawImage(video, ax, ay, A, A, 0, 0, AW, AH); }
  else aCtx.drawImage(video, sx, sy, sw, sh, 0, 0, AW, AH);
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
  const z = o.zones[zi], vs = window.HBVision?.state; let pos = null, j = {}, sharp = true;
  if (vs === 'ready') {
    const r = await window.HBVision.analyze(aCan, { face: true, square: mCan, ellipse: ell.sq });
    if (!running || paused) return;
    if (brows) {
      if (r.face && r.face.raw) r.face.raw = r.face.raw.map(q => [(ax + q[0] * A - sx) / sw, (ay + q[1] * A - sy) / sh, q[2]]);   // מהריבוע חזרה ליחידות של המסך
      j = judgeB(z, r); pos = j.pos; feed(r, pos === true); feedB(r, j, z); trackB(z, r, j);
      lastGeo = r.g; lastSide = j.side || '';
      if (r.g) {
        const v = focus(r.g); if (!focusAt || Math.abs(r.g.span - focusAt) > focusAt * .08) { focusAt = r.g.span; focusMax = v; }      // השיא נמדד רק באותו מרחק: כשמתקרבים, הפרטים גדלים והמדד משתנה
        focusMax = Math.max(focusMax * .965, v); const q = focusMax > 0 ? Math.min(1, v / focusMax) : 1;
        sharp = z.need !== 'bclose' || q >= .62;
        $('#hudFill').textContent = Math.round(q * 100) + '%'; $('#hudAngle').textContent = z.need === 'bturn' ? Math.abs(r.face.yaw) + '°' : Math.round(r.g.sym * 100) + '%';
      } else $('#hudFill').textContent = $('#hudAngle').textContent = '–';
    } else {
      j = judge(z, r); pos = j.pos; feed(r, pos === true); track(z, r, j);
      $('#hudFill').textContent = Math.round(Math.max(r.mask.fill, r.mask.tone) * 100) + '%'; $('#hudAngle').textContent = r.face ? Math.abs(r.face.pitch) + '°' : '–';
    }
  } else { lay.n = 0; layB.cur = null; lastGeo = null; lastSide = ''; tgt.classList.remove('on'); arrow.classList.remove('on'); $('#hudFill').textContent = $('#hudAngle').textContent = '–'; }
  engineLabel();
  const basic = vs === 'failed' || (vs !== 'ready' && now - visionSince > 20000);        // בלי מנוע: אור ויציבות בלבד

  setCheck('light', light); setCheck('pos', pos); setCheck('still', armed ? still : null);
  const posOk = pos === true || (pos === null && basic);
  const ok = light && still && armed && posOk && sharp, need = z.lock || LOCK_MS;
  const dt = Math.min(450, now - lastT); lastT = now;
  lockMs = ok ? lockMs + dt : Math.max(0, lockMs - dt * 1.5);
  setState(ok ? 'lock' : posOk ? 'track' : 'search');

  // דבר אחד לתקן בכל רגע, לפי סדר החשיבות: אור, מיקום, יציבות
  let key = '';
  if (ok) { setHint(SAY.hold); if (now - lastBeep > 300) { lastBeep = now; sfx.lock(lockMs / need); } }
  else if (!light) key = luma <= 52 ? 'dark' : 'bright';
  else if (pos === false) key = j.key;
  else if (pos === null && !basic) setHint('מנוע הזיהוי נטען…');
  else if (!armed) setHint(z.need === 'bturn' && !zoneDone(z) && slotsOf(z).some(s => shots[s]) ? SAY.other : z.cue || z.tip);
  else if (!still || !sharp) key = 'steady';
  if (key) setHint(SAY[key]);
  coach(key, now);
  if (!brows && light && z.need !== 'face' && pos === false && j.fit != null) sonar(j.fit, now);
  setProg(lockMs / need);
  if (lockMs >= need) await capture();
}
async function loop() {
  if (!running) return;
  const t0 = performance.now();
  try { if (!paused && !document.hidden && video.readyState >= 2) await step(t0); } catch (e) { console.warn('scanner step', e); }
  setTimeout(loop, Math.max(50, 130 - (performance.now() - t0)));
}

/* ---------- צילום ומעבר בין אזורים ---------- */
function strip() {
  const now = slotsOf(o.zones[zi]), tiles = o.tiles || o.zones;
  $('#scStrip').replaceChildren(...tiles.map((z, i) => {
    const li = el('li', { className: shots[i] ? 'got' : now.includes(i) ? 'now' : '' });
    if (shots[i]) li.append(el('img', { src: shots[i].url, alt: '' }));
    li.append(el('span', { textContent: z.short })); return li;
  }));
  $('#scStrip').classList.toggle('five', tiles.length > 4);
}
/* התמונה שנקלטה עפה מהמסגרת אל המקום שלה בשורת התמונות */
function fly(url, i, from, delay = 0) {
  const slot = $(`#scStrip li:nth-child(${i + 1})`); if (!slot || !root.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
  const R = root.getBoundingClientRect(), s = slot.getBoundingClientRect(), W = stage.clientWidth, Hh = stage.clientHeight;
  let w = ell.rx * W * 2, h = ell.ry * Hh * 2, x = ell.cx * W - w / 2, y = ell.cy * Hh - h / 2;
  if (from) { w = (from[2] - from[0]) * W; h = (from[3] - from[1]) * Hh; x = (mirror ? 1 - from[2] : from[0]) * W; y = from[1] * Hh; }   // תקריב: יוצא מהמקום של הגבה על המסך
  const im = el('img', { className: 'sc-fly' + (from ? ' crop' : ''), src: url, alt: '' }); Object.assign(im.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); if (from && mirror) im.style.scale = '-1 1'; root.append(im);
  const dx = s.left - R.left + s.width / 2 - (x + w / 2), dy = s.top - R.top + s.height / 2 - (y + h / 2);
  im.animate([{ transform: 'none', borderRadius: from ? '12px' : '50%' }, { transform: `translate(${dx}px,${dy}px) scale(${s.width / w},${s.height / h})`, borderRadius: '22%' }], { duration: 560, delay: 180 + delay, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).onfinish = () => im.remove();
  return 740 + delay;
}
async function capture() {
  if (paused) return; paused = true; lockMs = 0; setProg(0);
  const z = o.zones[zi], S = slotsOf(z); let made;
  if (z.need === 'bclose') made = await browCrops(S);
  else if (z.need === 'bturn') made = [{ slot: S[lastSide === 'l' ? 1 : lastSide === 'r' ? 0 : shots[S[0]] ? 1 : 0], blob: await grab(1600) }];
  else made = [{ slot: S[0], blob: await grab(o.brows ? 1600 : 1400) }];
  if (!running) return;
  made = made.filter(m => m.blob);
  if (!made.length) { paused = false; return; }
  for (const m of made) { if (shots[m.slot]) URL.revokeObjectURL(shots[m.slot].url); shots[m.slot] = { blob: m.blob, url: URL.createObjectURL(m.blob), note: '', auto: true }; }
  sfx.shutter(); try { navigator.vibrate?.(40); } catch { /* */ } const fl = $('#scFlash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
  const gd = $('#scGuide'); gd.classList.remove('ping'); void gd.getBoundingClientRect(); gd.classList.add('ping');
  tgt.classList.remove('on'); arrow.classList.remove('on'); setState('got');
  setHint(SAY.got); speak('got');
  let ms = 0; made.forEach((m, n) => { ms = Math.max(ms, fly(shots[m.slot].url, m.slot, m.from, n * 150)); });
  if (ms) await wait(ms); if (!running) return;
  strip();
  await wait(ms ? 260 : 850); if (!running) return;
  if (!zoneDone(z)) return resume(true);                  // סיבוב מצד לצד: נשאר הצד השני, באותו שלב
  const next = o.zones.findIndex(q => !zoneDone(q));
  if (next < 0) return finish();
  zi = next; await card(); if (!running) return;
  resume();
}
function resume(same) {
  prev = null; motion = 20; armed = !same && zi === 0 && !shots.some(Boolean); armAt = performance.now() + (same ? 1800 : 3200); lastT = performance.now(); lastHint = '';
  lay.n = 0; layB.cur = null; if (!same) { layB.t0 = 0; focusMax = 0; } lastGeo = null; lastSide = ''; coachKey = ''; setState('search'); paused = false; header(); strip();
  if (!same && ((o.zones[zi].guide || GUIDE0) !== gShape)) layout(true);          // המסגרת משתנה רק כשלשלב יש צורה אחרת
  if (same) speak('other');
}
function header() {
  const z = o.zones[zi], b = !!o.brows;
  $('#scZone').textContent = z.title; $('#scStep').textContent = `${o.unit || 'אזור'} ${zi + 1} מתוך ${o.zones.length}`; $('#scPip').innerHTML = o.zoneHTML(z); $('#scTgtName').textContent = z.tgt || z.short;
  $('#hudFill').previousElementSibling.textContent = b ? 'חדות' : 'כיסוי'; $('#hudAngle').previousElementSibling.textContent = b && z.need !== 'bturn' ? 'סימטריה' : 'זווית';
  root.classList.toggle('brows', b); $('#scFlip').hidden = b;                  // בגבות עובדים רק עם המצלמה הקדמית
}
function card() {
  const z = o.zones[zi], c = $('#scCard');
  $('#scCardArt').innerHTML = o.zoneHTML(z); $('#scCardStep').textContent = `${o.unit || 'אזור'} ${zi + 1} מתוך ${o.zones.length}, ${z.angle}`;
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
  root = $('#scanner'); stage = $('#scStage'); video = $('#scVideo'); fx = $('#scFx'); fxCtx = fx.getContext('2d'); fx2 = $('#scFx2'); fx2Ctx = fx2.getContext('2d'); tgt = $('#scTgt'); arrow = $('#scArrow');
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
  zi = Math.max(0, o.zones.findIndex(z => !zoneDone(z)));
  if (o.brows) facing = 'user';
  gd = null; layB.cur = null; layB.t0 = 0; focusMax = 0; lastGeo = null; lastSide = '';
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); } catch { audio = null; }
  loadClips();
  root.hidden = false; document.documentElement.classList.add('sc-open'); setProg(0); setState('search'); setHint('פותחים את המצלמה…'); ['light', 'pos', 'still'].forEach(k => setCheck(k, null));
  try { await openCam(); } catch (e) { root.hidden = true; document.documentElement.classList.remove('sc-open'); opts.onUnavailable?.(e); return; }
  visionSince = performance.now(); window.HBVision?.ready(); engineLabel();
  running = true; paused = true; lay.n = 0; layout(); loop(); requestAnimationFrame(paint);
  await card(); if (!running) return;
  resume();
}
window.HBScanner = { start, close: () => close(false), get open() { return running; }, SAY, get geo() { return lastGeo ? { span: lastGeo.span, ratio: lastGeo.ratio, mx: lastGeo.mx, ey: lastGeo.ey, box: lastGeo.box, cx: ell.cx, cy: ell.cy } : null; }, voice: { get spoken() { return spoken.slice(); }, get clips() { return Object.keys(clips); }, get via() { return lastVia; }, get clipPlays() { return clipPlays; } } };
})();
