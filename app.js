/* Максат 2027 — жаңы жылдын максаттары үчүн тиркеме.
   Бардык маалымат браузердин localStorage'инде сакталат. Сервер керек эмес. */
'use strict';

// ---------- Негизги жардамчылар ----------
const KEY = 'maksat-app-v1';
const THEME_KEY = 'maksat-theme';
let S = load();

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { toast('Сактоо мүмкүн болбоду: браузерде орун жетишсиз. Чоң сүрөттөрдү өчүрүп көрүңүз.'); }
}
function get(k, def) { if (S[k] === undefined) S[k] = typeof def === 'function' ? def() : def; return S[k]; }
const YEAR = () => S.year || 2027;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const today = () => iso(new Date());
const uid = () => Math.random().toString(36).slice(2, 10);
const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const MON_SHORT = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
const WD = ['Жш', 'Дш', 'Шш', 'Шр', 'Бш', 'Жм', 'Иш'];
const fmtDate = s => { if (!s) return ''; const [y, m, d] = s.split('-'); return `${+d} ${MON_SHORT[+m - 1]} ${y}`; };
const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2600);
}
function header(tool, intro) {
  return `<a href="#/" class="back">← Башкы бет</a>
  <h1>${tool.icon} ${esc(tool.name)}</h1>
  <p class="muted small">${esc(tool.en)}</p>
  ${intro ? `<div class="hint">${intro}</div>` : ''}`;
}
function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }

// ---------- 1. Бинго карта ----------
const BINGO_DEFAULT = ['12 китеп окуу', 'Жаңы тамак бышыруу', '5 км чуркоо', 'Кол менен кат жазуу', 'Жаңы шаарга баруу',
  'Таң атканын тоодон көрүү', 'Чоң ата-энеге ар жума чалуу', 'Жаңы тилден 100 сөз', 'Жаңы ресторан', 'Телефонсуз 1 дем алыш',
  'Волонтёр болуу', 'Онлайн курс бүтүрүү', 'FREE: эң негизги максатым', 'Чатырда түнөө', 'Ар ай акча чогултуу',
  'Ар ай 1 сүрөт альбомго', 'Шкафты тазалоо', 'Пикник уюштуруу', 'Сүзүүнү үйрөнүү', 'Үйгө өсүмдүк өстүрүү',
  'Концертке баруу', 'Эски досту табуу', 'Велосипед менен сейил', 'Күндөлүк 30 күн', 'Тоого чыгуу'];
const LINES = (() => {
  const L = [];
  for (let i = 0; i < 5; i++) { L.push([0, 1, 2, 3, 4].map(j => i * 5 + j)); L.push([0, 1, 2, 3, 4].map(j => j * 5 + i)); }
  L.push([0, 6, 12, 18, 24]); L.push([4, 8, 12, 16, 20]);
  return L;
})();
function bingoData() { return get('bingo', () => ({ cells: BINGO_DEFAULT.slice(), done: Array(25).fill(false).map((_, i) => i === 12) })); }
function bingoLines(b) { return LINES.filter(l => l.every(i => b.done[i])).length; }
let bingoEdit = false;
function renderBingo(el, tool) {
  const b = bingoData();
  const lines = bingoLines(b), cnt = b.done.filter(Boolean).length;
  el.innerHTML = header(tool, 'Ар бир клеткага жылдын ичинде аткарчу бир максат жазыңыз. Аткарганда клетканы басыңыз. Катар, мамыча же диагональ толсо, «Бинго!» болот.') + `
  <div class="toolbar">
    <button id="bEdit" class="${bingoEdit ? 'primary' : ''}">${bingoEdit ? '✓ Даяр' : '✎ Максаттарды өзгөртүү'}</button>
    <button id="bShuf">⤨ Аралаштыруу</button>
    <button id="bPrint">⎙ Басып чыгаруу</button>
    <button id="bReset" class="danger">Белгилерди тазалоо</button>
  </div>
  <p><b>${cnt}</b> / 25 аткарылды · Бинго: <b>${lines}</b> сызык</p>
  <h2 style="margin-top:0" class="noprint"></h2>
  <div class="bingo-h"><div>B</div><div>I</div><div>N</div><div>G</div><div>O</div></div>
  <div class="bingo ${bingoEdit ? 'edit' : ''}" id="bGrid">${b.cells.map((c, i) =>
    `<div class="bcell ${b.done[i] && !bingoEdit ? 'on' : ''} ${i === 12 ? 'free' : ''}" data-i="${i}">${bingoEdit ? `<textarea data-i="${i}" maxlength="80">${esc(c)}</textarea>` : esc(c) || '<span class="muted">—</span>'}</div>`).join('')}</div>`;
  $('#bEdit').onclick = () => { bingoEdit = !bingoEdit; renderBingo(el, tool); };
  $('#bPrint').onclick = () => { if (bingoEdit) { bingoEdit = false; renderBingo(el, tool); } setTimeout(() => window.print(), 50); };
  $('#bShuf').onclick = () => {
    const idx = [...Array(25).keys()].filter(i => i !== 12);
    const pairs = idx.map(i => [b.cells[i], b.done[i]]);
    for (let i = pairs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pairs[i], pairs[j]] = [pairs[j], pairs[i]]; }
    idx.forEach((i, k) => { b.cells[i] = pairs[k][0]; b.done[i] = pairs[k][1]; });
    save(); renderBingo(el, tool);
  };
  $('#bReset').onclick = () => { if (confirm('Бардык белгилерди тазалайсызбы? Максаттар калат.')) { b.done = b.done.map(() => false); save(); renderBingo(el, tool); } };
  if (bingoEdit) {
    $$('#bGrid textarea').forEach(t => t.oninput = () => { b.cells[+t.dataset.i] = t.value; save(); });
  } else {
    $$('#bGrid .bcell').forEach(c => c.onclick = () => {
      const i = +c.dataset.i, before = bingoLines(b);
      b.done[i] = !b.done[i]; save();
      const after = bingoLines(b);
      renderBingo(el, tool);
      if (after > before) { toast('🎉 БИНГО! ' + after + ' сызык толду'); $('#bGrid').classList.add('celebrate'); }
    });
  }
}

