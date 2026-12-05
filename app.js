/* DSE Maths Core - Past Paper Bank */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

const state = {
  topics: [], years: [],
  done: new Set(JSON.parse(localStorage.getItem('dsebank.done') || '[]')),
  q: '', exam: 'all', yr: 'all', paper: 'all',
  zoom: true, mode: 'question'
};
const save = () => localStorage.setItem('dsebank.done', JSON.stringify([...state.done]));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const byId = id => state.topics.find(t => t.id === id);
const qkey = (t, q) => t.id + '#' + q.i;

function allQuestions() {
  const out = [];
  for (const t of state.topics) for (const q of t.q) out.push({ ...q, t });
  return out;
}
function passes(q) {
  if (state.exam !== 'all' && q.exam !== state.exam) return false;
  if (state.paper !== 'all' && String(q.pp) !== state.paper) return false;
  if (state.yr !== 'all') {
    const [lo, hi] = state.yr.split('-').map(Number);
    if (q.yr < lo || q.yr > hi) return false;
  }
  if (state.q) {
    const hay = (q.txt || '') + ' ' + q.yr + ' ' + q.qn + ' ' + (q.item || '') + ' ' + q.t.name + ' ' + q.t.id + ' ' + q.exam;
    if (!hay.toLowerCase().includes(state.q.toLowerCase())) return false;
  }
  return true;
}
const filtered = () => allQuestions().filter(passes);
const qlabel = q => q.yr + ' · P' + q.pp + ' · ' + (q.isref ? ('ref ' + q.pp + '-' + q.qn) : ('Q' + q.qn)) + (q.pt ? '(' + q.pt + ')' : '');

/* ---------------- shared pieces ---------------- */
function filterBar() {
  const opts = (v, list) => list.map(([val, lbl]) => `<option value="${val}"${v === val ? ' selected' : ''}>${lbl}</option>`).join('');
  return `<div class="filterbar">
    <label>Exam<select id="fExam">${opts(state.exam, [['all','All'],['HKDSE','DSE 2012–'],['HKCEE','CE –2011']])}</select></label>
    <label>Years<select id="fYear">${opts(state.yr, [['all','All'],['2012-2025','2012–2025'],['2000-2011','2000–2011'],['1990-1999','1990–1999'],['1980-1989','1980–1989']])}</select></label>
    <label>Paper<select id="fPaper">${opts(state.paper, [['all','All'],['1','Paper 1'],['2','Paper 2']])}</select></label>
    <span class="fcount">${filtered().length} questions</span>
  </div>`;
}

function viewHome() {
  const f = filtered();
  const per = new Map();
  for (const q of f) per.set(q.t.id, (per.get(q.t.id) || 0) + 1);
  const card = t => {
    const n = per.get(t.id) || 0;
    const ys = t.q.map(q => q.yr);
    const span = ys.length ? Math.min(...ys) + '–' + Math.max(...ys) : '—';
    const doneN = t.q.filter(q => state.done.has(qkey(t, q))).length;
    const pct = t.q.length ? Math.round(doneN / t.q.length * 100) : 0;
    return `<a class="topic-card" href="#/topic/${t.id}">
      <span class="done-dot ${doneN ? 'on' : ''}" style="${doneN ? '' : 'opacity:.18'}"></span>
      <div class="tc-top"><span class="chip p${t.paper}">P${t.paper} · Topic ${t.num}</span></div>
      <h3>${esc(t.name)}</h3>
      <div class="tc-meta"><span>${t.q.length} q</span><span>${span}</span>${doneN ? `<span style="color:var(--acc)">${doneN} done</span>` : ''}</div>
    </a>`;
  };
  const p1 = state.topics.filter(t => t.paper === 1), p2 = state.topics.filter(t => t.paper === 2);
  return `<h1>Past papers by topic</h1>
  <p class="sub">Core Mathematics — Paper 1 (18 topics) and Paper 2 (17 topics), covering DSE 2012–2025 and CE 1980–2011. Every question is listed with its year and number; the scan opens right here, with no download.</p>
  ${filterBar()}
  <h2>Paper 1</h2><div class="grid">${p1.map(card).join('')}</div>
  <h2>Paper 2</h2><div class="grid">${p2.map(card).join('')}</div>`;
}

