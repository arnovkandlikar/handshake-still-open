const { freshness, REPORTS_TO_FLAG } = window.Freshness;
const $ = (id) => document.getElementById(id);
const KEY = 'still-open-v2';
const FAIL_ONCE = new URLSearchParams(location.search).has('fail'); // ?fail shows the error state

/* ---------- state ---------- */
const blank = () => ({ saved: [], hidden: [], answers: {}, checks: {} }); // answers: { jobId: 'applied' | 'closed' }, checks: { jobId: 'open' | 'closed' | 'unclear' }
let store = blank();
try { store = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* private mode: keep it in memory */ }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* same */ } };

const ui = { query: '', filters: new Set(), tab: 'Search', selected: null, asking: null, sending: null, error: false, order: [] };
let failed = false;

/* ---------- pretend server ---------- */
function sendAnswer(jobId, answer) {
  return new Promise((resolve, reject) => setTimeout(() => {
    if (FAIL_ONCE && !failed) { failed = true; return reject(new Error('offline')); }
    store.answers[jobId] = answer; // one answer per student, so nobody can report twice
    delete store.checks[jobId];
    if (answer === 'closed') store.checks[jobId] = job(jobId).page; // a real version would read the employer's page here
    persist();
    resolve();
  }, answer === 'closed' ? 1300 : 500));
}

/* ---------- helpers ---------- */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const poss = (j) => esc(j.company) + (j.company.endsWith('s') ? '’' : '’s');
const job = (id) => JOBS.find((j) => j.id === id);
const mine = (id) => store.answers[id];
function signal(j) {
  const a = mine(j.id);
  const extra = a === 'applied' ? [{ type: 'applied', daysAgo: 0 }]
    : a === 'closed' ? [{ type: 'report', daysAgo: 0 }, { type: 'check', result: store.checks[j.id], daysAgo: 0 }] : [];
  return freshness([...j.events, ...extra]);
}
const ago = (d) => (d === 0 ? 'today' : d === 1 ? 'yesterday' : d < 14 ? `${d} days ago` : d < 60 ? `${Math.round(d / 7)} weeks ago` : `${Math.round(d / 30)} months ago`);
const agoShort = (d) => (d <= 2 ? '<span class="new">New</span>' : d < 14 ? `${d}d ago` : d < 60 ? `${Math.round(d / 7)}wk ago` : `${Math.round(d / 30)}mo ago`);
const dateIn = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
const PATHS = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', jobs: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16', career: 'M3 9l9-5 9 5-9 5zM7 11.500V17c3 2 7 2 10 0v-5.500', events: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', people: 'M9 11a3.500 3.500 0 100-7 3.500 3.500 0 000 7zM3 20c0-4 2.500-6 6-6s6 2 6 6M16 4.500a3.500 3.500 0 010 6M18 14.500c2 .8 3 2.700 3 5.500', inbox: 'M4 5h16v14H4zM4 7l8 6 8-6',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l5 5', save: 'M7 4h10v16l-5-4-5 4z', check: 'M12 21a9 9 0 100-18 9 9 0 000 18zM8 12l3 3 5-6', warn: 'M12 4l9 16H3zM12 10v4M12 17v.5', pay: 'M3 6h18v12H3zM12 15a3 3 0 100-6 3 3 0 000 6', pin: 'M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11zM12 12a2 2 0 100-4 2 2 0 000 4', out: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', back: 'M15 5l-7 7 7 7', x: 'M6 6l12 12M18 6L6 18', down: 'M6 9l6 6 6-6', bell: 'M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4', doc: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3', dots: 'M5 12h.01M12 12h.01M19 12h.01', tune: 'M4 8h9M17 8h3M4 16h3M11 16h9M15 6v4M9 14v4', spark: 'M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z', building: 'M4 21V8l8-4v17M12 9h8v12M3 21h18M8 10v.01M8 14v.01M16 13v.01M16 17v.01', feed: 'M5 6h14v12H5zM7 3h10M7 21h10', tools: 'M6 21L10 3M14 21l4-18M8 9h9M7 15h9', rocket: 'M12 3c4 2 5 6 4 11H8C7 9 8 5 12 3zM8 14l-3 4h4M16 14l3 4h-4M12 8v2',
};
const icon = (n, s = 20, fill = 'none') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATHS[n]}"/></svg>`;
const mark = (j) => `<span class="mark" style="background:${j.color}" aria-hidden="true">${j.company[0]}</span>`;
const co = (j) => `<div class="co">${mark(j)}<span><b>${esc(j.company)}</b><small>${esc(j.industry)}</small></span></div>`;
function toast(text) { $('toast').textContent = text; $('toast').classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => $('toast').classList.remove('show'), 3000); }