// ---------- 2. Мандала карта ----------
function mandalaData() {
  return get('mandala', () => {
    const g = Array.from({ length: 9 }, () => Array(9).fill(''));
    g[4][4] = 'Жылдын чоң максаты';
    const dirs = ['Ден соолук', 'Окуу', 'Акча', 'Үй-бүлө', '', 'Иш', 'Достор', 'Саякат', 'Мүнөз'];
    dirs.forEach((d, k) => { if (k !== 4) { g[4][k] = d; g[k][4] = d; } });
    return { g, done: Array.from({ length: 9 }, () => Array(9).fill(false)) };
  });
}
let mandalaEdit = false;
function renderMandala(el, tool) {
  const m = mandalaData();
  let total = 0, done = 0;
  for (let b = 0; b < 9; b++) for (let c = 0; c < 9; c++) if (b !== 4 && c !== 4 && m.g[b][c].trim()) { total++; if (m.done[b][c]) done++; }
  el.innerHTML = header(tool, 'Ортоңку клеткага бир чоң максат жазыңыз. Анын айланасына 8 багыт, ал эми ар бир багыттын айланасына ошого жеткирчү 8 кичинекей кадам жазылат. Багыттар өзүнөн-өзү сырткы блокторго көчүрүлөт.') + `
  <div class="toolbar">
    <button id="mEdit" class="${mandalaEdit ? 'primary' : ''}">${mandalaEdit ? '✓ Даяр' : '✎ Толтуруу'}</button>
    <button id="mPrint">⎙ Басып чыгаруу</button>
  </div>
  <p>Кадамдар: <b>${done}</b> / ${total} аткарылды</p>
  <div class="mandala" id="mGrid">${[...Array(9).keys()].map(b => `<div class="mblock">${[...Array(9).keys()].map(c => {
    const core = b === 4 && c === 4, dir = (b === 4 || c === 4) && !core;
    const cls = core ? 'core' : dir ? 'dir' : (m.done[b][c] ? 'done' : '');
    const v = m.g[b][c];
    return `<div class="mc ${cls}" data-b="${b}" data-c="${c}">${mandalaEdit ? `<textarea data-b="${b}" data-c="${c}" maxlength="60">${esc(v)}</textarea>` : esc(v)}</div>`;
  }).join('')}</div>`).join('')}</div>`;
  $('#mEdit').onclick = () => { mandalaEdit = !mandalaEdit; renderMandala(el, tool); };
  $('#mPrint').onclick = () => { if (mandalaEdit) { mandalaEdit = false; renderMandala(el, tool); } setTimeout(() => window.print(), 50); };
  if (mandalaEdit) {
    $$('#mGrid textarea').forEach(t => t.oninput = () => {
      const b = +t.dataset.b, c = +t.dataset.c;
      m.g[b][c] = t.value;
      if (b === 4 && c !== 4) { m.g[c][4] = t.value; const tw = $(`#mGrid textarea[data-b="${c}"][data-c="4"]`); if (tw) tw.value = t.value; }
      else if (c === 4 && b !== 4) { m.g[4][b] = t.value; const tw = $(`#mGrid textarea[data-b="4"][data-c="${b}"]`); if (tw) tw.value = t.value; }
      save();
    });
  } else {
    $$('#mGrid .mc').forEach(x => x.onclick = () => {
      const b = +x.dataset.b, c = +x.dataset.c;
      if (b === 4 || c === 4 || !m.g[b][c].trim()) return;
      m.done[b][c] = !m.done[b][c]; save(); renderMandala(el, tool);
    });
  }
}

// ---------- 3. Турмуш дөңгөлөгү ----------
const WHEEL_COLORS = ['#1D9E75', '#378ADD', '#D85A30', '#7F77DD', '#D4537E', '#BA7517', '#639922', '#878787'];
function wheelData() {
  return get('wheel', () => ({ areas: ['Ден соолук', 'Үй-бүлө', 'Достор', 'Иш / карьера', 'Акча', 'Окуу / өсүү', 'Эс алуу', 'Руханий дүйнө'].map(n => ({ n, v: 5 })) }));
}
function wheelSvg(areas, size = 320) {
  const r = size / 2 - 10, n = areas.length;
  let s = `<svg viewBox="${-size / 2} ${-size / 2} ${size} ${size}" width="100%" style="max-width:${size}px" role="img" aria-label="Турмуш дөңгөлөгү">`;
  for (let k = 2; k <= 10; k += 2) s += `<circle r="${r * k / 10}" fill="none" stroke="var(--line2)" stroke-width="${k === 10 ? 1.2 : .6}"/>`;
  areas.forEach((a, i) => {
    const a1 = i * 2 * Math.PI / n - Math.PI / 2, a2 = a1 + 2 * Math.PI / n, R = r * Math.max(0.3, a.v) / 10;
    s += `<path d="M0 0 L${(R * Math.cos(a1)).toFixed(1)} ${(R * Math.sin(a1)).toFixed(1)} A${R} ${R} 0 0 1 ${(R * Math.cos(a2)).toFixed(1)} ${(R * Math.sin(a2)).toFixed(1)}Z" fill="${WHEEL_COLORS[i % 8]}" fill-opacity=".85" stroke="var(--card)" stroke-width="1.5"/>`;
    s += `<line x1="0" y1="0" x2="${(r * Math.cos(a1)).toFixed(1)}" y2="${(r * Math.sin(a1)).toFixed(1)}" stroke="var(--line2)" stroke-width=".6"/>`;
  });
  return s + '</svg>';
}
function renderWheel(el, tool) {
  const w = wheelData();
  const draw = () => {
    $('#wSvg').innerHTML = wheelSvg(w.areas);
    const sorted = w.areas.map((a, i) => ({ ...a, i })).sort((x, y) => x.v - y.v);
    const avg = (w.areas.reduce((s, a) => s + a.v, 0) / w.areas.length).toFixed(1);
    $('#wInfo').innerHTML = `Орточо баа: <b>${avg}</b> / 10<br>Эң көп көңүл бура турган тармактар: <b>${esc(sorted[0].n)}</b> (${sorted[0].v}) жана <b>${esc(sorted[1].n)}</b> (${sorted[1].v}). Ушул эки тармакка жыл үчүн максат коюп көрүңүз.`;
  };
  el.innerHTML = header(tool, 'Ар бир тармакка азыркы абалыңызга жараша 1ден 10го чейин баа бериңиз. Дөңгөлөк канчалык тегерек болсо, турмуш ошончолук тең салмактуу. Эң кыска бөлүктөр жылдын максаттарына айланат.') + `
  <div class="wheelwrap">
    <div><div id="wSvg"></div><p id="wInfo" class="small" style="margin-top:12px"></p></div>
    <div class="card">${w.areas.map((a, i) => `<div class="slider">
      <span class="dot" style="background:${WHEEL_COLORS[i]}"></span>
      <input type="text" value="${esc(a.n)}" data-i="${i}" aria-label="Тармактын аты">
      <input type="range" min="1" max="10" step="1" value="${a.v}" data-i="${i}" aria-label="Баа">
      <b id="wv${i}">${a.v}</b></div>`).join('')}
    </div>
  </div>`;
  $$('.slider input[type=range]').forEach(r => r.oninput = () => { const i = +r.dataset.i; w.areas[i].v = +r.value; $('#wv' + i).textContent = r.value; save(); draw(); });
  $$('.slider input[type=text]').forEach(t => t.oninput = () => { w.areas[+t.dataset.i].n = t.value; save(); draw(); });
  draw();
}