function viewTopic(id) {
  const t = byId(id);
  if (!t) return viewHome();
  if (state.topicId !== id) { state.topicId = id; state.page = 1; state.mode = 'question'; }
  const list = t.q.filter(passes);
  const groups = new Map();
  for (const q of list) { if (!groups.has(q.yr)) groups.set(q.yr, []); groups.get(q.yr).push(q); }
  const yrs = [...groups.keys()].sort((a, b) => b - a);
  const rows = yrs.map(y => `<div class="qgroup"><div class="qgroup-head"><span>${y}</span><span>${groups.get(y).length}</span></div>
    ${groups.get(y).map(q => `<div class="qrow ${state.done.has(qkey(t,q)) ? 'done' : ''}" data-i="${q.i}">
      <span class="tick">✓</span><span class="qn">P${q.pp} ${q.isref ? '#' + q.qn : 'Q' + q.qn}</span>
      <span class="qt">${esc((q.txt || '').slice(0, 64) || (q.item || ''))}</span></div>`).join('')}
  </div>`).join('');
  return `<div class="crumbs"><a href="#/">All topics</a> / Paper ${t.paper} / Topic ${t.num}</div>
  <h1><span class="chip p${t.paper}">Paper ${t.paper} · Topic ${t.num}</span> ${esc(t.name)}</h1>
  <p class="sub">${t.q.length} questions · ${t.q.length ? Math.min(...t.q.map(q=>q.yr)) + '–' + Math.max(...t.q.map(q=>q.yr)) : ''} · ${t.pages.length} scanned pages from the dse.life topic booklet</p>
  <div class="split">
    <div class="qlist">
      <div class="qlist-head"><input id="qFilter" placeholder="Filter this topic…" value="${esc(state.q)}"></div>
      ${rows || '<div class="empty">No questions match.</div>'}
    </div>
    <div class="viewer" id="viewer">
      <div class="viewer-bar">
        <button class="btn" id="prevQ">← Prev</button><button class="btn" id="nextQ">Next →</button>
        <span class="qmeta" id="qInfo"></span><span class="spacer"></span>
        <button class="btn" id="pgPrev" title="Previous page">◀</button>
        <span class="qmeta" id="pgLabel"></span>
        <button class="btn" id="pgNext" title="Next page">▶</button>
        <button class="btn" id="toggleZoom">Full page</button>
        <button class="btn" id="markBtn">Mark done</button>
        <a class="btn" href="${t.pdf}" target="_blank" rel="noopener">Open PDF</a>
        <a class="btn" href="${t.raw}" target="_blank" rel="noopener">Original</a>
      </div>
      <div class="viewer-stage" id="stage"><div class="empty">Pick a question on the left.</div></div>
    </div>
  </div>`;
}

function viewYears() {
  const ys = state.years.filter(y => {
    if (state.exam !== 'all' && y.cat !== state.exam) return false;
    if (state.yr !== 'all') { const [lo, hi] = state.yr.split('-').map(Number); if (y.yr < lo || y.yr > hi) return false; }
    return true;
  });
  const cards = ys.map(y => {
    const L = [];
    if (y.p1) L.push(`<a class="lnk" href="#/year/${encodeURIComponent(y.yr)}/p1">Paper 1</a>`);
    if (y.p2) L.push(`<a class="lnk" href="#/year/${encodeURIComponent(y.yr)}/p2">Paper 2</a>`);
    if (y.ans) L.push(`<a class="lnk ans" href="#/year/${encodeURIComponent(y.yr)}/ans">Answers</a>`);
    if (!L.length) L.push('<span style="color:var(--ink-3);font-size:12.5px">No file</span>');
    return `<div class="year-card"><h3>${esc(y.yr)} <span style="font-family:Outfit;font-size:12px;color:var(--ink-3);font-weight:400">${esc(y.cat)}</span></h3><div class="row">${L.join('')}</div></div>`;
  }).join('');
  return `<h1>Past papers by year</h1>
  <p class="sub">Full papers and marking schemes, opened in place — no download.</p>
  ${filterBar()}
  <div class="year-grid">${cards}</div>`;
}