/* ---------- list ---------- */
const FILTERS = {
  few: ['🤫 Under 10 applicants', (j) => j.applicants < 10], open: ['🚪 Hide closed', (j) => signal(j).status !== 'closed'],
  remote: ['🏠 Remote', (j) => j.mode === 'Remote'], software: ['💻 Software', (j) => j.field === 'software'], data: ['📊 Data', (j) => j.field === 'data'],
};
// Flagged jobs sink, but only when the list is rebuilt, so a card never jumps away as you answer.
function rebuild() {
  const words = ui.query.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = JOBS.filter((j) => (ui.tab === 'Saved' ? store.saved.includes(j.id) : !store.hidden.includes(j.id)) && words.every((w) => `${j.title} ${j.company} ${j.place} ${j.mode}`.toLowerCase().includes(w)) && [...ui.filters].every((f) => FILTERS[f][1](j)));
  ui.order = [...hit.filter((j) => signal(j).status !== 'closed'), ...hit.filter((j) => signal(j).status === 'closed')].map((j) => j.id);
}
function tags(j) {
  const s = signal(j); const t = [];
  if (s.status === 'closed') t.push(`<span class="tag warn">${icon('warn', 14)}${s.by === 'check' ? 'Closed' : 'Reported closed'}</span>`);
  if (s.status === 'open') t.push(`<span class="tag ok">${icon('check', 14)}Confirmed open</span>`);
  if (mine(j.id) === 'applied') t.push('<span class="tag plain">Applied</span>');
  if (j.applicants < 10) t.push('<span class="tag plain">Under 10 applicants</span>');
  return t.length ? `<div class="tags">${t.join('')}</div>` : '';
}
const saveLabel = (j) => `${store.saved.includes(j.id) ? 'Unsave' : 'Save'} ${esc(j.title)}`;
function drawList() {
  $('tabs').innerHTML = ['Search', 'Saved'].map((t) => `<button type="button" data-tab="${t}" ${t === ui.tab ? 'aria-current="page"' : ''}>${t}</button>`).join('');
  $('filters').innerHTML = '<span class="lead">Shortcuts</span>' + Object.entries(FILTERS).map(([k, [l]]) => `<button class="chip" type="button" data-filter="${k}" aria-pressed="${ui.filters.has(k)}"><span aria-hidden="true">${l.split(' ')[0]}</span>${l.slice(l.indexOf(' ') + 1)}</button>`).join('');
  const none = ui.tab === 'Saved' && !store.saved.length
    ? '<h2>No saved jobs yet</h2><p>Save a job and it will show up here.</p><button class="btn" type="button" data-tab="Search">Search jobs</button>'
    : '<h2>No jobs match</h2><p>Try a different search or fewer shortcuts.</p><button class="btn" type="button" data-clear>Clear all</button>';
  $('list').innerHTML = ui.order.length
    ? `<div class="count"><span role="status">${ui.order.length} ${ui.order.length === 1 ? 'job' : 'jobs'} found</span><span class="sort">Sort by <button type="button" data-nav="Sorting">Most relevant ${icon('down', 14)}</button></span></div>` + ui.order.map(job).map((j) => {
      const saved = store.saved.includes(j.id);
      return `
      <article class="card${j.id === ui.selected ? ' on' : ''}${signal(j).status === 'closed' ? ' dim' : ''}">
        ${mark(j)}<div class="info"><b>${esc(j.company)}</b>
        <button class="open" type="button" data-job="${j.id}" ${j.id === ui.selected ? 'aria-current="true"' : ''}><h3>${esc(j.title)}</h3></button>
        <p class="meta">${j.pay} · Internship</p><p class="place">${esc(j.place)} ∙ ${agoShort(j.posted)}</p>${tags(j)}</div>
        <div class="tools"><button class="bm" type="button" data-save="${j.id}" aria-label="${saveLabel(j)}">${icon('save', 18, saved ? 'currentColor' : 'none')}</button>${ui.tab === 'Search' ? `<button class="bm" type="button" data-hide="${j.id}" aria-label="Hide ${esc(j.title)}">${icon('x', 16)}</button>` : ''}</div>
      </article>`; }).join('')
    : `<div class="empty">${none}</div>`;
}

