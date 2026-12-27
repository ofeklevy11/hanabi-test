/* מנוע הזיהוי: זיהוי פנים וזווית ראש, ומסכה של הראש מול הרקע.
   הכול רץ על המכשיר עצמו, שום פריים לא נשלח החוצה. נטען רק כשצריך אותו. */
(() => {
'use strict';
const here = new URL('.', document.currentScript.src);   // js/
const root = new URL('..', here);
let H = null, seg = null, state = 'idle', readyP = null;

const loadScript = src => new Promise((res, rej) => {
  const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('script ' + src)); document.head.append(s);
});

async function init() {
  if (!window.Human) await loadScript(new URL('human.js', here).href);
  H = new window.Human.Human({
    backend: 'webgl', modelBasePath: new URL('models/', root).href, cacheSensitivity: 0, debug: false,
    filter: { enabled: false },
    face: { enabled: true, detector: { rotation: false, maxDetected: 1, minConfidence: 0.35 }, mesh: { enabled: true }, iris: { enabled: false }, emotion: { enabled: false }, description: { enabled: false }, antispoof: { enabled: false }, liveness: { enabled: false } },
    body: { enabled: false }, hand: { enabled: false }, object: { enabled: false }, gesture: { enabled: false }, segmentation: { enabled: false },
  });
  await H.load();
  seg = await H.tf.loadGraphModel(new URL('models/selfie.json', root).href);
  // ריצה ראשונה על תמונה ריקה, כדי שהפריים האמיתי הראשון יהיה מהיר
  const c = document.createElement('canvas'); c.width = 96; c.height = 128; c.getContext('2d').fillRect(0, 0, 96, 128);
  await analyze(c, { face: true });
}

function ready() {
  if (!readyP) {
    state = 'loading';
    readyP = init().then(() => { state = 'ready'; return true; }, e => { state = 'failed'; console.warn('HBVision unavailable:', e?.message || e); return false; });
  }
  return readyP;
}

/* canvas: הפריים לזיהוי פנים. square: חיתוך ריבועי סביב מסגרת היעד, למסכת הראש (ריבוע, כדי שהתמונה לא תתעוות).
   ellipse: מסגרת היעד בתוך הריבוע, ביחידות יחסיות {cx, cy, rx, ry}. מחזיר face (או null) ו-mask עם שיעור המילוי של המסגרת. */
async function analyze(canvas, { face = true, square = canvas, ellipse = { cx: .5, cy: .5, rx: .36, ry: .46 } } = {}) {
  const tf = H.tf, out = { face: null, mask: null };
  const t = tf.tidy(() => tf.squeeze(seg.execute(tf.expandDims(tf.div(tf.image.resizeBilinear(tf.browser.fromPixels(square), [256, 256]), 255), 0))));
  const d = await t.data(); t.dispose();
  let area = 0, inEl = 0, elN = 0, sx = 0, sy = 0, sxx = 0, syy = 0;
  for (let y = 0; y < 256; y += 2) {
    const ny = ((y + .5) / 256 - ellipse.cy) / ellipse.ry;
    for (let x = 0; x < 256; x += 2) {
      const v = d[y * 256 + x] > .5 ? 1 : 0, nx = ((x + .5) / 256 - ellipse.cx) / ellipse.rx;
      if (v) { area++; sx += x; sy += y; sxx += x * x; syy += y * y; }
      if (nx * nx + ny * ny <= 1) { elN++; inEl += v; }
    }
  }
  // גיבוי לצילום מקרוב מאוד, שבו כל הפריים הוא קרקפת והמסכה לא מזהה "אדם": כמה ממסגרת היעד מלא בגוון עור או בשיער כהה
  let tone = 0;
  try {
    const sw = square.width, sh = square.height, px = square.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, sw, sh).data; let n = 0, hit = 0;
    for (let y = 0; y < sh; y += 3) { const ny = ((y + .5) / sh - ellipse.cy) / ellipse.ry; for (let x = 0; x < sw; x += 3) { const nx = ((x + .5) / sw - ellipse.cx) / ellipse.rx; if (nx * nx + ny * ny > 1) continue;
      const i = (y * sw + x) * 4, r = px[i], g = px[i + 1], b = px[i + 2], l = (r * 54 + g * 183 + b * 19) >> 8; n++;
      if (l < 78 || (r > 80 && r > g && g >= b - 4 && r - b > 14 && r - b < 130)) hit++; } }
    tone = n ? hit / n : 0;
  } catch { tone = 0; }
  const mx = area ? sx / area : 128, my = area ? sy / area : 128;        // מרכז הראש והפיזור שלו, ביחידות של הריבוע
  out.mask = { data: d, area: area / 16384, fill: elN ? inEl / elN : 0, tone, cx: (mx + .5) / 256, cy: (my + .5) / 256, sx: area ? Math.sqrt(Math.max(0, sxx / area - mx * mx)) / 256 : 0, sy: area ? Math.sqrt(Math.max(0, syy / area - my * my)) / 256 : 0 };
  if (face) {
    const r = await H.detect(canvas), f = r.face && r.face[0];
    if (f && (f.score || f.boxScore || 0) >= .5 && f.boxRaw) {
      const a = (f.rotation && f.rotation.angle) || {}, deg = v => Math.round((v || 0) * 57.2958);
      // גבולות הפנים עצמן לפי נקודות הרשת (התיבה של הגלאי רחבה מהפנים בערך פי 1.5)
      const mesh = []; let x0 = 1, x1 = 0, y0 = 1, y1 = 0;
      if (f.meshRaw && f.meshRaw.length) {
        for (let i = 0; i < f.meshRaw.length; i++) { const px = f.meshRaw[i][0], py = f.meshRaw[i][1]; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; if (i % 3 === 0) mesh.push(px, py); }
      } else { const [bx, by, bw, bh] = f.boxRaw; x0 = bx + bw * .17; x1 = bx + bw * .83; y0 = by + bh * .17; y1 = by + bh * .83; }
      out.face = { score: f.score || f.boxScore, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, yaw: deg(a.yaw), pitch: deg(a.pitch), roll: deg(a.roll), mesh, raw: f.meshRaw && f.meshRaw.length >= 468 ? f.meshRaw : null };   // raw: כל נקודות הרשת, למיפוי הגבות
    }
  }
  return out;
}

window.HBVision = { ready, analyze, get state() { return state; } };
})();