// ---------- 4. Жылдын сөзү ----------
function renderWord(el, tool) {
  const w = get('word', () => ({ w: '', why: '', how: '' }));
  el.innerHTML = header(tool, 'Бүт жылга бир гана сөз тандаңыз. Мисалы: «Батылдык», «Тынчтык», «Ден соолук», «Өсүү». Кыйын чечим чыкканда өзүңүздөн сураңыз: «Бул менин сөзүмө туура келеби?»') + `
  <div class="card">
    <div class="word" id="wBig">${esc(w.w) || '<span class="muted">Сөзүңүз</span>'}</div>
    <p class="muted" style="text-align:center">${YEAR()}</p>
  </div>
  <h2>Сөз</h2><input id="wW" maxlength="30" value="${esc(w.w)}" placeholder="Мисалы: Батылдык">
  <h2>Эмне үчүн ушул сөз?</h2><textarea id="wWhy" placeholder="Бул сөз мен үчүн эмнени билдирет…">${esc(w.why)}</textarea>
  <h2>Бул сөз менен кантип жашайм?</h2><textarea id="wHow" placeholder="Мисалы: ар жума жаңы бир нерсени сынайм…">${esc(w.how)}</textarea>`;
  $('#wW').oninput = e => { w.w = e.target.value; $('#wBig').innerHTML = esc(w.w) || '<span class="muted">Сөзүңүз</span>'; save(); };
  $('#wWhy').oninput = e => { w.why = e.target.value; save(); };
  $('#wHow').oninput = e => { w.how = e.target.value; save(); };
}

// ---------- 5. Ар айга бир чакырык ----------
const MONTH_IDEAS = ['Кантсыз ай', 'Ар күнү 10 бет китеп', 'Эрте туруу', 'Күнүнө 8000 кадам', 'Ар күнү 2 л суу', 'Ар күнү бир жаңы сөз',
  'Соцтармаксыз кечтер', 'Ар жума жаңы тамак', 'Ар күнү 10 мүнөт медитация', 'Ар күнү ыраазычылык жазуу', 'Ар күнү 20 отжимание', 'Жыл жыйынтыгы'];
function renderMonths(el, tool) {
  const ms = get('months', () => MONTH_IDEAS.map(t => ({ t, done: false, note: '' })));
  const now = new Date(), curM = now.getFullYear() === YEAR() ? now.getMonth() : -1;
  el.innerHTML = header(tool, 'Ар бир айга бир гана жаңы адат же чакырык. Бир ай кыска, ошондуктан аткаруу оңой. Мисалдарды өзүңүзгө ылайык өзгөртүңүз.') + `
  <p><b>${ms.filter(m => m.done).length}</b> / 12 ай ийгиликтүү өттү</p>
  <div class="mgrid">${ms.map((m, i) => `<div class="mcard ${m.done ? 'done' : ''} ${i === curM ? 'now' : ''}">
    <div class="mh"><span>${MONTHS[i]}${i === curM ? ' · азыр' : ''}</span><button class="chk ${m.done ? 'on' : ''}" data-i="${i}" aria-label="Аткарылды">${m.done ? '✓' : ''}</button></div>
    <input data-i="${i}" data-f="t" value="${esc(m.t)}" placeholder="Чакырык">
    <input data-i="${i}" data-f="note" value="${esc(m.note)}" placeholder="Эскертме (милдеттүү эмес)" style="margin-top:6px;font-size:13px">
  </div>`).join('')}</div>`;
  $$('.mcard input').forEach(t => t.oninput = () => { ms[+t.dataset.i][t.dataset.f] = t.value; save(); });
  $$('.mcard .chk').forEach(b => b.onclick = () => { const m = ms[+b.dataset.i]; m.done = !m.done; save(); renderMonths(el, tool); });
}

// ---------- 6. Адат трекери ----------
let habitMonth = null;
function renderHabits(el, tool) {
  const h = get('habits', () => ({ list: [{ id: uid(), name: 'Суу ичүү' }, { id: uid(), name: 'Китеп окуу' }, { id: uid(), name: 'Спорт' }], log: {} }));
  const now = new Date();
  if (!habitMonth) habitMonth = { y: now.getFullYear() === YEAR() ? YEAR() : YEAR(), m: now.getFullYear() === YEAR() ? now.getMonth() : 0 };
  const { y, m } = habitMonth, nd = daysIn(y, m), td = today();
  const key = d => `${y}-${p2(m + 1)}-${p2(d)}`;
  el.innerHTML = header(tool, 'Күн сайын кайталаган адаттарыңызды жазыңыз. Аткарган күнү тиешелүү клетканы басыңыз. Бүгүнкү күн сары алкак менен белгиленет.') + `
  <div class="toolbar">
    <button id="hPrev">‹</button><b style="align-self:center;min-width:130px;text-align:center">${MONTHS[m]} ${y}</b><button id="hNext">›</button>
  </div>
  <div class="htable"><table>
    <tr><th class="name"></th>${[...Array(nd).keys()].map(i => `<th>${i + 1}<br><span class="muted">${WD[new Date(y, m, i + 1).getDay()]}</span></th>`).join('')}<th>Бары</th><th></th></tr>
    ${h.list.map(hb => {
      let c = 0;
      const cells = [...Array(nd).keys()].map(i => { const k = key(i + 1), on = (h.log[k] || []).includes(hb.id); if (on) c++; return `<td><button class="hd ${on ? 'on' : ''} ${k === td ? 'today' : ''}" data-k="${k}" data-h="${hb.id}" aria-label="${i + 1}"></button></td>`; }).join('');
      return `<tr><td class="name">${esc(hb.name)}</td>${cells}<td><b>${c}</b></td><td><button class="x" data-del="${hb.id}" aria-label="Өчүрүү">×</button></td></tr>`;
    }).join('')}
  </table></div>
  <div class="row" style="margin-top:12px"><input id="hNew" placeholder="Жаңы адат, мисалы: 10 мүнөт басуу" maxlength="40"><button id="hAdd" class="primary">+ Кошуу</button></div>`;
  $('#hPrev').onclick = () => { habitMonth.m--; if (habitMonth.m < 0) { habitMonth.m = 11; habitMonth.y--; } renderHabits(el, tool); };
  $('#hNext').onclick = () => { habitMonth.m++; if (habitMonth.m > 11) { habitMonth.m = 0; habitMonth.y++; } renderHabits(el, tool); };
  $$('.hd').forEach(b => b.onclick = () => {
    const k = b.dataset.k, id = b.dataset.h, arr = h.log[k] || (h.log[k] = []);
    const ix = arr.indexOf(id); if (ix >= 0) arr.splice(ix, 1); else arr.push(id);
    if (!arr.length) delete h.log[k];
    save(); renderHabits(el, tool);
  });
  $$('[data-del]').forEach(b => b.onclick = () => { if (confirm('Бул адатты өчүрөсүзбү?')) { h.list = h.list.filter(x => x.id !== b.dataset.del); save(); renderHabits(el, tool); } });
  const add = () => { const v = $('#hNew').value.trim(); if (!v) return; h.list.push({ id: uid(), name: v }); save(); renderHabits(el, tool); $('#hNew').focus(); };
  $('#hAdd').onclick = add; $('#hNew').onkeydown = e => { if (e.key === 'Enter') add(); };
}