/* ---------- detail ---------- */
function signalLine(j, s) {
  if (s.status !== 'open') return '';
  const who = {
    employer: `${esc(j.company)} confirmed they’re still hiring.`,
    check: `We checked ${poss(j)} site and it’s taking applications.`,
    applied: 'A student got through to the application.',
  }[s.proof.type];
  return `<div class="signal ok">${icon('check')}<div><b>Confirmed open ${ago(s.proof.daysAgo)}</b><p>${who}</p></div></div>`;
}
function similar(j) {
  const rank = { open: 0, unknown: 1 };
  return JOBS.filter((o) => o.id !== j.id && !mine(o.id) && !store.hidden.includes(o.id) && signal(o).status !== 'closed')
    .sort((a, b) => (b.field === j.field) - (a.field === j.field) || rank[signal(a).status] - rank[signal(b).status]).slice(0, 3);
}
function similarBlock(j) {
  const rows = similar(j).map((o) => { const s = signal(o); return `<div class="sim">${mark(o)}<span><b>${esc(o.title)}</b><small>${esc(o.company)} ∙ ${s.status === 'open' ? `Confirmed open ${ago(s.proof.daysAgo)}` : esc(o.place)}</small></span><button class="btn" type="button" data-job="${o.id}" aria-label="View ${esc(o.title)} at ${esc(o.company)}">View job</button></div>`; }).join('');
  return rows ? `<div class="sec"><h2>Similar jobs to try instead</h2>${rows}</div>` : '';
}
function actionArea(j, s) {
  if (ui.asking === j.id) {
    const busy = ui.sending ? 'disabled' : '';
    const b = (a, l, c = '') => `<button class="btn ${c}" type="button" data-answer="${a}" ${busy}>${ui.sending === a ? (a === 'closed' ? 'Checking…' : 'Sending…') : l}</button>`;
    return `<div class="box" id="ask" tabindex="-1"><h2>Did you apply to this job?</h2><p role="status">${ui.sending === 'closed' ? `Checking ${poss(j)} site…` : 'If it was closed, we’ll check the employer’s site right away.'}</p>
      ${ui.error ? '<p class="err" role="alert">That didn’t send. Check your connection and try again.</p>' : ''}
      <div class="actions answers">${b('applied', 'Yes, I applied')}${b('no', 'No, not yet')}${b('closed', 'It was closed')}</div></div>`;
  }
  const a = mine(j.id); const save = `<button class="btn" type="button" data-save="${j.id}">${icon('save', 16, store.saved.includes(j.id) ? 'currentColor' : 'none')}${store.saved.includes(j.id) ? 'Saved' : 'Save'}</button>`;
  const apply = (l, c) => `<button class="btn ${c}" type="button" data-apply="${j.id}">${icon('out', 16)}${l}</button>`;
  const undo = `<button class="textbtn" type="button" data-undo="${j.id}">Undo my answer</button>`;
  const box = (title, text, rest = '', c = '') => `<div class="box ${c}" id="ask" tabindex="-1"><h2>${title}</h2><p>${text}</p>${rest}</div>`;
  const name = esc(j.company);
  if (s.status === 'closed') {
    const look = a === 'closed' ? '' : `<div class="actions">${apply('Check employer site', '')}${save}</div>`;
    if (s.by === 'check') {
      return box('This job is closed', a === 'closed'
        ? `Thanks for telling us. We checked ${poss(j)} site and it’s no longer taking applications, so we’re warning other students now.`
        : `A student told us, so we checked ${poss(j)} site ${ago(s.when)}. It’s no longer taking applications.`, look, 'warn');
    }
    return box(`${s.reports} students say this job is closed`, `We can’t check ${poss(j)} site because it needs a sign-in, so this is based on student reports. We’ve asked them to confirm.`, look + (a ? undo : ''), 'warn');
  }
  if (a === 'closed' && store.checks[j.id] === 'open') {
    return box('This job still looks open', `We checked ${poss(j)} site and it’s taking applications, so we haven’t added a warning.`, `<div class="actions">${save}${apply('Apply externally', 'dark')}</div>`);
  }
  if (a === 'closed') {
    const left = REPORTS_TO_FLAG - s.reports;
    return box('Thanks for telling us', `We can’t check ${poss(j)} site because it needs a sign-in. We’ve asked them to confirm, and we’ll warn other students if ${left} more ${left === 1 ? 'person says' : 'people say'} the same.`, undo);
  }
  if (a === 'applied') return `<div class="box" id="ask" tabindex="-1"><h2>You applied</h2><p>Your answer also shows other students this job is still open.</p>${undo}</div>`;
  return `<div class="actions">${save}<button class="btn extra" type="button" data-nav="Share">Share ${icon('down', 14)}</button>${apply('Apply externally', 'dark')}<button class="btn extra" type="button" data-nav="Tailor resume">${icon('doc', 16)}Tailor resume</button><button class="btn extra ghost" type="button" data-nav="More actions" aria-label="More actions for this job">${icon('dots', 18)}</button></div>`;
}
function drawDetail() {
  const j = job(ui.selected);
  $('split').classList.toggle('viewing', !!ui.viewing);
  document.querySelector('.page').classList.toggle('viewing-page', !!ui.viewing);
  if (!j) { $('detail').innerHTML = '<div class="empty"><h2>Pick a job to see the details</h2></div>'; return; }
  const s = signal(j); const reported = s.status === 'closed' || (mine(j.id) === 'closed' && store.checks[j.id] !== 'open');
  $('detail').innerHTML = `<button class="back" type="button" data-back>${icon('back')}All jobs</button>
    ${co(j)}<h1>${esc(j.title)}</h1><p class="sub">Posted ${ago(j.posted)} ∙ Apply by ${dateIn(j.closes)}</p>
    ${mine(j.id) === 'closed' ? '' : signalLine(j, s)}${actionArea(j, s)}${reported && ui.asking !== j.id ? similarBlock(j) : ''}
    <div class="sec"><h2>At a glance</h2><div class="glance"><div>${icon('pay', 24)}<span>${j.pay}</span></div><div>${icon('pin', 24)}<span>${j.mode} ∙ ${esc(j.place)}</span></div><div>${icon('building', 24)}<span>Internship<small>Full-time ∙ ${j.dates}</small></span></div><div>${icon('doc', 24)}<span>US work authorization required</span></div></div></div>
    <div class="sec"><h2>Job description</h2>${j.body.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
    <div class="sec"><h2>About the employer</h2><p>${esc(j.about)}</p></div>`;
}
const draw = () => { drawList(); drawDetail(); };
function select(id) { ui.selected = id; ui.viewing = true; if (ui.asking !== id) { ui.asking = null; ui.error = false; } draw(); $('detail').scrollTop = 0; $('detail').focus({ preventScroll: true }); }