function viewYear(yr, kind) {
  const y = state.years.find(v => String(v.yr) === String(yr));
  if (!y) return viewYears();
  const kinds = [['p1','Paper 1'],['p2','Paper 2'],['ans','Answers']].filter(k => y[k[0]] || (y[k[0] + 'pages'] || []).length);
  const active = kind && kinds.some(k => k[0] === kind) ? kind : (kinds[0] || ['p1'])[0];
  const pages = y[active + 'pages'] || [];
  const body = pages.length
    ? `<div class="pageimg" id="pageimg">${pages.map((p, i) => `<img src="${p}" alt="page ${i+1}" loading="lazy">`).join('')}</div>`
    : `<iframe src="${y[active]}" title="${esc(active)}"></iframe>`;
  return `<div class="crumbs"><a href="#/years">All years</a> / ${esc(y.yr)}</div>
  <h1>${esc(y.yr)} ${esc(y.cat)} Mathematics</h1>
  <p class="sub">${y.cat === 'DSE' ? 'Hong Kong Diploma of Secondary Education Examination' : 'Hong Kong Certificate of Education Examination'}</p>
  <div class="viewer">
    <div class="viewer-bar">
      ${kinds.map(k => `<button class="btn ${k[0] === active ? 'primary' : ''}" data-kind="${k[0]}">${k[1]}</button>`).join('')}
      <span class="spacer"></span>
      ${y[active] ? `<a class="btn" href="${y[active]}" target="_blank" rel="noopener">Open in new tab</a>` : ''}
    </div>
    <div class="viewer-stage ${pages.length ? 'paged' : ''}">${body}</div>
  </div>`;
}

function viewDrill() {
  const qs = filtered().filter(q => q.t.pages.length);
  if (!qs.length) return '<h1>Drill</h1><div class="empty">No questions match the current filters.</div>';
  const q = qs[Math.floor(Math.random() * qs.length)];
  const t = q.t, k = qkey(t, q);
  const page = (t.pages[q.pg - 1]) || t.pages[0];
  return `<h1>Drill</h1>
  <p class="sub">A random question from the current filter. Answer it, then hit Next.</p>
  ${filterBar()}
  <div class="viewer" style="margin-top:16px">
    <div class="viewer-bar">
      <span class="qmeta"><span class="big">${esc(t.name)}</span><span>${qlabel(q)}</span></span>
      <span class="spacer"></span>
      <button class="btn ${state.done.has(k) ? 'primary' : ''}" id="drillDone">${state.done.has(k) ? '✓ Done' : 'Mark done'}</button>
      <button class="btn" id="drillNext">Next question →</button>
    </div>
    <div class="viewer-stage" id="drillStage"></div>
  </div>`;
}

function viewProgress() {
  const total = allQuestions().length, done = state.done.size;
  const rows = state.topics.map(t => {
    const d = t.q.filter(q => state.done.has(qkey(t, q))).length;
    const pct = t.q.length ? Math.round(d / t.q.length * 100) : 0;
    return { t, d, pct };
  });
  return `<h1>Progress</h1>
  <p class="sub">${done} of ${total} questions marked done. Stored in this browser only.</p>
  <div class="bar"><i style="width:${total ? done / total * 100 : 0}%"></i></div>
  <div style="margin:16px 0 24px"><button class="btn" id="resetProg">Reset progress</button></div>
  <h2>By topic</h2>
  <div class="card" style="padding:4px 14px 12px">
    ${rows.map(x => `<div style="padding:9px 0;border-bottom:1px solid var(--line-2)">
      <div style="display:flex;justify-content:space-between;font-size:14px;gap:10px">
        <span><span class="chip p${x.t.paper}">P${x.t.paper} T${x.t.num}</span> ${esc(x.t.name)}</span>
        <span style="font-family:'JetBrains Mono',monospace;font-size:12px;color:var(--ink-3);white-space:nowrap">${x.d}/${x.t.q.length} · ${x.pct}%</span>
      </div><div class="bar" style="margin:6px 0 0"><i style="width:${x.pct}%"></i></div></div>`).join('')}
  </div>`;
}