// ---------- 7. Жыл пикселдер менен ----------
const MOODS = [['Эң сонун', '#1D9E75'], ['Жакшы', '#97C459'], ['Кадимки', '#EF9F27'], ['Чарчаңкы', '#85B7EB'], ['Кайгылуу', '#7F77DD']];
let moodBrush = 0;
function renderPixels(el, tool) {
  const px = get('pixels', () => ({}));
  const y = YEAR();
  const counts = MOODS.map(() => 0); Object.keys(px).forEach(k => { if (k.startsWith(y + '-')) counts[px[k]]++; });
  el.innerHTML = header(tool, 'Ар бир күндүн аягында ошол күндүн маанайына жараша түс тандап, клетканы басыңыз. Жылдын аягында бүт жылыңыз бир түстүү сүрөткө айланат.') + `
  <div class="palette">${MOODS.map((md, i) => `<button class="${i === moodBrush ? 'sel' : ''}" data-m="${i}"><span class="sw" style="background:${md[1]}"></span>${md[0]} · ${counts[i]}</button>`).join('')}</div>
  <div class="pixels" id="pxG">
    <div></div>${MON_SHORT.map(m => `<div style="text-align:center" class="muted">${m[0]}</div>`).join('')}
    ${[...Array(31).keys()].map(d => `<div class="muted" style="text-align:right;padding-right:4px">${d + 1}</div>` + [...Array(12).keys()].map(m => {
      if (d + 1 > daysIn(y, m)) return '<div class="px na"></div>';
      const k = `${y}-${p2(m + 1)}-${p2(d + 1)}`, v = px[k];
      return `<button class="px" data-k="${k}" title="${d + 1} ${MONTHS[m]}" style="${v !== undefined ? 'background:' + MOODS[v][1] : ''}${k === today() ? ';outline:2px solid var(--text)' : ''}"></button>`;
    }).join('')).join('')}
  </div>`;
  $$('.palette button').forEach(b => b.onclick = () => { moodBrush = +b.dataset.m; renderPixels(el, tool); });
  $$('#pxG .px[data-k]').forEach(b => b.onclick = () => {
    const k = b.dataset.k;
    if (px[k] === moodBrush) delete px[k]; else px[k] = moodBrush;
    save(); renderPixels(el, tool);
  });
}

// ---------- 8. 12 жумалык жыл ----------
function renderQuarters(el, tool) {
  const qs = get('quarters', () => [0, 1, 2, 3].map(() => ({ goals: ['', '', ''], weeks: Array(12).fill(false) })));
  el.innerHTML = header(tool, 'Жылды 12 жумалык 4 бөлүккө бөлүңүз. Ар бир бөлүккө 2–3 гана максат коюңуз. Ар жуманын аягында планды аткарган болсоңуз, ошол жуманы белгилеңиз.') + `
  <div class="mgrid" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">${qs.map((q, i) => {
    const c = q.weeks.filter(Boolean).length;
    return `<div class="mcard">
      <div class="mh"><span>${i + 1}-чейрек · ${MON_SHORT[i * 3]}–${MON_SHORT[i * 3 + 2]}</span><span class="muted small">${c}/12</span></div>
      ${q.goals.map((g, j) => `<input data-q="${i}" data-g="${j}" value="${esc(g)}" placeholder="${j + 1}-максат" style="margin-bottom:5px">`).join('')}
      <div class="weeks">${q.weeks.map((w, j) => `<button class="wk ${w ? 'on' : ''}" data-q="${i}" data-w="${j}">${j + 1}</button>`).join('')}</div>
      <div class="bar"><i style="width:${pct(c, 12)}%;background:var(--blue)"></i></div>
    </div>`;
  }).join('')}</div>`;
  $$('input[data-g]').forEach(t => t.oninput = () => { qs[+t.dataset.q].goals[+t.dataset.g] = t.value; save(); });
  $$('.wk').forEach(b => b.onclick = () => { const q = qs[+b.dataset.q]; q.weeks[+b.dataset.w] = !q.weeks[+b.dataset.w]; save(); renderQuarters(el, tool); });
}

// ---------- 9. SMART максаттар ----------
const SMART_F = [['s', 'S', 'Так', 'Так эмне кылам?'], ['m', 'M', 'Өлчөнөт', 'Кантип өлчөйм?'], ['a', 'A', 'Аткарылат', 'Колумдан келеби? Кантип?'], ['r', 'R', 'Маанилүү', 'Эмне үчүн мага керек?'], ['t', 'T', 'Мөөнөт', 'Качанга чейин?']];
function renderSmart(el, tool) {
  const list = get('smart', () => [{ id: uid(), title: 'Англис тилин үйрөнүү', s: 'B1 деңгээлге жетүү', m: 'Онлайн тесттин жыйынтыгы', a: 'Күнүнө 30 мүнөт сабак', r: 'Жаңы жумуш табуу үчүн', t: '30-июнь', done: false }]);
  el.innerHTML = header(tool, 'Бүдөмүк тилекти так максатка айлантыңыз. Мисалы, «англисче үйрөнөм» эмес, «июнга чейин B1 тестин тапшырам». Ар бир тамга бир суроо.') + `
  <div id="smL">${list.map(g => `<div class="smartcard">
    <div class="row" style="margin-bottom:10px"><button class="chk ${g.done ? 'on' : ''}" data-done="${g.id}">${g.done ? '✓' : ''}</button>
      <input data-id="${g.id}" data-f="title" value="${esc(g.title)}" placeholder="Максаттын аталышы" style="font-weight:600">
      <button class="x" data-del="${g.id}" aria-label="Өчүрүү">×</button></div>
    ${SMART_F.map(f => `<div class="sm-row"><span class="sm-l">${f[1]}</span><span class="lbl small muted">${f[2]}</span><input data-id="${g.id}" data-f="${f[0]}" value="${esc(g[f[0]])}" placeholder="${f[3]}"></div>`).join('')}
  </div>`).join('')}</div>
  <button id="smAdd" class="primary">+ Жаңы SMART максат</button>`;
  const find = id => list.find(g => g.id === id);
  $$('#smL input').forEach(t => t.oninput = () => { find(t.dataset.id)[t.dataset.f] = t.value; save(); });
  $$('[data-done]').forEach(b => b.onclick = () => { const g = find(b.dataset.done); g.done = !g.done; save(); renderSmart(el, tool); });
  $$('[data-del]').forEach(b => b.onclick = () => { if (confirm('Бул максатты өчүрөсүзбү?')) { S.smart = list.filter(g => g.id !== b.dataset.del); save(); renderSmart(el, tool); } });
  $('#smAdd').onclick = () => { list.push({ id: uid(), title: '', s: '', m: '', a: '', r: '', t: '', done: false }); save(); renderSmart(el, tool); };
}