/* ---------- the employer's own site ---------- */
function openSite(j) {
  const host = `careers.${j.company.toLowerCase().replace(/[^a-z]+/g, '')}.example`;
  $('site').innerHTML = `<div class="bar"><span>${host}</span><button class="btn" type="button" data-close>Back to Handshake</button></div>
    <div class="site"><div class="brand" style="color:${j.color}">${esc(j.company)}</div>${{
      closed: '<h2 id="siteTitle">This position is no longer accepting applications</h2><p>Thank you for your interest. Please check back for future openings.</p>',
      unclear: '<p>Signed in to your candidate account</p><h2 id="siteTitle">This position has been filled</h2><p>Thank you for your interest. Please check back for future openings.</p>',
      open: `<h2 id="siteTitle">${esc(j.title)}</h2><p>We’re accepting applications until ${dateIn(j.closes)}.</p><button type="button" style="background:${j.color}" data-close>Submit application</button>`,
    }[j.page]}</div>`;
  $('site').showModal();
}
$('site').addEventListener('close', () => { ui.asking = ui.selected; ui.error = false; drawDetail(); $('ask')?.focus(); });

async function answer(a) {
  const id = ui.asking;
  if (!id || ui.sending) return;
  if (a === 'no') { ui.asking = null; drawDetail(); $('detail').focus({ preventScroll: true }); return; }
  ui.sending = a; ui.error = false; drawDetail();
  try { await sendAnswer(id, a); if (ui.asking === id) ui.asking = null; } catch { ui.error = true; }
  ui.sending = null; draw();
  if (ui.selected === id) $('ask')?.focus();
}

