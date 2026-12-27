/* סולם נורווד כראש של אדם: מבט מהצד ומבט מלמעלה לכל אחד משבעת השלבים.
   הכול מצויר כאן ב-SVG: ראש אחד, שכבת שיער אחת, ולכל שלב מסכה שמסירה את האזורים שהתקרחו.
   window.HBNorwood.mount(host, stage) בונה את הרכיב ומחזיר { show(n), play(n) }. */
(() => {
'use strict';
const NS = 'http://www.w3.org/2000/svg';
let uid = 0;

/* ---------- מבט מהצד (הפנים שמאלה), 200x232 ---------- */
const P_HEAD = 'M96 14C122 13 146 26 156 48C161 60 163 74 163 86C163 90 161 95 160 99C164 108 174 120 180 129C182 133 178 137 172 137C168 137 165 138 165 141C165 146 169 148 169 151C169 154 165 154 165 156C165 158 168 159 167 163C166 167 161 167 161 171C161 176 166 180 164 187C162 194 154 198 146 197C136 196 128 192 124 196C122 206 124 220 128 232L64 232C64 214 60 196 56 184C40 172 24 146 21 116C17 70 52 15 96 14Z';
const P_HAIR = 'M158 51C152 30 128 6 94 7C44 8 10 62 14 118C16 142 28 160 45 172C52 176 58 174 62 170C68 164 74 158 78 152C82 146 83 138 84 128C84 112 86 100 94 94C102 90 108 94 110 104C111 114 112 122 114 131C118 122 120 110 122 102C124 94 130 86 136 78C140 72 142 66 144 62C147 57 152 54 158 51Z';
const P_EAR = 'M94 98C106 94 112 106 108 120C106 130 101 139 95 137C89 134 92 124 90 114C89 106 90 100 94 98Z';
// לכל שלב: האזורים שבהם אין שיער (מבט מהצד). thin: אזור שהשיער בו רק מידלדל
const P_BALD = [null, null,
  { bald: ['M168 44L152 42C145 50 139 60 137 73L150 79L168 70Z'] },
  { bald: ['M164 58C152 53 138 49 127 51C122 59 121 70 125 81L150 84L168 73Z'] },
  { bald: ['M172 36L141 15C137 28 124 39 112 45C107 57 109 72 117 85L150 87L170 77Z'], spot: [58, 37, 20, 12, -42] },
  { bald: ['M172 36L128 4C125 22 112 34 104 42C98 56 100 74 111 87L150 89L170 78Z'], spot: [54, 42, 30, 18, -42] },
  { bald: ['M176 84L122 91C108 80 84 78 62 86C44 92 26 100 4 106L0 0L200 0Z'] },
  { bald: ['M176 96L124 104C114 92 98 84 84 88C62 96 40 118 2 142L0 0L200 0Z'] },
];

/* ---------- מבט מלמעלה (האף למעלה), 160x196 ---------- */
const T_HEAD = 'M80 26C110 26 134 54 136 98C138 140 114 174 80 174C46 174 22 140 24 98C26 54 50 26 80 26Z';
const T_HAIR = 'M31 78C38 52 58 40 80 40C102 40 122 52 129 78C138 96 141 120 136 138C128 164 106 180 80 180C54 180 32 164 24 138C19 120 22 96 31 78Z';
const T_BALD = [null, null,
  { bald: ['M27 86C30 66 44 48 64 39C62 50 58 60 50 68C44 74 40 80 39 88Z', 'M133 86C130 66 116 48 96 39C98 50 102 60 110 68C116 74 120 80 121 88Z'] },
  { bald: ['M25 92C28 68 44 46 66 37C66 52 64 66 58 78C54 86 48 92 44 100Z', 'M135 92C132 68 116 46 94 37C94 52 96 66 102 78C106 86 112 92 116 100Z'] },
  { bald: ['M23 96C26 66 46 40 80 34C114 40 134 66 137 96L118 104C114 90 108 76 100 68C92 62 68 62 60 68C52 76 46 90 42 104Z'], spot: [80, 131, 17, 17, 0] },
  { bald: ['M21 102C24 68 46 38 80 32C114 38 136 68 139 102L123 120C119 106 113 96 105 89C97 83 63 83 55 89C47 96 41 106 37 120Z'], spot: [80, 136, 30, 28, 0] },
  { bald: ['M80 32C108 32 122 60 124 100C126 134 108 158 80 158C52 158 34 134 36 100C38 60 52 32 80 32Z'] },
  { bald: ['M80 32C114 32 130 58 131 100C132 142 112 168 80 168C48 168 28 142 29 100C30 58 46 32 80 32Z'] },
];
const TEXT = ['', 'קו שיער מלא, בלי נסיגה', 'נסיגה קלה במפרצים', 'מפרצים עמוקים', 'מפרצים עמוקים ודלילות בקודקוד', 'הקודקוד מתרחב, והשיער שמפריד בינו לבין המצח מידלדל', 'החלק העליון חשוף, השיער נשאר בצדדים ובעורף', 'נשארת רצועת שיער צרה בצדדים ובעורף'];

const maskOf = (id, z, w, h, blur) => {
  if (!z) return '';
  const spot = z.spot ? `<ellipse cx="${z.spot[0]}" cy="${z.spot[1]}" rx="${z.spot[2]}" ry="${z.spot[3]}" transform="rotate(${z.spot[4]} ${z.spot[0]} ${z.spot[1]})"/>` : '';
  return `<mask id="${id}" maskUnits="userSpaceOnUse" x="-10" y="-10" width="${w + 20}" height="${h + 20}"><rect x="-10" y="-10" width="${w + 20}" height="${h + 20}" fill="#fff"/>` +
    (z.thin ? `<g fill="#000" opacity=".5" filter="url(#${id}b)">${z.thin.map(d => `<path d="${d}"/>`).join('')}</g>` : '') +
    `<g fill="#000" filter="url(#${id}b)">${z.bald.map(d => `<path d="${d}"/>`).join('')}${spot}</g></mask><filter id="${id}b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${blur}"/></filter>`;
};

/* לכל מבט: בסיס (הראש והפנים) ושכבת שיער לפי שלב. בתצוגה הגדולה הבסיס מצויר פעם אחת ורק השיער מתחלף. */
const pDefs = m => `<linearGradient id="${m}s" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DCC8"/><stop offset=".55" stop-color="#E6BFA5"/><stop offset="1" stop-color="#C4957A"/></linearGradient><clipPath id="${m}c"><path d="${P_HEAD}"/></clipPath>`;
const pBase = m => `<path d="${P_HEAD}" fill="url(#${m}s)"/>
<g clip-path="url(#${m}c)"><path d="M124 196C140 188 156 196 166 184L170 232L120 232Z" fill="#A9795F" opacity=".35"/><path d="M60 232C62 210 58 192 50 176L20 232Z" fill="#A9795F" opacity=".3"/><ellipse cx="96" cy="52" rx="60" ry="34" fill="#fff" opacity=".2"/></g>
<path d="M159 192C140 188 120 178 110 164C106 156 104 148 102 140" fill="none" stroke="#B4856B" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>
<path d="${P_EAR}" fill="#E2B79C" stroke="#B4856B" stroke-width="1.2"/><path d="M97 105C103 104 105 112 103 120C102 126 99 131 96 131" fill="none" stroke="#B4856B" stroke-width="1.2" stroke-linecap="round"/>
<path d="M141 92C148 88 157 88 163 91" fill="none" stroke="#2A2B30" stroke-width="3.4" stroke-linecap="round"/>
<path d="M146 103C150 100 156 100 159 103C156 106 150 106 146 103Z" fill="#fff"/><circle cx="154.5" cy="103" r="2.6" fill="#2A2B30"/><path d="M145 103C150 99 156 99 160 103" fill="none" stroke="#2A2B30" stroke-width="1.5" stroke-linecap="round"/>
<path d="M170 137C166 135 164 137 164 140" fill="none" stroke="#A9795F" stroke-width="1.4" stroke-linecap="round"/>
<path d="M169 156C163 156 158 155 154 153" fill="none" stroke="#A56A5B" stroke-width="1.8" stroke-linecap="round"/>`;
const pHairDefs = (m, n) => `<radialGradient id="${m}h" cx="42%" cy="18%" r="85%"><stop offset="0" stop-color="#5B5C64"/><stop offset=".5" stop-color="#2A2B30"/><stop offset="1" stop-color="#121215"/></radialGradient>${maskOf(m + 'm', P_BALD[n], 200, 232, 2.4)}`;
const pHair = (m, n) => `<g mask="${P_BALD[n] ? `url(#${m}m)` : 'none'}"><path d="${P_HAIR}" fill="url(#${m}h)"/><path d="M150 40C128 14 84 12 56 34M140 56C120 34 84 30 58 50M128 78C112 58 82 54 56 72M40 60C24 86 22 122 34 150M60 96C52 118 54 146 66 166" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".1"/></g>`;
const pSvg = (defs, body) => `<svg viewBox="0 0 200 232" aria-hidden="true"><defs>${defs}</defs><g transform="translate(200 0) scale(-1 1)">${body}</g></svg>`;

const tDefs = m => `<radialGradient id="${m}s" cx="42%" cy="34%" r="75%"><stop offset="0" stop-color="#F8E2D0"/><stop offset=".6" stop-color="#E6BFA5"/><stop offset="1" stop-color="#C4957A"/></radialGradient>`;
const tBase = m => `<ellipse cx="80" cy="182" rx="46" ry="6" fill="#14161C" opacity=".1"/>
<path d="M70 32C72 13 88 13 90 32Z" fill="#DDB096"/>
<ellipse cx="22" cy="104" rx="6.5" ry="14" fill="#DDB096" stroke="#B4856B" stroke-width="1"/><ellipse cx="138" cy="104" rx="6.5" ry="14" fill="#DDB096" stroke="#B4856B" stroke-width="1"/>
<path d="${T_HEAD}" fill="url(#${m}s)"/>`;
const tHairDefs = (m, n) => `<radialGradient id="${m}h" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#55565E"/><stop offset=".55" stop-color="#2A2B30"/><stop offset="1" stop-color="#121215"/></radialGradient>${maskOf(m + 'm', T_BALD[n], 160, 196, 2.2)}`;
const tHair = (m, n) => `<g mask="${T_BALD[n] ? `url(#${m}m)` : 'none'}"><path d="${T_HAIR}" fill="url(#${m}h)"/><path d="M80 128C78 100 74 70 66 46M80 128C88 100 94 72 100 48M80 128C60 112 42 96 32 82M80 128C100 112 118 98 128 84M80 128C58 136 40 140 28 138M80 128C102 136 120 140 132 138M80 128C74 148 70 164 66 176M80 128C86 148 90 164 94 176" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".09"/></g>`;
const tSvg = (defs, body) => `<svg viewBox="0 0 160 196" aria-hidden="true"><defs>${defs}</defs>${body}</svg>`;

const profile = (n, k) => { const m = `nwp${k}`; return pSvg(pDefs(m) + pHairDefs(m, n), pBase(m) + pHair(m, n)); };
const top = (n, k) => { const m = `nwt${k}`; return tSvg(tDefs(m) + tHairDefs(m, n), tBase(m) + tHair(m, n)); };

function mount(host, stage) {
  const k = ++uid, clamp = n => Math.max(1, Math.min(7, n | 0));
  host.classList.add('nwx');
  host.innerHTML = `<div class="nwx-hero"><div class="nwx-view" data-v="p">${pSvg(pDefs(`nwp${k}`), pBase(`nwp${k}`))}</div><div class="nwx-view" data-v="t">${tSvg(tDefs(`nwt${k}`), tBase(`nwt${k}`))}</div></div>
<p class="nwx-cap"><b></b><span></span></p>
<ol class="nwx-rail"></ol>
<p class="nwx-ends" aria-hidden="true"><span>1 שיער מלא</span><span>7 התקרחות מלאה</span></p>
<p class="nwx-tip">לחיצה על שלב מציגה אותו</p>`;
  const vp = host.querySelector('[data-v=p]'), vt = host.querySelector('[data-v=t]');
  for (let i = 1; i <= 7; i++) {
    vp.insertAdjacentHTML('beforeend', `<div class="nwx-l" data-n="${i}">${pSvg(pHairDefs(`nwp${k}_${i}`, i), pHair(`nwp${k}_${i}`, i))}</div>`);
    vt.insertAdjacentHTML('beforeend', `<div class="nwx-l" data-n="${i}">${tSvg(tHairDefs(`nwt${k}_${i}`, i), tHair(`nwt${k}_${i}`, i))}</div>`);
  }
  const rail = host.querySelector('.nwx-rail'), cap = host.querySelector('.nwx-cap');
  for (let i = 1; i <= 7; i++) {
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.dataset.n = i; b.setAttribute('aria-label', `שלב ${i}: ${TEXT[i]}`);
    b.innerHTML = top(i, `${k}r${i}`) + `<i>${i}</i>`;
    b.addEventListener('click', () => { stop(); landed = true; show(i); });
    li.append(b); rail.append(li);
  }
  let mine = clamp(stage), shown = 0, timer = 0, landed = true;
  function show(n) {
    n = clamp(n);
    host.classList.toggle('bw', n < shown); host.classList.toggle('fw', n >= shown);   // פחות שיער: השכבה הישנה נמוגה. יותר שיער: החדשה נכנסת
    shown = n;
    host.querySelectorAll('.nwx-l').forEach(l => l.classList.toggle('on', +l.dataset.n === n));
    rail.querySelectorAll('button').forEach(b => { const i = +b.dataset.n; b.classList.toggle('on', i === n); b.classList.toggle('mine', landed && i === mine); b.setAttribute('aria-pressed', String(i === n)); });
    cap.firstElementChild.textContent = landed && n === mine ? `שלב ${n}, השלב שלך` : `שלב ${n}`;
    cap.lastElementChild.textContent = TEXT[n];
  }
  function stop() { clearTimeout(timer); timer = 0; }
  // מציג את הסולם שלב אחרי שלב, מ-1 ועד השלב של המטופל, ועוצר עליו
  function play(n, onStep) {
    mine = clamp(n); stop(); landed = false; let i = 1;
    const tick = () => { if (i === mine) landed = true; show(i); onStep?.(i); if (i < mine) { i++; timer = setTimeout(tick, 560); } };
    tick();
  }
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', `סולם נורווד, מ-1 שיער מלא עד 7 התקרחות מלאה. המיקום שלך: ${mine}`);
  show(mine);
  return { show, play, stop, get shown() { return shown; }, get mine() { return mine; } };
}

window.HBNorwood = { mount, profile, top, TEXT };
})();