// ---------- 10. YearCompass (жылдык ой жүгүртүү) ----------
const COMPASS = {
  past: ['Өткөн жылдын эң маанилүү 3 окуясы кайсы?', 'Эмнеге эң көп сыймыктанам?', 'Эң чоң кыйынчылык эмне болду жана андан эмне үйрөндүм?', 'Кимге ыраазымын?', 'Эмнени өзүмө кечиришим керек?', 'Өткөн жылды 3 сөз менен сүрөттөсөм:', 'Эмнени артта калтырып, коё берем?'],
  future: ['Келерки жыл кандай болушун каалайм? Кыялданып жазыңыз.', 'Эмнени көбүрөөк кылам?', 'Эмнени азыраак кылам?', 'Жаңы эмнени үйрөнөм?', 'Кимдер менен көбүрөөк убакыт өткөрөм?', 'Өзүмө кандай белек берем?', 'Келерки жылга 3 негизги максат:', 'Жылдын сөзү же ураны:']
};
let compassTab = 'past';
function renderCompass(el, tool) {
  const c = get('compass', () => ({ past: {}, future: {} }));
  const qs = COMPASS[compassTab];
  const filled = k => COMPASS[k].filter((_, i) => (c[k][i] || '').trim()).length;
  el.innerHTML = header(tool, 'Эки бөлүктөн турат: адегенде өткөн жылга кайрылып, андан кийин келерки жылды пландайсыз. Тынч жерде, шашпай толтуруңуз.') + `
  <div class="tabs">
    <button data-t="past" class="${compassTab === 'past' ? 'sel' : ''}">← ${YEAR() - 1}: артка кароо (${filled('past')}/${COMPASS.past.length})</button>
    <button data-t="future" class="${compassTab === 'future' ? 'sel' : ''}">${YEAR()}: алдыга кароо → (${filled('future')}/${COMPASS.future.length})</button>
  </div>
  ${qs.map((q, i) => `<div class="qa"><label>${i + 1}. ${esc(q)}</label><textarea data-i="${i}">${esc(c[compassTab][i] || '')}</textarea></div>`).join('')}`;
  $$('.tabs button').forEach(b => b.onclick = () => { compassTab = b.dataset.t; renderCompass(el, tool); window.scrollTo(0, 0); });
  $$('.qa textarea').forEach(t => t.oninput = () => { c[compassTab][+t.dataset.i] = t.value; save(); });
}

// ---------- 11. Кыял тактасы ----------
const V_COLORS = [['#E1F5EE', '#085041'], ['#FAECE7', '#712B13'], ['#EEEDFE', '#3C3489'], ['#FBEAF0', '#72243E'], ['#FAEEDA', '#633806'], ['#E6F1FB', '#0C447C'], ['#2C2C2C', '#EFEFEF']];
let vColor = 0;
function resizeImage(file, max = 700) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        res(cv.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = rej; img.src = r.result;
    };
    r.onerror = rej; r.readAsDataURL(file);
  });
}
function renderVision(el, tool) {
  const v = get('vision', () => [
    { id: uid(), text: 'Деңиз жээгинде эс алуу', c: 5, big: true },
    { id: uid(), text: 'Ден соолук', c: 0 }, { id: uid(), text: '«Тынчтык»', c: 2 }, { id: uid(), text: 'Өз үйүм', c: 1 }, { id: uid(), text: 'Жаңы тил', c: 4 }]);
  el.innerHTML = header(tool, 'Кыялдарыңызды сүрөт жана сөз менен бир тактага чогултуңуз. Сүрөт кошсоңуз, ал ушул телефондо же компьютерде гана сакталат. Чоңойтуу үчүн «⤢» баскычын басыңыз.') + `
  <div class="card noprint" style="margin-bottom:14px">
    <div class="row"><input id="vText" placeholder="Сөз же кыял, мисалы: Японияга саякат" maxlength="60"><button id="vAdd" class="primary">+ Сөз кошуу</button></div>
    <div class="palette" style="margin:10px 0 6px">${V_COLORS.map((c, i) => `<button data-c="${i}" class="${i === vColor ? 'sel' : ''}" style="background:${c[0]};width:30px;height:30px;padding:0" aria-label="Түс ${i + 1}"></button>`).join('')}</div>
    <label class="btn" style="cursor:pointer">🖼 Сүрөт кошуу<input type="file" id="vImg" accept="image/*" style="display:none"></label>
    <span class="small muted">  Сүрөткө текст кошуу үчүн адегенде жогоруга сөз жазыңыз.</span>
  </div>
  <div class="toolbar"><button id="vPrint">⎙ Басып чыгаруу</button></div>
  <div class="vgrid">${v.map(t => {
    const col = V_COLORS[t.c || 0];
    return t.img
      ? `<div class="vt img ${t.big ? 'big' : ''}" style="background-image:url(${t.img})"><span>${esc(t.text)}</span><button class="sz" data-big="${t.id}">⤢</button><button class="x" data-del="${t.id}">×</button></div>`
      : `<div class="vt ${t.big ? 'big' : ''}" style="background:${col[0]};color:${col[1]}"><span>${esc(t.text)}</span><button class="sz" data-big="${t.id}">⤢</button><button class="x" data-del="${t.id}">×</button></div>`;
  }).join('')}</div>`;
  $$('.palette button[data-c]').forEach(b => b.onclick = () => { vColor = +b.dataset.c; $$('.palette button[data-c]').forEach(x => x.classList.toggle('sel', x === b)); });
  const addText = () => { const t = $('#vText').value.trim(); if (!t) return; v.push({ id: uid(), text: t, c: vColor }); save(); renderVision(el, tool); };
  $('#vAdd').onclick = addText; $('#vText').onkeydown = e => { if (e.key === 'Enter') addText(); };
  $('#vImg').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const img = await resizeImage(f); v.push({ id: uid(), text: $('#vText').value.trim(), img }); save(); renderVision(el, tool); }
    catch (err) { toast('Сүрөттү ачуу мүмкүн болбоду'); }
  };
  $$('[data-del]').forEach(b => b.onclick = () => { S.vision = v.filter(t => t.id !== b.dataset.del); save(); renderVision(el, tool); });
  $$('[data-big]').forEach(b => b.onclick = () => { const t = v.find(t => t.id === b.dataset.big); t.big = !t.big; save(); renderVision(el, tool); });
  $('#vPrint').onclick = () => window.print();
}

// ---------- 12. Кубаныч банкасы ----------
const NOTE_COLORS = ['#FAC775', '#F5C4B3', '#9FE1CB', '#B5D4F4', '#CECBF6', '#F4C0D1', '#C0DD97'];
let jarOpen = false;
function renderJar(el, tool) {
  const j = get('jar', () => []);
  el.innerHTML = header(tool, 'Жыл бою жакшы окуяларды, кубанычтуу учурларды бул жерге жазып туруңуз. Америкада банканы 31-декабрда ачып, баарын бирге окушат. Бирок каалаган убакта ачса да болот.') + `
  <div class="row"><input id="jT" placeholder="Бүгүн эмне жакшы болду?" maxlength="200"><button id="jAdd" class="primary">Банкага салуу</button></div>
  <div class="jar" id="jar" title="Ачуу үчүн басыңыз"><div class="lid"></div><div class="body">${j.slice(-60).map((n, i) => `<div class="note" style="background:${NOTE_COLORS[i % 7]};transform:rotate(${(i * 37) % 30 - 15}deg)"></div>`).join('')}</div></div>
  <p class="jarcount">Банкада <b>${j.length}</b> кубаныч бар</p>
  <div style="text-align:center"><button id="jOpen">${jarOpen ? 'Банканы жабуу' : '📖 Банканы ачып окуу'}</button></div>
  ${jarOpen ? `<ul class="list" style="margin-top:16px">${j.slice().reverse().map(n => `<li class="li"><span class="sw" style="background:${NOTE_COLORS[j.indexOf(n) % 7]}"></span><span class="tx">${esc(n.t)}</span><span class="date">${fmtDate(n.d)}</span><button class="x" data-del="${n.id}">×</button></li>`).join('') || '<p class="muted">Азырынча бош.</p>'}</ul>` : ''}`;
  const add = () => { const t = $('#jT').value.trim(); if (!t) return; j.push({ id: uid(), t, d: today() }); save(); renderJar(el, tool); toast('Кубаныч банкага салынды ✨'); };
  $('#jAdd').onclick = add; $('#jT').onkeydown = e => { if (e.key === 'Enter') add(); };
  $('#jOpen').onclick = $('#jar').onclick = () => { jarOpen = !jarOpen; renderJar(el, tool); };
  $$('[data-del]').forEach(b => b.onclick = () => { if (confirm('Өчүрөсүзбү?')) { S.jar = j.filter(n => n.id !== b.dataset.del); save(); renderJar(el, tool); } });
}