/* ---------- events ---------- */
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.job) select(d.job);
  else if (d.save) { const i = store.saved.indexOf(d.save); if (i < 0) store.saved.push(d.save); else store.saved.splice(i, 1); persist(); draw(); document.querySelector(`${b.className === 'bm' ? '.bm' : '.btn'}[data-save="${d.save}"]`)?.focus({ preventScroll: true }); }
  else if (d.hide) { const i = ui.order.indexOf(d.hide); store.hidden.push(d.hide); persist(); rebuild(); drawList(); toast('Job hidden. Reset demo brings it back.'); (document.querySelectorAll('.open')[Math.min(i, ui.order.length - 1)] || $('q')).focus(); }
  else if (d.tab) { ui.tab = d.tab; ui.viewing = false; rebuild(); draw(); document.querySelector(`#tabs [data-tab="${d.tab}"]`).focus(); }
  else if (d.filter) { ui.filters.has(d.filter) ? ui.filters.delete(d.filter) : ui.filters.add(d.filter); rebuild(); drawList(); document.querySelector(`[data-filter="${d.filter}"]`).focus(); }
  else if ('clear' in d) { ui.filters.clear(); ui.query = $('q').value = ''; rebuild(); drawList(); $('q').focus(); }
  else if (d.apply) openSite(job(d.apply));
  else if ('close' in d) $('site').close();
  else if (d.answer) answer(d.answer);
  else if (d.undo) { delete store.answers[d.undo]; delete store.checks[d.undo]; persist(); draw(); toast('Your answer was removed'); $('detail').focus({ preventScroll: true }); }
  else if ('back' in d) { const id = ui.selected; ui.viewing = false; draw(); document.querySelector(`.open[data-job="${id}"]`)?.focus(); }
  else if ('nav' in d) { if (d.nav === 'Jobs') { ui.viewing = false; ui.tab = 'Search'; rebuild(); draw(); } else toast(`${d.nav} isn’t part of this prototype`); }
  else if (b.id === 'reset') { store = blank(); persist(); location.reload(); }
});
$('q').addEventListener('input', (e) => { ui.query = e.target.value; rebuild(); drawList(); });

/* ---------- start ---------- */
$('searchIcon').innerHTML = icon('search');
$('side').innerHTML = `<svg class="logo" viewBox="0 0 32 32" role="img" aria-label="Handshake"><rect width="32" height="32" rx="8" fill="#D3FB52"/><path d="M12 7h4l-1.500 8h3L19 7h4l-4 18h-4l1.600-8h-3L12 25H8z" fill="#04191B"/></svg>` +
  [['Home', 'home', 1], ['Jobs', 'jobs', 1], ['Career center', 'career'], ['Jobs toolkit', 'spark'], 0, ['Inbox', 'inbox', 1], ['Events', 'events', 1], ['People', 'people'], ['Employers', 'building'], ['Feed', 'feed'], 0, ['AI Skills Studio', 'tools'], ['Showcase', 'rocket']]
    .map((n) => (n ? `<button type="button" class="${n[2] ? '' : 'wide'}" data-nav="${n[0]}" title="${n[0]}" ${n[0] === 'Jobs' ? 'aria-current="page"' : ''}>${icon(n[1], 18)}<span>${n[0]}</span>${n[0] === 'Jobs toolkit' ? '<em>Beta</em>' : ''}</button>` : '<hr>')).join('');
$('bell').innerHTML = icon('bell');
$('drops').innerHTML = ['School collections', 'Location', 'Job type'].map((l) => `<button class="btn" type="button" data-nav="${l}">${l} ${icon('down', 14)}</button>`).join('') + `<button class="btn" type="button" data-nav="Filters">${icon('tune', 16)}Filters</button>`;
$('list').innerHTML = '<div class="sk"><i style="width:60%"></i><i></i><i style="width:40%"></i></div>'.repeat(5);
setTimeout(() => { rebuild(); ui.selected = 'northpeak'; draw(); }, 350);