/* ---------------- render + wire ---------------- */
function render() {
  const hash = (location.hash || '#/').replace(/^#\/?/, '');
  const seg = hash.split('/');
  let html, tab = 'home';
  if (seg[0] === 'topic') { html = viewTopic(seg[1]); }
  else if (seg[0] === 'year') { html = viewYear(decodeURIComponent(seg[1]), seg[2]); }
  else if (seg[0] === 'years') { html = viewYears(); tab = 'years'; }
  else if (seg[0] === 'drill') { html = viewDrill(); tab = 'drill'; }
  else if (seg[0] === 'progress') { html = viewProgress(); tab = 'progress'; }
  else html = viewHome();
  $('#view').innerHTML = html;
  $$('#tabs a').forEach(a => a.classList.toggle('active', a.dataset.tab === tab));
  $('#progressPill').textContent = state.done.size;
  wire();
}

function currentTopic() { return byId(location.hash.split('/')[2]); }

function wire() {
  const bind = (sel, ev, fn) => { const e = $(sel); if (e) e.addEventListener(ev, fn); };
  bind('#fExam', 'change', e => { state.exam = e.target.value; render(); });
  bind('#fYear', 'change', e => { state.yr = e.target.value; render(); });
  bind('#fPaper', 'change', e => { state.paper = e.target.value; render(); });
  bind('#qFilter', 'input', e => { state.q = e.target.value; render(); const i = $('#qFilter'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } });
  bind('#prevQ', 'click', () => step(-1));
  bind('#nextQ', 'click', () => step(1));
  bind('#pgPrev', 'click', () => { const t = currentTopic(); if (t) { showPage(t, (state.page || 1) - 1); state.mode = 'page'; const b = $('#toggleZoom'); if (b) b.textContent = 'Question only'; } });
  bind('#pgNext', 'click', () => { const t = currentTopic(); if (t) { showPage(t, (state.page || 1) + 1); state.mode = 'page'; const b = $('#toggleZoom'); if (b) b.textContent = 'Question only'; } });
  bind('#toggleZoom', 'click', () => {
    state.mode = state.mode === 'question' ? 'page' : 'question';
    const b = $('#toggleZoom'); if (b) b.textContent = state.mode === 'question' ? 'Full page' : 'Question only';
    const t = currentTopic(); const q = selected(t);
    if (t && q) showQ(t, q);
  });
  bind('#markBtn', 'click', () => {
    const t = currentTopic(); const q = selected(t);
    if (!t || !q) return;
    const k = qkey(t, q);
    markDone(k, !state.done.has(k));
    $('#markBtn').classList.toggle('primary', state.done.has(k));
    $('#markBtn').textContent = state.done.has(k) ? '✓ Done' : 'Mark done';
    const row = $('.qrow[data-i="' + q.i + '"]');
    if (row) row.classList.toggle('done', state.done.has(k));
  });
  bind('#drillNext', 'click', () => render());
  bind('#drillDone', 'click', () => { const q = drillQuestion(); if (q) { const k = qkey(q.t, q); markDone(k, !state.done.has(k)); render(); } });
  bind('#resetProg', 'click', () => { if (confirm('Clear all progress on this device?')) { state.done.clear(); save(); render(); } });
  $$('[data-kind]').forEach(b => b.addEventListener('click', () => {
    const y = state.years.find(v => String(v.yr) === decodeURIComponent(location.hash.split('/')[2]));
    if (y) location.hash = '#/year/' + encodeURIComponent(y.yr) + '/' + b.dataset.kind;
  }));
  $$('.qrow').forEach(r => r.addEventListener('click', () => {
    const t = currentTopic(); if (!t) return;
    const q = t.q.find(x => String(x.i) === r.dataset.i);
    if (q) { showQ(t, q); r.classList.add('active'); }
  }));
  if ($('#drillStage')) renderDrill();
  const tt = currentTopic();
  if (tt && !$('.qrow.active')) showPage(tt, state.page || 1);
}

let drillSel = null;
function drillQuestion() {
  const qs = filtered().filter(q => q.t.pages.length);
  if (!qs.length) return null;
  if (!drillSel || !qs.some(q => q.i === drillSel.i && q.t.id === drillSel.t.id)) drillSel = qs[Math.floor(Math.random() * qs.length)];
  return drillSel;
}

function selected(t) {
  const el = $('.qrow.active');
  if (!el || !t) return null;
  return t.q.find(x => String(x.i) === el.dataset.i);
}

function showQ(t, q) {
  const stage = $('#stage');
  if (!stage) return;
  if (q.pg) state.page = q.pg;
  const info = $('#qInfo');
  if (info) info.innerHTML = '<span class="big">' + esc(qlabel(q)) + '</span>' + (q.item ? ' <span>' + esc(q.item) + '</span>' : '') + (q.exam ? ' <span>' + esc(q.exam) + '</span>' : '');
  if (!q.pg) {
    stage.innerHTML = '<div class="textq"><p class="note">This question is indexed from the dse.life topic list; its position in the scan is still being located. Browse the booklet pages with ◀ ▶, or open the original PDF.</p>' +
      (q.txt ? '<div class="qtext">' + esc(q.txt) + '</div>' : '<p class="qtext">Question text not available.</p>') +
      '<div style="margin-top:12px"><a class="btn" href="' + t.pdf + '" target="_blank" rel="noopener">Open PDF</a></div></div>';
    stage.style.height = '';
    const lbl0 = $('#pgLabel'); if (lbl0) lbl0.textContent = 'Page ? / ' + t.pages.length;
    return;
  }
  const page = t.pages[q.pg - 1];
  if (!page) { stage.innerHTML = '<div class="empty">Scan page not available.</div>'; return; }
  const src = page.s || page;
  const rect = q.rect;
  if (state.mode === 'question' && rect && rect[2] > 40) {
    stage.innerHTML = '<div class="cropwrap"><img id="cropImg" src="' + src + '"></div>';
    const img = $('#cropImg');
    const apply = () => {
      const dw = img.naturalWidth || 1, dh = img.naturalHeight || 1;
      const ow = page.ow || dw, oh = page.oh || dh;
      const kx = dw / ow, ky = dh / oh;
      const rx = rect[0] * kx, ry = rect[1] * ky, rw = rect[2] * kx, rh = rect[3] * ky;
      const k = Math.max(0.3, (stage.clientWidth - 30) / Math.max(40, rw));
      img.style.width = (dw * k) + 'px';
      img.style.left = (-rx * k) + 'px';
      img.style.top = (-ry * k) + 'px';
      stage.style.height = Math.min(760, Math.max(240, rh * k + 28)) + 'px';
    };
    img.addEventListener('load', apply);
    if (img.complete) apply();
  } else {
    stage.innerHTML = '<div class="pageimg"><img src="' + src + '"></div>';
    stage.style.height = '';
  }
  const lbl = $('#pgLabel');
  if (lbl) lbl.textContent = 'Page ' + (state.page || 1) + ' / ' + t.pages.length;
}

function showPage(t, pg) {
  const stage = $('#stage');
  if (!stage || !t.pages.length) return;
  state.page = Math.max(1, Math.min(t.pages.length, pg));
  const p = t.pages[state.page - 1];
  stage.innerHTML = '<div class="pageimg"><img src="' + (p.s || p) + '"></div>';
  stage.style.height = '';
  const lbl = $('#pgLabel');
  if (lbl) lbl.textContent = 'Page ' + state.page + ' / ' + t.pages.length;
}

function step(dir) {
  const t = currentTopic(); if (!t) return;
  const list = t.q.filter(passes);
  const cur = $('.qrow.active');
  let idx = cur ? list.findIndex(q => String(q.i) === cur.dataset.i) : -1;
  idx = Math.max(0, Math.min(list.length - 1, idx + dir));
  const q = list[idx]; if (!q) return;
  $$('.qrow').forEach(r => r.classList.remove('active'));
  const row = $('.qrow[data-i="' + q.i + '"]');
  if (row) { row.classList.add('active'); row.scrollIntoView({ block: 'nearest' }); }
  showQ(t, q);
}

function markDone(k, on) { on ? state.done.add(k) : state.done.delete(k); save(); }

function renderDrill() {
  const q = drillQuestion(); if (!q) return;
  const stage = $('#drillStage');
  const page = q.t.pages[q.pg - 1] || q.t.pages[0];
  const src = page.s || page;
  const rect = q.rect;
  if (rect && rect[2] > 40) {
    stage.innerHTML = '<div class="cropwrap"><img id="cropImg" src="' + src + '"></div>';
    const img = $('#cropImg');
    const apply = () => {
      const dw = img.naturalWidth || 1, dh = img.naturalHeight || 1;
      const ow = page.ow || dw, oh = page.oh || dh;
      const kx = dw / ow, ky = dh / oh;
      const rx = rect[0] * kx, ry = rect[1] * ky, rw = rect[2] * kx, rh = rect[3] * ky;
      const k = Math.max(0.3, (stage.clientWidth - 30) / Math.max(40, rw));
      img.style.width = (dw * k) + 'px';
      img.style.left = (-rx * k) + 'px';
      img.style.top = (-ry * k) + 'px';
      stage.style.height = Math.min(760, Math.max(240, rh * k + 28)) + 'px';
    };
    img.addEventListener('load', apply); if (img.complete) apply();
  } else {
    stage.innerHTML = '<div class="pageimg"><img src="' + src + '"></div>';
  }
}

async function boot() {
  let t, y;
  if (window.DSE_DATA) {
    t = { topics: window.DSE_DATA.topics };
    y = { years: window.DSE_DATA.years };
  } else {
    [t, y] = await Promise.all([
      fetch('data/topics.json').then(r => r.json()),
      fetch('data/years.json').then(r => r.json())
    ]);
  }
  state.topics = t.topics; state.years = y.years;
  $('#themeBtn').addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme');
    document.documentElement.setAttribute('data-theme', cur === 'dark' ? 'light' : 'dark');
    localStorage.setItem('dsebank.theme', cur === 'dark' ? 'light' : 'dark');
  });
  const saved = localStorage.getItem('dsebank.theme');
  if (saved) document.documentElement.setAttribute('data-theme', saved);
  $('#search').addEventListener('input', e => {
    state.q = e.target.value.trim();
    if (!location.hash.startsWith('#/topic')) render();
  });
  window.addEventListener('hashchange', () => { drillSel = null; render(); });
  document.addEventListener('keydown', e => {
    if (e.target.matches('input, textarea, select')) {
      if (e.key === 'Escape') e.target.blur();
      return;
    }
    if (location.hash.startsWith('#/topic')) {
      if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); }
      if (e.key === 'ArrowRight') { step(1); e.preventDefault(); }
      if (e.key === 'f') { const b = $('#toggleZoom'); if (b) b.click(); }
    }
    if (e.key === '/') { const s = $('#search'); if (s) { s.focus(); e.preventDefault(); } }
  });
  render();
}
boot();