// ---------- 13. Келечектеги өзүмө кат ----------
let letterView = null;
function renderLetter(el, tool) {
  const L = get('letters', () => []);
  const td = today();
  const defOpen = `${YEAR()}-12-31`;
  if (letterView) {
    const l = L.find(x => x.id === letterView);
    el.innerHTML = `<a href="#/letter" class="back" id="lBack">← Каттар</a><h1>✉️ ${fmtDate(l.created)} күнү жазылган кат</h1><p class="muted small">Ачылуучу күн: ${fmtDate(l.open)}</p><div class="letterbody">${esc(l.text)}</div>`;
    $('#lBack').onclick = e => { e.preventDefault(); letterView = null; renderLetter(el, tool); };
    return;
  }
  el.innerHTML = header(tool, 'Бүгүнкү ойлоруңузду, үмүттөрүңүздү жана суроолоруңузду келечектеги өзүңүзгө жазыңыз. Кат белгиленген күнгө чейин жабык турат.') + `
  <div class="card">
    <textarea id="lT" style="min-height:180px" placeholder="Урматтуу келечектеги мен,&#10;&#10;Азыр ${YEAR() - 1}-жылдын аягы. Мен азыр…"></textarea>
    <div class="row" style="margin-top:10px"><label class="small muted">Ачылуучу күн:</label><input type="date" id="lD" value="${defOpen}" style="max-width:180px;flex:none"><button id="lSave" class="primary">✉️ Мөөр басып сактоо</button></div>
  </div>
  <h2>Каттарым</h2>
  ${L.length ? L.map(l => {
    const ready = td >= l.open;
    return `<div class="li"><span style="font-size:22px">${ready ? '📬' : '🔒'}</span><span class="tx">${fmtDate(l.created)} жазылган<br><span class="small muted">${ready ? 'Ачууга даяр!' : 'Ачылат: ' + fmtDate(l.open)}</span></span>
    <button data-open="${l.id}" class="${ready ? 'primary' : ''}">${ready ? 'Ачуу' : 'Эрте ачуу'}</button><button class="x" data-del="${l.id}">×</button></div>`;
  }).join('') : '<p class="muted">Азырынча кат жок.</p>'}`;
  $('#lSave').onclick = () => {
    const t = $('#lT').value.trim(), d = $('#lD').value;
    if (!t) { toast('Адегенде кат жазыңыз'); return; }
    if (!d || d <= td) { toast('Ачылуучу күн келечекте болушу керек'); return; }
    L.push({ id: uid(), text: t, open: d, created: td }); save(); renderLetter(el, tool); toast('Кат мөөрлөндү 🔒');
  };
  $$('[data-open]').forEach(b => b.onclick = () => {
    const l = L.find(x => x.id === b.dataset.open);
    if (td < l.open && !confirm('Бул кат азырынча ачылбашы керек. Баары бир ачасызбы?')) return;
    letterView = l.id; renderLetter(el, tool); window.scrollTo(0, 0);
  });
  $$('[data-del]').forEach(b => b.onclick = () => { if (confirm('Катты биротоло өчүрөсүзбү?')) { S.letters = L.filter(x => x.id !== b.dataset.del); save(); renderLetter(el, tool); } });
}

// ---------- 14. Тизмелер (жалпы курал) ----------
function makeList(cfg) {
  return function render(el, tool) {
    const list = get(cfg.key, () => (cfg.seed || []).map(t => ({ id: uid(), t, done: false, d: today() })));
    let extra = '';
    if (cfg.key === 'l101') {
      const start = get('l101start', () => `${YEAR()}-01-01`);
      const end = new Date(start); end.setDate(end.getDate() + 1001);
      const left = Math.ceil((end - new Date(today())) / 864e5);
      const c = list.filter(x => x.done).length;
      extra = `<div class="card" style="margin-bottom:14px"><div class="row"><span class="small muted">Башталган күн:</span><input type="date" id="l1s" value="${start}" style="max-width:180px;flex:none"><span class="small">Аяктайт: <b>${fmtDate(iso(end))}</b> · ${left > 0 ? `<b>${left}</b> күн калды` : 'мөөнөт бүттү'}</span></div>
        <p style="margin:10px 0 0"><b>${c}</b> / 101 аткарылды · ${list.length} жазылды</p><div class="bar"><i style="width:${pct(c, 101)}%"></i></div></div>`;
    } else if (cfg.check) {
      const c = list.filter(x => x.done).length;
      extra = `<p><b>${c}</b> / ${list.length} аткарылды</p>`;
    }
    let items = list;
    let body;
    if (cfg.byDate) {
      const groups = {};
      list.forEach(x => (groups[x.d] = groups[x.d] || []).push(x));
      const days = Object.keys(groups).sort().reverse();
      body = days.map(d => `<h2 style="font-size:15px">${d === today() ? 'Бүгүн' : fmtDate(d)} · ${groups[d].length} ${cfg.word || ''}</h2><ul class="list">${groups[d].map(item).join('')}</ul>`).join('') || '<p class="muted">Азырынча эч нерсе жок.</p>';
    } else {
      body = `<ul class="list">${items.map(item).join('')}</ul>`;
    }
    function item(x) {
      return `<li class="li ${cfg.check && x.done ? 'done' : ''}">
        ${cfg.check ? `<button class="chk ${x.done ? 'on' : ''}" data-t="${x.id}">${x.done ? '✓' : ''}</button>` : `<span style="font-size:17px">${cfg.mark}</span>`}
        <span class="tx">${esc(x.t)}</span>${cfg.showDate && !cfg.byDate ? `<span class="date">${fmtDate(x.dd || x.d)}</span>` : ''}
        <button class="x" data-del="${x.id}" aria-label="Өчүрүү">×</button></li>`;
    }
    el.innerHTML = header(tool, cfg.intro) + extra + `
      <div class="row" style="margin-bottom:14px"><input id="lnew" placeholder="${esc(cfg.ph)}" maxlength="150">${cfg.dateInput ? `<input type="date" id="lnd" style="max-width:170px;flex:none" title="Качан (милдеттүү эмес)">` : ''}<button id="ladd" class="primary">+ Кошуу</button></div>
      ${body}`;
    const add = () => {
      const t = $('#lnew').value.trim(); if (!t) return;
      const o = { id: uid(), t, done: false, d: today() };
      if (cfg.dateInput && $('#lnd').value) o.dd = $('#lnd').value;
      if (cfg.key === 'l101' && list.length >= 101) { toast('101 максат толду!'); return; }
      list.push(o); save(); render(el, tool); $('#lnew').focus();
    };
    $('#ladd').onclick = add; $('#lnew').onkeydown = e => { if (e.key === 'Enter') add(); };
    $$('[data-t]').forEach(b => b.onclick = () => { const x = list.find(i => i.id === b.dataset.t); x.done = !x.done; save(); render(el, tool); });
    $$('[data-del]').forEach(b => b.onclick = () => { S[cfg.key] = list.filter(i => i.id !== b.dataset.del); save(); render(el, tool); });
    const s1 = $('#l1s'); if (s1) s1.onchange = () => { S.l101start = s1.value; save(); render(el, tool); };
  };
}

// ---------- Куралдардын тизмеси ----------
const TOOLS = [
  { id: 'bingo', sec: 0, icon: '🎯', bg: 'var(--accent-bg)', name: 'Бинго карта', en: 'Goal bingo card · 5×5', render: renderBingo,
    stat: () => { const b = bingoData(); const c = b.done.filter(Boolean).length; return [`${c}/25 · бинго: ${bingoLines(b)}`, pct(c, 25)]; } },
  { id: 'vision', sec: 0, icon: '🖼️', bg: 'var(--pink-bg)', name: 'Кыял тактасы', en: 'Vision board', render: renderVision,
    stat: () => [`${(S.vision || []).length} карточка`] },
  { id: 'word', sec: 0, icon: '✨', bg: 'var(--purple-bg)', name: 'Жылдын сөзү', en: 'Word of the year', render: renderWord,
    stat: () => [S.word && S.word.w ? '«' + S.word.w + '»' : 'Сөз тандала элек'] },
  { id: 'months', sec: 0, icon: '🗓️', bg: 'var(--blue-bg)', name: 'Ар айга бир чакырык', en: '12-month challenge', render: renderMonths,
    stat: () => { const c = (S.months || []).filter(m => m.done).length; return [`${c}/12 ай`, pct(c, 12)]; } },
  { id: 'habits', sec: 0, icon: '📊', bg: 'var(--accent-bg)', name: 'Адат трекери', en: 'Habit tracker', render: renderHabits,
    stat: () => { const h = S.habits; if (!h) return ['Баштала элек']; const t = (h.log[today()] || []).length; return [`Бүгүн: ${t}/${h.list.length}`, pct(t, h.list.length)]; } },
  { id: 'bucket', sec: 0, icon: '🪣', bg: 'var(--amber-bg)', name: 'Өмүр тизмеси', en: 'Bucket list / 30 before 30', key: 'bucket',
    render: makeList({ key: 'bucket', check: true, ph: 'Өмүрүмдө бир жолу… мисалы: парашют менен секирүү', intro: 'Өмүр бою же белгилүү бир жашка чейин жасагыңыз келген нерселер. Мисалы, «30 жашка чейин 30 нерсе».', seed: ['Ысык-Көлдү айланып чыгуу', 'Парашют менен секирүү', 'Японияга баруу'] }) },

  { id: 'mandala', sec: 1, icon: '🔷', bg: 'var(--coral-bg)', name: 'Мандала карта', en: 'Ohtani grid · 9×9', render: renderMandala,
    stat: () => { const m = S.mandala; if (!m) return ['Толтурула элек']; let t = 0, d = 0; for (let b = 0; b < 9; b++) for (let c = 0; c < 9; c++) if (b !== 4 && c !== 4 && m.g[b][c].trim()) { t++; if (m.done[b][c]) d++; } return [`${d}/${t} кадам`, pct(d, t)]; } },
  { id: 'wheel', sec: 1, icon: '🎡', bg: 'var(--amber-bg)', name: 'Турмуш дөңгөлөгү', en: 'Wheel of life', render: renderWheel,
    stat: () => { const w = S.wheel; if (!w) return ['Баа бериле элек']; return [`Орточо: ${(w.areas.reduce((s, a) => s + a.v, 0) / w.areas.length).toFixed(1)}/10`]; } },
  { id: 'quarters', sec: 1, icon: '⏱️', bg: 'var(--blue-bg)', name: '12 жумалык жыл', en: '12-week year', render: renderQuarters,
    stat: () => { const q = S.quarters; if (!q) return ['Баштала элек']; const c = q.reduce((s, x) => s + x.weeks.filter(Boolean).length, 0); return [`${c}/48 жума`, pct(c, 48)]; } },
  { id: 'smart', sec: 1, icon: '🎓', bg: 'var(--purple-bg)', name: 'SMART максаттар', en: 'Specific · Measurable · Achievable · Relevant · Time-bound', render: renderSmart,
    stat: () => { const l = S.smart || []; const c = l.filter(g => g.done).length; return [`${c}/${l.length} аткарылды`, pct(c, l.length)]; } },
  { id: 'compass', sec: 1, icon: '🧭', bg: 'var(--accent-bg)', name: 'YearCompass', en: 'Өткөн жыл жана келерки жыл', render: renderCompass,
    stat: () => { const c = S.compass; if (!c) return ['Баштала элек']; const n = Object.values(c.past).filter(v => v.trim()).length + Object.values(c.future).filter(v => v.trim()).length; const t = COMPASS.past.length + COMPASS.future.length; return [`${n}/${t} суроо`, pct(n, t)]; } },
  { id: 'l101', sec: 1, icon: '💯', bg: 'var(--coral-bg)', name: '1001 күндө 101 иш', en: '101 in 1001', key: 'l101',
    render: makeList({ key: 'l101', check: true, ph: 'Жаңы максат (жалпысынан 101 болот)', intro: 'Болжол менен 2,75 жылга (1001 күн) 101 максат. Бир жылдан узак болгондуктан, шашылбай, ар кандай кичине жана чоң нерселерди жазса болот.' }) },

  { id: 'jar', sec: 2, icon: '🫙', bg: 'var(--amber-bg)', name: 'Кубаныч банкасы', en: 'Good things jar', render: renderJar,
    stat: () => [`${(S.jar || []).length} кубаныч`] },
  { id: 'letter', sec: 2, icon: '✉️', bg: 'var(--coral-bg)', name: 'Келечектеги өзүмө кат', en: 'Letter to future self', render: renderLetter,
    stat: () => { const l = S.letters || []; const r = l.filter(x => today() >= x.open).length; return [l.length ? `${l.length} кат${r ? ' · ' + r + ' ачууга даяр' : ''}` : 'Кат жок']; } },
  { id: 'pixels', sec: 2, icon: '🟩', bg: 'var(--accent-bg)', name: 'Жыл пикселдер менен', en: 'Year in pixels', render: renderPixels,
    stat: () => { const n = Object.keys(S.pixels || {}).filter(k => k.startsWith(YEAR() + '-')).length; return [`${n} күн боёлду`, pct(n, 365)]; } },

  { id: 'notdo', sec: 3, icon: '🚫', bg: 'var(--red-bg)', name: 'Жасабай турган иштер', en: 'Not-to-do list', key: 'notdo',
    render: makeList({ key: 'notdo', mark: '🚫', ph: 'Мен мындан ары … кылбайм', intro: 'Эмне кылбай турганыңызды алдын ала чечип алыңыз. Бул тизме көп учурда to-do тизмесинен да пайдалуураак.', seed: ['Уктаар алдында телефон кармоо', 'Ашыкча убада берүү', 'Түнкү 12ден кийин тамак жеш'] }) },
  { id: 'tada', sec: 3, icon: '🎉', bg: 'var(--purple-bg)', name: 'Ta-da list', en: 'Бүткөн иштердин тизмеси', key: 'tada',
    render: makeList({ key: 'tada', mark: '✅', byDate: true, word: 'иш', ph: 'Бүгүн эмне бүттү? Мисалы: апама чалдым', intro: 'План эмес, бүгүн бүтүргөн нерселериңизди жазыңыз, ал тургай кичинекейлерин да. Күн аягында канча нерсе жасаганыңызды көрөсүз. Та-да!' }) },
  { id: 'reverse', sec: 3, icon: '⭐', bg: 'var(--amber-bg)', name: 'Тескери өмүр тизмеси', en: 'Reverse bucket list', key: 'reverse',
    render: makeList({ key: 'reverse', mark: '⭐', showDate: true, dateInput: true, ph: 'Буга чейин эмнеге жетиштим?', intro: 'Буга чейин жасап койгон нерселериңизди жазыңыз. Бул өзүңүзгө ыраазычылык сезимин берет жана канча жолду басып өткөнүңүздү көрсөтөт.' }) },
];
TOOLS.forEach(t => { if (t.key && !t.stat) t.stat = () => { const l = S[t.key] || []; if (t.id === 'l101') { const c = l.filter(x => x.done).length; return [`${c}/101`, pct(c, 101)]; } if (t.id === 'bucket') { const c = l.filter(x => x.done).length; return [`${c}/${l.length} аткарылды`, pct(c, l.length)]; } if (t.id === 'tada') return [`Бүгүн: ${l.filter(x => x.d === today()).length} иш`]; return [`${l.length} жазуу`]; }; });
const SECTIONS = ['Эң популярдуулар', 'Пландоо', 'Эскерүү жана сезим', '«Тескери» ыкмалар'];

// ---------- Башкы бет ----------
function renderHome(el) {
  const w = S.word && S.word.w;
  el.innerHTML = `<div class="hero"><h1>${YEAR()}-жылдын максаттары</h1>
    <p class="muted">${w ? `Жылдын сөзү: <b style="color:var(--text)">«${esc(w)}»</b>. ` : ''}Америкада жана дүйнөдө популярдуу максат коюунун ${TOOLS.length} ыкмасы бир жерде. Бирден баштаңыз, анан башкаларын кошо бересиз.</p></div>
  ${SECTIONS.map((s, i) => `<div class="sect">${s}</div><div class="grid">${TOOLS.filter(t => t.sec === i).map(t => {
    const [st, p] = t.stat();
    return `<a class="tile" href="#/${t.id}"><div class="ic" style="background:${t.bg}">${t.icon}</div><h3>${esc(t.name)}</h3><div class="en">${esc(t.en)}</div><div class="st">${esc(st)}</div>${p !== undefined ? `<div class="bar"><i style="width:${p}%"></i></div>` : ''}</a>`;
  }).join('')}</div>`).join('')}`;
}

// ---------- Жөндөөлөр ----------
function renderSettings(el) {
  el.innerHTML = `<a href="#/" class="back">← Башкы бет</a><h1>⚙ Жөндөөлөр</h1>
  <h2>Жыл</h2>
  <div class="row"><select id="sYear" style="max-width:160px">${[2025, 2026, 2027, 2028, 2029, 2030].map(y => `<option ${y === YEAR() ? 'selected' : ''}>${y}</option>`).join('')}</select></div>
  <p class="small muted" style="margin-top:6px">Пикселдер, адат трекери жана ай чакырыктары ушул жылга ылайык көрсөтүлөт.</p>
  <h2>Камдык көчүрмө</h2>
  <p class="small muted">Маалыматтар ушул браузерде гана сакталат. Телефон алмаштырсаңыз же браузер тазаланса, жоголуп кетиши мүмкүн. Ошондуктан мезгил-мезгили менен файл катары сактап коюңуз. Бул файлды башка түзмөктө «Файлдан калыбына келтирүү» аркылуу ача аласыз.</p>
  <div class="toolbar"><button id="sExp" class="primary">⬇ Файл катары сактоо</button>
    <label class="btn" style="cursor:pointer">⬆ Файлдан калыбына келтирүү<input type="file" id="sImp" accept="application/json,.json" style="display:none"></label></div>
  <h2>Баарын өчүрүү</h2>
  <button id="sReset" class="danger">Бардык маалыматтарды өчүрүү</button>`;
  $('#sYear').onchange = e => { S.year = +e.target.value; habitMonth = null; save(); $('#yearLabel').textContent = YEAR(); toast('Жыл: ' + YEAR()); };
  $('#sExp').onclick = () => {
    const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `maksat-${today()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('#sImp').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try { const d = JSON.parse(r.result); if (typeof d !== 'object' || !d) throw 0; if (!confirm('Азыркы маалыматтар файлдагылар менен алмаштырылат. Улантасызбы?')) return; S = d; save(); toast('Калыбына келтирилди'); route(); }
      catch (err) { toast('Файл туура эмес'); }
    };
    r.readAsText(f);
  };
  $('#sReset').onclick = () => { if (confirm('Бардык максаттар, каттар жана сүрөттөр биротоло өчөт. Ишенесизби?') && confirm('Акыркы жолу сурайм: баарын өчүрөсүзбү?')) { S = {}; save(); toast('Баары өчүрүлдү'); location.hash = '#/'; route(); } };
}

// ---------- Маршрутизатор жана тема ----------
function route() {
  const id = (location.hash.replace(/^#\/?/, '') || '').split('?')[0];
  const el = $('#app');
  $('#yearLabel').textContent = YEAR();
  if (id !== 'letter') letterView = null;
  const tool = TOOLS.find(t => t.id === id);
  if (tool) { tool.render(el, tool); document.title = tool.name + ' · Максат ' + YEAR(); }
  else if (id === 'settings') { renderSettings(el); document.title = 'Жөндөөлөр · Максат ' + YEAR(); }
  else { renderHome(el); document.title = 'Максат ' + YEAR(); }
}
let lastRoute = null;
window.addEventListener('hashchange', () => { route(); const r = location.hash; if (r !== lastRoute) window.scrollTo(0, 0); lastRoute = r; });

function applyTheme(t) { document.documentElement.dataset.theme = t; try { localStorage.setItem(THEME_KEY, t); } catch (e) { } }
(function initTheme() {
  let t; try { t = localStorage.getItem(THEME_KEY); } catch (e) { }
  if (!t) t = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  applyTheme(t);
  $('#themeBtn').onclick = () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
})();
route();
