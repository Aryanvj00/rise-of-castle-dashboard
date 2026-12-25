import { restoreResearch, mountResearch } from './research.js';
import { atlas, dependencies, restoreAtlas, startLevel, journey, journeySummary } from './atlas.js';
import {
  XP,
  xpCost,
  sum,
  xpChart,
  reach,
  tally,
  speedTypes,
  duration,
  suggested,
  troops,
  positions,
  rowFit,
  fieldGuide,
  legionOptions,
  rosterOrder,
  calculatorOrder,
  activeExp,
  expSizes,
  readiness,
  maxed,
  advice,
  allocate,
  gates,
  skillBudget,
  heroRequirements,
  medalNames,
  skillCost,
  buildingPlan,
} from './math.js';
import { support } from './support.js';
import { mountRewards } from './rewards.js';

const $ = (s, root = document) => root.querySelector(s);
const fmt = (n) => n.toLocaleString('en-US');
const esc = (x) =>
  String(x ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const clean = (n, min, max, def = min) => (Number.isSafeInteger(n) && n >= min && n <= max ? n : def);
const paths = {
  adjust: 'M3 7h5m4 0h9M3 17h9m4 0h5M12 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0m4 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  book: 'M12 6Q8 2 2 5v14q6-3 10 1 4-4 10-1V5q-6-3-10 1V20',
  castle: 'M3 21V5h3v3h3V3h2v2h2V3h2v5h3V5h3v16h-6v-5a3 3 0 0 0-6 0v5zM6 12h.1M18 12h.1',
  food: 'M3 20V9l9-6 9 6v11zM7 20V10h10v10M7 10l10 10M17 10 7 20',
  tent: 'M3 20 14 3m-4 0 11 17H3m5 0 4-7 4 7',
  hammer: 'm4 18 10-10 3 3L7 21zM10 6l3-3 6 3 3 5-3 2-5-6Z',
  gold: 'M20 7c0 5-16 5-16 0s16-5 16 0v10c0 5-16 5-16 0V7m0 5c0 5 16 5 16 0',
  grain:
    'M12 22V9M12 10Q6 5 12 2q6 4 0 8ZM12 14Q5 14 5 7q7 1 7 7ZM12 14q7 0 7-7-7 1-7 7ZM12 20q-7 0-7-6 7 1 7 6ZM12 20q7 0 7-6-7 1-7 6Z',
  lumber: 'M2 16a5 5 0 1 0 10 0 5 5 0 1 0-10 0Zm3-4 10-8a5 5 0 0 1 6 8L10 20m-3-5v2m4-5 8-6',
  coal: 'm3 15 4-10 8-2 6 9-2 7-10 2zM3 15l9-3 3-9m-3 9 7 7',
  brick: 'm3 7 12-4 6 4v10L9 21l-6-4zm0 0 6 4 12-4M9 11v10m-6-9 6 4 12-4',
  iron: 'M3 16 7 8l11-3 3 9-12 4zM7 8l5 2 6-5m-6 5-3 8',
  ore: 'm3 9 5-5h8l5 5-9 12zM3 9h18M8 4l4 17 4-17',
  star: 'm12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  shield: 'M12 2 3 5v6q0 7 9 11 9-4 9-11V5Z M8 11l3 3 5-6',
  gift: 'M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C2 9 4 0 9 4l3 4 3-4c5-4 7 5-3 4',
  people:
    'M16 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 4a4 4 0 0 1 0 7m1 4q4 1 4 6',
  chart: 'M3 3v18h18M7 16v-4m5 4V7m5 9V3',
  medal: 'm7 13-3 9 5-2 3 2 1-7m4-2 3 9-5-2-2 2M19 9A7 7 0 1 1 5 9a7 7 0 1 1 14 0M12 6v6M9 9h6',
  calc: 'M5 2h14v20H5zM8 6h8M9 11h.1m3 0h.1m3 0h.1M9 15h.1m3 0h.1m3 0v3M9 18h.1m3 0h.1',
  logout: 'M10 4H4v16h6m5-13 5 5-5 5m5-5H9',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 16v-5m0-4v.5',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  plus: 'M5 12h14M12 5v14',
  check: 'M4 12l5 5L20 6',
  close: 'M6 6l12 12M6 18 18 6',
  cavalry: 'M6 21h14M7 18c1-5 6-5 5-10l-5 5-4-2 4-6 6-1 2-2 1 4c4 3 4 8 3 12zM10 7h.1',
  archer: 'M3 3q18 0 18 18L3 3Zm-1 19L21 3M15 3h6v6M3 16v5h5',
  footmen: 'M5 3h14l2 8q-2 7-9 11-7-4-9-11zM12 3v18M4 10h16',
  swords: 'M3 3l5 1 12 14-2 2L4 8 3 3Zm11 16 5-5M5 20l5-6M4 14l6 6M14 9l3-5 4-1-1 5-4 3',
  left: 'm15 5-7 7 7 7',
  right: 'm9 5 7 7-7 7',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  key: 'M12 8a5 5 0 1 1 4 5l-8 8H3v-5l9-8Zm5-1h.1M6 14l3 3',
};
const icon = (k) => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`;
document.querySelectorAll('[data-icon]').forEach((x) => (x.outerHTML = icon(x.dataset.icon)));
const tabs = {
  roster: ['people', 'Heroes'],
  exp: ['medal', 'EXP & medals'],
  items: ['calc', 'Calculator'],
  buildings: ['castle', 'Buildings'],
  research: ['book', 'Research'],
};
const modal = $('#modal');
const work = $('#work');
let roster,
  heroes,
  list,
  tab = 'roster',
  main = 'planner',
  session = null,
  unmount = null;
let query = '',
  filter = ['S00'],
  troop = [],
  only = false,
  picks = {},
  itemTab = 'exp',
  focusHero = 'any';
const blank = () => ({
  owned: [],
  priority: null,
  stats: {},
  selected: ['any'],
  items: {},
  medals: {},
  copies: {},
  atlas: restoreAtlas(),
  research: restoreResearch(),
  construction: buildingPlan(),
});
let plan = blank(),
  dirtyGuest = false;
try {
  localStorage.removeItem('apiKey');
} catch {}
let expanded = false;
let speedView = matchMedia('(max-width:790px)').matches ? 'universal' : 'all';
const units = expSizes;
const durations = [1, 5, 10, 15, 30, 60, 180, 480, 720, 1440, 4320];
const heroLabel = (h) => h.kind || seasonName(h.season);
const seasonName = (s) => (s === 'S00' ? 'Normal' : s === 'SP' ? 'Special' : s.replace(/^([SX])0/, '$1'));
const unitName = (h) =>
  h.role || (h.troops.length === 3 ? 'General' : h.troops.map((x) => troops[x]).join(' / '));
const portrait = (h, size = '') =>
  h.id === 'any'
    ? `<span class="portrait support ${size} generic">${icon('shield')}</span>`
    : h.kind
      ? `<span class="portrait support ${size}">${icon(h.kind === 'Development' ? 'shield' : 'swords')}<b>${esc(
          h.name
            .split(' ')
            .map((x) => x[0])
            .slice(0, 2)
            .join(''),
        )}</b></span>`
      : `<span class="portrait ${size}"><span>${esc(
          h.name
            .split(' ')
            .map((x) => x[0])
            .slice(0, 2)
            .join(''),
        )}</span>${h.id === 'any' ? '' : `<img loading="lazy" referrerpolicy="no-referrer" alt="" src="https://rocmeta.com/assets/heroes/${size === 'tiny' ? 'thumb' : 'w256'}/${h.id}.webp">`}</span>`;
document.addEventListener(
  'error',
  (e) => {
    if (e.target instanceof HTMLImageElement) e.target.remove();
  },
  true,
);
let idealTeams = false,
  kinds = ['legend'],
  wholeRoster = false,
  trial = null,
  filtersOpen = false;
function preferences() {
  return { filter, kinds, troop, only, picks, wholeRoster, focusHero, itemTab, speedView, expanded };
}
function restorePreferences(v = {}) {
  const valid = (values, keys, fallback = []) =>
    Array.isArray(values) ? [...new Set(values.filter((k) => keys.includes(k)))] : fallback;
  filter = valid(v?.filter, seasons(), ['S00']);
  kinds = valid(v?.kinds, Object.keys(classes), ['legend']);
  troop = valid(v?.troop, Object.keys(troops));
  only = v?.only === true;
  wholeRoster = v?.wholeRoster === true;
  expanded = v?.expanded === true;
  picks = Object.fromEntries(Object.keys(troops).map((key) => [key, clean(v?.picks?.[key], 0, 7)]));
  focusHero = heroes.has(v?.focusHero) ? v.focusHero : plan.selected[0];
  itemTab = v?.itemTab === 'speed' ? 'speed' : 'exp';
  if (v?.speedView === 'all' || Object.hasOwn(speedTypes, v?.speedView)) speedView = v.speedView;
}

function toast(msg) {
  const box = $('#toast');
  box.textContent = msg;
  box.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => box.classList.remove('show'), 4200);
}
function openDialog(title, html) {
  modal.innerHTML = `<div class="modal-head"><h2 id="dialog-title">${esc(title)}</h2><button class="icon-btn" data-action="close" aria-label="Close">${icon('close')}</button></div>${html}`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  $('input[autofocus]', modal)?.focus();
}
modal.addEventListener('close', () => {
  if (!modal.open) modal.replaceChildren();
});
const stats = (id) =>
  (plan.stats[id] ??= {
    level: 1,
    progress: 0,
    target: 50,
    skills: [1, 0, 0, 0, 0, 0, 0, 0],
    count: 8,
    system: 'auto',
    early: {},
  });
function unpack(raw) {
  const p = blank(),
    ids = (a) =>
      Array.isArray(a) ? [...new Set(a.filter((id) => typeof id === 'string' && heroes.has(id)))] : [];
  for (const key of Object.keys(medalNames)) p.medals[key] = clean(raw?.medals?.[key], 0, 999999999);
  for (const id of heroes.keys()) if (raw?.copies?.[id]) p.copies[id] = clean(raw.copies[id], 0, 99999);
  p.construction = buildingPlan(raw?.construction);
  p.atlas = restoreAtlas(raw?.atlas, raw?.construction);
  p.research = restoreResearch(raw?.research);
  p.owned = ids(raw?.owned).filter((id) => id !== 'any');
  p.selected = ids(raw?.selected);
  if (!p.selected.length) p.selected = ['any'];
  const star = raw?.priority === undefined ? p.selected[0] : raw.priority;
  p.priority = star !== 'any' && heroes.has(star) ? star : null;

  for (const id of heroes.keys()) {
    const a = raw?.stats?.[id];
    if (!a) continue;
    const level = clean(a.level, 1, 50);
    p.stats[id] = {
      level,
      target: clean(a.target, level, 50, 50),
      progress: clean(a.progress, 0, Math.max(0, (XP[level + 1] || 1) - 1)),
      count: heroes.get(id).kind ? clean(a.count, 1, 8, 8) : 8,
      system: ['gold', 'four', 'season'].includes(a.system) ? a.system : 'auto',
      skills: gates.map((_, i) => clean(a.skills?.[i], i ? 0 : 1, 10)),
      early: {
        wisdom: clean(a.early?.wisdom, 0, 300),
        purple: clean(a.early?.purple, 0, 21),
        blue: clean(a.early?.blue, 0, 54),
      },
    };
  }
  for (const key of ['exp', ...Object.keys(speedTypes)]) {
    p.items[key] = {};
    for (const [u, n] of Object.entries(raw?.items?.[key] || {}).slice(0, 50)) {
      if (clean(+u, 1, 10000000, 0) && String(+u) === u) p.items[key][u] = clean(n, 0, 1000000);
    }
  }
  return p;
}
// A per-tab selector is useless without its HttpOnly session cookie.
const viewKey = 'ledger.view.v1';
function rememberView() {
  try {
    if (session) sessionStorage.setItem(viewKey, JSON.stringify({ selector: session.selector, main, tab }));
    else sessionStorage.removeItem(viewKey);
  } catch {}
}
async function request(selector, method, path, payload, headers = {}) {
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    ...(method === 'DELETE' && path === '/api/session'
      ? { keepalive: true, signal: AbortSignal.timeout(5000) }
      : {}),
    cache: 'no-store',
    redirect: 'error',
    headers: {
      'content-type': 'application/json',
      ...(selector ? { 'x-ledger-session': selector } : {}),
      ...(method === 'GET' && ['/api/status', '/api/history', '/api/accounts'].includes(path)
        ? { 'x-ledger-poll': '1' }
        : {}),
      ...headers,
    },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });
  const result =
    response.ok && response.headers.get('content-type')?.startsWith('text/html')
      ? await response.text()
      : await response.json();
  if (!response.ok)
    throw Object.assign(new Error(result.error || 'Request failed.'), { status: response.status });
  return result;
}
async function api(owner, ...args) {
  if (!owner || owner !== session) throw new Error('Session ended.');
  try {
    const out = await request(owner.selector, ...args);
    if (owner !== session) throw new Error('Session ended.');
    return out;
  } catch (e) {
    if (e.status === 401 && session === owner) endSession('Session expired. Sign in again.');
    throw e;
  }
}
function saveStatus(text) {
  $('#save-status').textContent = text;
}
function changed() {
  plan.view = preferences();
  if (!session) {
    dirtyGuest = true;
    saveStatus('Guest · temporary');
    return;
  }
  const s = session;
  s.pending = true;
  saveStatus('Saving…');
  clearTimeout(s.timer);
  s.timer = setTimeout(() => flush(s), 250);
}
async function flush(s) {
  if (s !== session || !s) return;
  if (s.saving) return s.saving;
  clearTimeout(s.timer);
  s.saving = (async () => {
    while (s.pending && session === s) {
      s.pending = false;
      try {
        const out = await api(s, 'PUT', '/api/plan', { revision: s.revision, data: plan });
        s.revision = out.revision;
        if (session === s) saveStatus('Saved');
      } catch (e) {
        if (session === s) {
          s.pending = true;
          saveStatus('Unsaved');
          toast(e.message);
        }
        break;
      }
    }
  })();
  try {
    await s.saving;
  } finally {
    s.saving = null;
  }
}
window.addEventListener('beforeunload', (e) => {
  if (session?.pending || session?.saving) {
    e.preventDefault();
    e.returnValue = true;
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) flush(session);
});
window.addEventListener('pagehide', (e) => {
  if (session && e.persisted) document.body.hidden = true;
});
window.addEventListener('pageshow', (e) => {
  if (e.persisted && document.body.hidden) location.reload();
});
let idle;
function arm() {
  clearTimeout(idle);
  const s = session;
  if (!s) return;
  idle = setTimeout(() => logOut(s, 'Signed out after 15 minutes of inactivity.'), 15 * 60_000);
  // Only real activity keeps the session alive. Background rewards polling doesn't.
  if (Date.now() - s.checked > 4 * 60_000) {
    s.checked = Date.now();
    void api(s, 'GET', '/api/me').catch(() => {});
  }
}
for (const event of ['keydown', 'pointerdown', 'input'])
  document.addEventListener(event, arm, { passive: true });
function confirmLogout() {
  const owner = session;
  openDialog(
    'Log out?',
    `<div class="logout-body"><p>Signed in as <strong>${esc(owner.name)}</strong>. You’ll need your API key to sign in again.</p>
 <p id="logout-warning" class="form-error" role="alert" hidden></p>
 <div class="logout-actions"><button data-action="close" id="cancel-logout" autofocus>Cancel</button><button class="primary" id="confirm-logout">${icon('logout')} Log out</button></div></div>`,
  );
  const confirm = $('#confirm-logout');
  let discard = false;
  confirm.onclick = async () => {
    if (owner !== session) return;
    confirm.disabled = true;
    if (!discard) await flush(owner);
    if (owner !== session || !confirm.isConnected || !modal.open) return;
    if (owner.pending && !discard) {
      discard = true;
      const warning = $('#logout-warning');
      warning.hidden = false;
      warning.textContent = 'Your latest changes could not be saved. Logging out will discard them.';
      confirm.textContent = 'Discard and log out';
      confirm.disabled = false;
      return;
    }
    await logOut(owner, 'Logged out.');
  };
  $('#cancel-logout').focus();
}
async function logOut(owner, message) {
  if (!owner || session !== owner || owner.ending) return;
  owner.ending = true;
  try {
    sessionStorage.removeItem(viewKey);
  } catch {}
  try {
    await request(owner.selector, 'DELETE', '/api/session');
  } catch (e) {
    if (e.status !== 401) message = 'Signed out in this tab. Could not confirm server logout.';
  }
  if (session === owner) endSession(message);
}
function endSession(message) {
  clearTimeout(session?.timer);
  clearTimeout(idle);
  session = null;
  rememberView();
  modal.close();
  modal.replaceChildren();
  $('#toast').classList.remove('show');
  $('#toast').textContent = '';
  resetView();
  plan = blank();
  dirtyGuest = false;
  saveStatus('');
  switchMain('planner');
  if (message) toast(message);
}
function resetView() {
  idealTeams = false;
  unmount?.();
  unmount = null;
  tab = 'roster';
  focusHero = 'any';
  only = false;
  picks = {};
  query = '';
  filter = ['S00'];
  kinds = ['legend'];
  troop = [];
  wholeRoster = false;
  trial = null;
  filtersOpen = false;
  itemTab = 'exp';
  expanded = false;
  speedView = matchMedia('(max-width:790px)').matches ? 'universal' : 'all';
}
function signIn(dest) {
  openDialog(
    'Unlock your profile',
    `<form id="signin"><p>Use your API key to access your KOP accounts, saved heroes and inventory.</p>
  <label>API key<input type="password" name="key" required maxlength="256" autocomplete="off" autofocus placeholder="Enter your private key"></label>
  <div role="alert" class="form-error"></div><button class="primary">${icon('key')} Unlock profile</button></form>
`,
  );
  const form = $('#signin');
  form.onsubmit = async (e) => {
    e.preventDefault();
    const key = form.elements.key.value.trim();
    $('button', form).disabled = true;
    try {
      await unlock(key, dest, form);
    } catch (e) {
      $('.form-error', form).textContent = e.message;
      $('button', form).disabled = false;
    }
  };
}
async function unlock(key, dest, form) {
  const profile = await request('', 'POST', '/api/session', { key });
  form.elements.key.value = '';
  const dismiss = () => request(profile.selector, 'DELETE', '/api/session').catch(() => {});
  const saved = await request(profile.selector, 'GET', '/api/plan').catch((err) => {
    void dismiss();
    throw err;
  });
  if (!modal.open || !form.isConnected) return dismiss();
  const keep =
    dirtyGuest && saved.revision === 0 && confirm('Save this temporary planner to your new profile?');
  if (
    dirtyGuest &&
    saved.revision > 0 &&
    !confirm('Load your saved plan? Your temporary guest changes will be cleared.')
  ) {
    void dismiss();
    return signIn(dest);
  }
  startSession(profile, saved, dest, tab, keep);
}
function startSession(profile, saved, dest, destinationTab, keep = false) {
  resetView();
  if (!keep) plan = unpack(saved.data);
  restorePreferences(keep ? plan.view : saved.data?.view);
  tab = destinationTab;
  session = {
    name: profile.name,
    canAddUser: profile.canAddUser === true,
    selector: profile.selector,
    checked: Date.now(),
    revision: saved.revision,
  };
  dirtyGuest = false;
  saveStatus('');
  if (keep) changed();
  arm();
  modal.close();
  switchMain(dest);
}
async function loadAdmin(owner) {
  const panel = $('#admin');
  try {
    const html = await api(owner, 'POST', '/manage', {});
    if (main !== 'admin' || owner !== session) return;
    panel.innerHTML = html;
    $('#add-user').onclick = addUser;
  } catch (e) {
    if (main === 'admin' && owner === session) {
      panel.textContent = e.message + ' ';
      const retry = document.createElement('button');
      retry.textContent = 'Retry';
      retry.onclick = () => loadAdmin(owner);
      panel.append(retry);
    }
  }
}
function addUser() {
  const owner = session;
  if (!owner?.canAddUser) return;
  openDialog(
    'Add user',
    `<form id="new-user"><p>Create a private profile with its own roster, plans and KOP accounts.</p>
    <label>Display name<input name="entry" maxlength="40" required autofocus autocomplete="off"></label>
    <div role="alert" class="form-error"></div><button class="primary">Generate API key</button></form>`,
  );
  const form = $('#new-user');
  form.onsubmit = async (e) => {
    e.preventDefault();
    const submit = $('button', form);
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      if (!crypto.subtle) throw new Error('Open the site over HTTPS to generate a key.');
      const name = form.elements.entry.value.trim();
      const key = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
        .replaceAll('+', '-')
        .replaceAll('/', '_')
        .replaceAll('=', '');
      const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
      const digest = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
      if (!modal.open || !form.isConnected || session !== owner) return;
      const close = $('[data-action="close"]', modal);
      const block = (e) => e.preventDefault();
      close.disabled = true;
      modal.addEventListener('cancel', block);
      try {
        await api(owner, 'POST', '/manage/create', { name, digest });
      } finally {
        close.disabled = false;
        modal.removeEventListener('cancel', block);
      }
      void loadAdmin(owner);
      if (!modal.open || !form.isConnected || session !== owner) return;
      openDialog(
        'API key for ' + name,
        `<p>Copy this key now and send it privately. The user can paste it into Sign in immediately. Anyone with the key can open this profile.</p>
        <input readonly id="issued" autocomplete="off" aria-label="New API key"><div class="row"><button class="primary" id="copy">Copy key</button><button data-action="close">Done</button></div><small id="copy-state" role="status">This key is shown once.</small>`,
      );
      const issued = $('#issued'),
        hint = $('#copy-state');
      issued.value = key;
      $('#copy').onclick = async () => {
        try {
          await navigator.clipboard.writeText(issued.value);
          hint.textContent = 'Key copied.';
        } catch {
          issued.select();
          hint.textContent = 'Key selected. Copy it from the field.';
        }
      };
    } catch (err) {
      $('.form-error', form).textContent = err.message;
      submit.disabled = false;
    }
  };
}
function switchMain(dest) {
  if (dest === 'admin' && !session?.canAddUser) return;
  if (dest === 'rewards' && !session) return signIn(dest);
  main = dest;
  rememberView();
  unmount?.();
  unmount = null;
  $('#subnav').hidden = main !== 'planner';
  $('#planner').hidden = main !== 'planner';
  $('#rewards').hidden = main !== 'rewards';
  $('#admin-tab').hidden = !session?.canAddUser;
  $('#admin').hidden = main !== 'admin';
  $('#admin').replaceChildren();
  document.body.classList.toggle('in-admin', main === 'admin');
  $('#login').title = session ? 'Log out' : 'Sign in';
  $('#login').innerHTML = session ? icon('logout') + '<span>' + esc(session.name) + '</span>' : 'Sign in';
  $('#login').setAttribute('aria-label', session ? 'Log out of ' + session.name : 'Sign in');
  document
    .querySelectorAll('[data-go]')
    .forEach((btn) => btn.setAttribute('aria-pressed', btn.dataset.go === main));
  if (main === 'admin') {
    work.replaceChildren();
    $('#admin').textContent = 'Loading users…';
    void loadAdmin(session);
  } else if (main === 'rewards') {
    const owner = session;
    work.replaceChildren();
    unmount = mountRewards($('#rewards'), (...args) => api(owner, ...args), toast);
  } else render();
  window.scrollTo(0, 0);
}
function render() {
  rememberView();
  $('#subnav').innerHTML = Object.entries(tabs)
    .map(
      ([id, [symbol, label]]) =>
        `<button data-tab="${id}" aria-pressed="${tab === id}">${icon(symbol)}<span class="nav-full">${label}</span><span class="nav-short">${{ roster: 'Heroes', exp: 'EXP & medals', items: 'Items' }[id] || label}</span></button>`,
    )
    .join('');
  work.setAttribute('aria-busy', 'false');
  ({
    roster: showRoster,
    exp: showExp,
    items: showItems,
    buildings: showBuildings,
    research: () =>
      mountResearch(work, plan.research, { icon, esc, fmt, changed, openDialog, modal, materialList }),
  })[tab]();
}
const classes = { legend: 'Legendary combat', Development: 'Development', 'Early combat': 'Early combat' };
const seasons = () =>
  [...new Set(roster.heroes.map((h) => h.season))].sort((a, b) =>
    a === 'SP' ? 1 : b === 'SP' ? -1 : a.localeCompare(b),
  );
const toggled = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
const matchesSeason = (h) => !filter.length || filter.includes(h.season);
const inSeason = () => (wholeRoster ? [] : filter);
const assignment = (h) => {
  const weights = rowFit(roster, h);
  return Math.min(...weights) === Math.max(...weights)
    ? 'Flexible'
    : positions[weights.indexOf(Math.max(...weights))];
};
const isMatch = (h, q) =>
  (h.name + ' ' + heroLabel(h) + ' ' + (h.id === 'al-faith' ? 'al fatih' : ''))
    .toLowerCase()
    .includes(q.trim().toLowerCase());
const pill = (group, key, title, on) =>
  `<button data-filter="${group}" data-value="${key}" aria-pressed="${on}">${on && key ? icon('check') : ''}${title}</button>`;
function filterSet() {
  const first = ['S00', 'S01', 'S02', 'S03', 'S04'];
  const more = filter.filter((x) => !first.includes(x));
  return `<div class="pick-filters">
 <div class="pill-row"><span>Season</span><div>${pill('season', '', 'All', !filter.length)}${first.map((s) => pill('season', s, seasonName(s), filter.includes(s))).join('')}<button data-action="seasons" aria-label="More seasons" aria-pressed="${!!more.length}">${more.length ? more.slice(0, 2).map(seasonName).join(', ') + (more.length > 2 ? ' +' + (more.length - 2) : '') : 'More'} ${icon('plus')}</button></div></div>
 <div class="pill-row"><span>Class</span><div>${pill('class', '', 'All', !kinds.length)}${Object.entries(
   classes,
 )
   .map(([k, v]) => pill('class', k, v, kinds.includes(k)))
   .join('')}</div></div>
 <div class="pill-row"><span>Troops</span><div>${pill('troop', '', 'All', !troop.length)}${Object.entries(
   troops,
 )
   .map(([k, v]) => pill('troop', k, icon(k) + v, troop.includes(k)))
   .join('')}</div></div></div>`;
}
function seasonDialog() {
  let draft = [...filter];
  openDialog(
    'Choose seasons',
    `<div id="season-grid"></div><div class="between select-actions"><button id="every-season">All seasons</button><button class="primary" id="apply-season">Apply</button></div>`,
  );
  const grid = $('#season-grid');
  const update = () => {
    grid.innerHTML = [
      ['Base & special', (s) => s.startsWith('S')],
      ...Array.from({ length: 3 }, (_, i) => [
        'X' + (i * 10 + 1) + ' – X' + (i * 10 + 10),
        (s) => s.startsWith('X') && Math.ceil(+s.slice(1) / 10) === i + 1,
      ]),
    ]
      .map(
        ([title, test]) =>
          `<div class="grid-group"><small>${title}</small><div>${seasons()
            .filter(test)
            .map(
              (s) =>
                `<button aria-pressed="${draft.includes(s)}" data-season="${s}">${seasonName(s)}</button>`,
            )
            .join('')}</div></div>`,
      )
      .join('');
    $('#apply-season').textContent = draft.length ? 'Apply · ' + draft.length : 'Show all seasons';
  };
  grid.onclick = (e) => {
    const s = e.target.closest('button')?.dataset.season;
    if (s) {
      draft = toggled(draft, s);
      update();
    }
  };
  $('#every-season').onclick = () => {
    draft = [];
    update();
  };
  $('#apply-season').onclick = () => {
    filter = draft;
    wholeRoster = false;
    modal.close();
    refreshFilters();
  };
  update();
}
function refreshFilters() {
  picks = {};
  changed();
  showRoster();
}
function showRoster() {
  const filterLabel = [
    filter.length === 1 ? seasonName(filter[0]) : filter.length ? filter.length + ' seasons' : 'All seasons',
    kinds.length === 1 ? classes[kinds[0]] : kinds.length ? kinds.length + ' classes' : 'All classes',
    troop.map((t) => troops[t]).join(', '),
  ]
    .filter(Boolean)
    .join(' · ');
  work.innerHTML = `<header class="page-heading roster-heading">
   <h1>Heroes</h1>
   <button data-action="expand-picks" aria-controls="combos" aria-expanded="${expanded}">${icon('swords')} Legion picks ${icon(expanded ? 'close' : 'right')}</button>
  </header>
  <div class="roster-layout"><section class="collection">
   <section class="roster-tools">
    <div class="roster-bar">
     <div class="roster-tabs"><button data-scope="all" aria-pressed="${!only}">All heroes</button><button data-scope="owned" aria-pressed="${only}">My heroes <span id="owned-count"></span></button></div>
     <label class="search">${icon('search')}<input type="search" aria-label="Search heroes" id="search" value="${esc(query)}" placeholder="Find a hero"></label>
     <button class="roster-filter" data-action="toggle-filters" aria-controls="filter-box" aria-expanded="${filtersOpen}">${icon('adjust')} ${filtersOpen ? 'Done' : 'Filters'}</button>
    </div>
    <div id="filter-box" ${filtersOpen ? '' : 'hidden'}>${filterSet()}<button class="why" data-action="default-filter">Reset filters</button></div>
    <div class="roster-caption"><span>${esc(filterLabel)}</span><span id="results"></span></div>
   </section>
   <div id="cards"></div></section>
   <aside id="combos" class="panel" hidden></aside></div>`;
  $('#search').oninput = (e) => {
    query = e.target.value;
    drawCards();
  };
  drawCards();
  drawCombos();
}
function drawCards() {
  const shown = list.filter(
    (h) =>
      (!only || plan.owned.includes(h.id)) &&
      matchesSeason(h) &&
      (!kinds.length || kinds.includes(h.kind || 'legend')) &&
      (!troop.length || troop.some((t) => h.troops.includes(t))) &&
      isMatch(h, query),
  );
  shown.sort(rosterOrder(new Set(plan.owned), plan.stats));
  $('#owned-count').textContent = plan.owned.length;
  $('#results').textContent = shown.length === 1 ? '1 hero' : fmt(shown.length) + ' heroes';
  $('#cards').innerHTML =
    shown
      .map((h) => {
        const has = plan.owned.includes(h.id);
        return `<article class="hero ${has ? 'owned' : ''}"><button class="info-card" data-hero="${h.id}" aria-label="View ${esc(h.name)}">
 ${portrait(h)}${filter.length === 1 && kinds.length === 1 ? '' : `<span class="tag">${heroLabel(h)}</span>`}${has ? heroBadge(h.id) : ''}
 <span class="caption"><strong>${esc(h.name)}</strong><span class="unit" data-unit="${h.troops.length === 1 ? h.troops[0] : 'general'}">${h.troops.length === 1 ? icon(h.troops[0]) : icon('people')}${unitName(h)}${!h.kind ? ' · ' + assignment(h) : ''}</span></span></button>
 <button data-own="${h.id}" aria-label="${has ? 'Remove' : 'Add'} ${esc(h.name)} ${has ? 'from' : 'to'} my heroes" aria-pressed="${has}" class="mark">${icon(has ? 'check' : 'plus')}</button>${has && !maxed(stats(h.id)) ? priorityButton(h.id, true) : ''}</article>`;
      })
      .join('') ||
    `<div class="empty panel"><h3>${only && !plan.owned.length ? 'No heroes selected yet' : 'No matches in these filters'}</h3><p>${only && !plan.owned.length ? 'Tap + on a portrait to add a hero.' : 'Search across all seasons and classes.'}</p><button data-action="clear-filter">${query ? 'Search all heroes' : 'Show all heroes'}</button></div>`;
}
function toggleOwned(id) {
  plan.owned = toggled(plan.owned, id);
  idealTeams = false;
  if (!plan.owned.includes(id) && plan.priority === id) plan.priority = null;
  if (!plan.owned.includes(id) && plan.selected.includes(id)) {
    plan.selected = plan.selected.filter((x) => x !== id);
    if (!plan.selected.length) plan.selected = ['any'];
  }
  picks = {};
  changed();
  if (tab === 'roster') {
    drawCards();
    drawCombos();
    if (modal.open) heroDialog(id);
  }
}
const combatOwned = () => new Set(plan.owned.filter((id) => !heroes.get(id).kind));
const availableTeams = {};
const getTeam = (t) => availableTeams[t]?.[(picks[t] || 0) % availableTeams[t].length];
function trainingText(id, owned) {
  if (!owned.has(id)) return 'Missing';
  const p = plan.stats[id];
  return maxed(p) ? 'Maxed' : 'Lv. ' + (p?.level || 1);
}
function squad(row, owned) {
  return `<div class="squad">${row.ids.map((id, i) => `<button data-hero="${id}" class="member ${owned.size && !owned.has(id) ? 'absent' : ''}"><span class="sub">${positions[i]}</span>${portrait(heroes.get(id), 'tiny')}<b>${esc(heroes.get(id).name)}</b>${owned.size ? `<small class="training ${maxed(plan.stats[id]) && owned.has(id) ? 'complete' : ''}">${trainingText(id, owned)}</small>` : ''}</button>`).join('')}</div>`;
}
function drawCombos() {
  $('#combos').hidden = !expanded;
  const trigger = $('[data-action="expand-picks"]');
  trigger.setAttribute('aria-expanded', expanded);
  trigger.innerHTML = icon('swords') + ' Legion picks ' + icon(expanded ? 'close' : 'right');
  if (!expanded) {
    $('#combos').replaceChildren();
    return;
  }
  const owned = combatOwned();
  const scope = inSeason();
  $('#combos').classList.toggle('expanded', expanded);
  $('#combos').innerHTML =
    `<div class="aside-head"><h2>Legion picks</h2>
 <p>${!owned.size ? 'Add your heroes to get a personal lineup.' : idealTeams ? 'Best lineup assuming fully trained heroes.' : 'Based on your heroes, skills and row fit.'}</p>
 ${owned.size ? `<div class="segment scope"><button data-team-mode="mine" aria-pressed="${!idealTeams}">My team</button><button data-team-mode="ideal" aria-pressed="${idealTeams}">Ideal team</button></div>` : ''}
 ${filter.length ? `<button class="why scope pool-switch" data-pool="${wholeRoster ? 'shown' : 'owned'}">${wholeRoster ? 'All seasons · Use filters' : 'Selected seasons · Use all'} ${icon('right')}</button>` : ''}</div>` +
    Object.entries(troops)
      .map(([t, title]) => {
        const rows = (availableTeams[t] = legionOptions(
          roster,
          idealTeams ? new Set() : owned,
          t,
          scope,
          '',
          plan.stats,
        ));
        if (!rows.length)
          return `<section class="formation"><h3>${icon(t)} ${title}</h3><p class="sub">Fewer than three compatible heroes. Include more seasons.</p><button class="link" data-pool="owned">Use full roster</button></section>`;
        const idx = (picks[t] || 0) % rows.length,
          row = rows[idx];
        const have = row.ids.filter((id) => owned.has(id)).length;
        const full = row.ids.filter((id) => owned.has(id) && maxed(plan.stats[id])).length;
        const status = !owned.size
          ? 'Preview'
          : have < 3
            ? 3 - have + ' missing'
            : full === 3
              ? 'All maxed'
              : full + '/3 maxed';
        return `<section class="formation"><div class="between"><h3>${icon(t)} ${title}</h3><span class="flag ${have === 3 ? 'yes' : ''}">${status}</span></div>${squad(row, owned)}
 <div class="between"><button class="why" data-explain="${t}">Why this team? ${icon('right')}</button>
 <span class="arrows">${rows.length > 1 ? `<button class="icon-btn" data-pick="${t}" data-next="${(idx - 1 + rows.length) % rows.length}" aria-label="Previous ${title} lineup">${icon('left')}</button><small>${idx + 1} / ${rows.length}</small><button class="icon-btn" data-pick="${t}" data-next="${(idx + 1) % rows.length}" aria-label="Next ${title} lineup">${icon('right')}</button>` : ''}</span></div></section>`;
      })
      .join('');
}
const roleText = (h, i) =>
  fieldGuide[h.id]
    ? fieldGuide[h.id][0][i] < 4
      ? 'Covering an unusual row. Prefer the ' +
        assignment(h).toLowerCase() +
        ' when you have another option.'
      : fieldGuide[h.id][2]
    : assignment(h) === 'Flexible'
      ? 'A flexible option for this slot.'
      : assignment(h) === positions[i]
        ? 'This is the most common row for this hero in comparable lineups.'
        : 'Usually plays ' + assignment(h).toLowerCase() + '. This row makes room for the other two heroes.';
function lineupComparison(t, row, owned) {
  if (!owned.size) return '';
  const [other] = legionOptions(roster, idealTeams ? owned : new Set(), t, inSeason(), '', plan.stats);
  if (!other) return '';
  const names = (ids, divider = ', ') => ids.map((id) => esc(heroes.get(id).name)).join(divider);
  const ideal = idealTeams ? row : other;
  const absent = ideal.ids.filter((id) => !owned.has(id));
  const training = ideal.ids.filter((id) => owned.has(id) && !maxed(plan.stats[id]));
  const same = other.ids.every((id, i) => row.ids[i] === id);
  return `<div class="team-compare">
  ${same ? '<strong>Your suggested and ideal lineups match.</strong>' : `<small>${idealTeams ? 'Best available' : 'Ideal team'} · Front to back</small><strong>${names(other.ids, ' → ')}</strong>`}
  ${absent.length ? `<small>Missing · ${names(absent)}</small>` : ''}
  ${training.length ? `<small>Still training · ${names(training)}</small>` : ''}
  </div>`;
}
function explain(t) {
  const row = getTeam(t),
    owned = combatOwned();
  const bench = roster.heroes
    .filter((h) => h.troops.includes(t) && !row.ids.includes(h.id) && (wholeRoster || matchesSeason(h)))
    .map((h) => ({ h, fit: rowFit(roster, h, t), has: owned.has(h.id) }));
  openDialog(
    troops[t] + ' legion',
    `<div class="kicker">${row.kind === 'Row fit' ? 'Suggested by row fit' : row.kind === 'Starter' ? 'Early-season formation' : 'Ranked formation'}</div>
 ${lineupComparison(t, row, owned)}
 ${advice(row.ids) ? `<p class="reason">${advice(row.ids)}</p>` : ''}
 ${row.ids
   .map((id, i) => {
     const h = heroes.get(id);
     const alt = bench
       .filter((b) => b.fit[i] >= 5)
       .sort(
         (a, b) =>
           Number(b.has) - Number(a.has) ||
           readiness(plan.stats[b.h.id]) + b.fit[i] - readiness(plan.stats[a.h.id]) - a.fit[i],
       )[0];
     return `<div class="reason-row"><button class="face" data-hero="${id}" aria-label="View ${esc(h.name)}">${portrait(h, 'tiny')}</button><div><small>${positions[i]} · ${fieldGuide[id]?.[1] || heroLabel(h)}</small><strong>${esc(h.name)}</strong><p>${roleText(h, i)}</p>${alt ? `<button data-hero="${alt.h.id}" class="why">${alt.has ? 'Owned swap' : 'Alternative'} · ${esc(alt.h.name)} ${icon('right')}</button>` : ''}</div></div>`;
   })
   .join('')}
 <button class="primary full" data-team="${t}">Plan this legion ${icon('right')}</button>`,
  );
}
function heroDialog(id) {
  const h = heroes.get(id),
    has = plan.owned.includes(id),
    guide = fieldGuide[id];
  const fit = !h.kind && rowFit(roster, h);
  const pos = fit ? fit.indexOf(Math.max(...fit)) : 0;
  const owned = combatOwned();
  owned.add(id);
  const candidates = () =>
    h.troops
      .map((t) => {
        const scope = inSeason().includes(h.season) ? inSeason() : [];
        const current =
          legionOptions(roster, owned, t, scope, h.id, plan.stats)[0] ||
          (scope.length ? legionOptions(roster, owned, t, [], h.id, plan.stats)[0] : null);
        if (!current) return '';
        return `<div class="companion"><div class="between"><h3>${icon(t)} ${troops[t]}</h3><small>${scope.length && current.ids.some((id) => !scope.includes(heroes.get(id).season)) ? 'Full roster' : current.have === 3 ? 'Partners owned' : 3 - current.have + ' partners missing'}</small></div>${squad(current, owned)}</div>`;
      })
      .join('');
  openDialog(
    h.name,
    `<div class="hero-summary">${portrait(h)}<div><span class="kicker">${heroLabel(h)} · ${h.premium ? 'Premium' : unitName(h)}</span><h3>${h.kind ? h.role : assignment(h) + (guide ? ' · ' + guide[1] : ' row')}</h3>
 <div id="hero-state"></div></div></div>
 <div class="segment hero-views"><button data-page="progress" aria-pressed="true">My progress</button><button data-page="fit" aria-pressed="false">${h.kind ? 'Role' : 'Legion fit'}</button></div>
 <section id="hero-progress"></section>
 <section id="hero-fit" hidden><p>${h.kind ? esc(h.role) : roleText(h, pos)}</p><div id="hero-partners"></div></section>`,
  );
  mountHero(h, has, candidates);
}

function metric(label, value, hint = '') {
  return `<div class="metric"><span>${esc(label)}</span><b>${esc(typeof value === 'number' ? fmt(value) : value)}</b>${hint ? `<small>${esc(hint)}</small>` : ''}</div>`;
}
function picker(selected, add = false) {
  const h = heroes.get(selected);
  return `<button class="choose ${add ? 'primary' : ''}" data-action="picker" aria-label="${add ? 'Add hero' : 'Choose hero'}">${add ? icon('plus') + 'Add heroes' : (h.id === 'any' ? icon('people') : portrait(h, 'tiny')) + esc(h.name) + icon('search')}</button>`;
}
function heroFinder(replacing) {
  const multi = tab === 'exp' && !replacing;
  const selected = new Set();
  const order = calculatorOrder(plan.priority, plan.stats);
  const bySeason = rosterOrder(new Set(), {});
  const pool = list
    .filter((h) => !(tab === 'exp' && !replacing && plan.selected.includes(h.id)))
    .sort(
      (a, b) =>
        order(a.id, b.id) ||
        Number(plan.owned.includes(b.id)) - Number(plan.owned.includes(a.id)) ||
        bySeason(a, b),
    );
  if (!multi && (!replacing || plan.selected.length === 1)) {
    const firstMax = pool.findIndex((h) => maxed(plan.stats[h.id]));
    pool.splice(firstMax < 0 ? pool.length : firstMax, 0, heroes.get('any'));
  }
  let mine = false,
    limit = 12;
  openDialog(
    multi ? 'Add heroes' : 'Choose a hero',
    `<div class="finder"><label class="search">${icon('search')}<input id="find-name" type="search" autofocus placeholder="Search by name or season" aria-label="Find a hero"></label>
 <div class="between"><div class="segment"><button data-mine="0" aria-pressed="true">All</button><button data-mine="1" aria-pressed="false">My heroes</button></div><small id="found"></small></div>
 <div id="suggest"></div>${multi ? '<button class="primary full" id="confirm-heroes" disabled>Add selected heroes</button>' : ''}</div>`,
  );
  const search = $('#find-name'),
    suggest = $('#suggest');
  const paint = () => {
    const matches = pool.filter((h) => (!mine || plan.owned.includes(h.id)) && isMatch(h, search.value));
    $('#found').textContent = matches.length + (matches.length === 1 ? ' result' : ' results');
    suggest.innerHTML =
      matches
        .slice(0, limit)
        .map(
          (h) =>
            `<button class="result" data-result="${h.id}" aria-pressed="${multi ? selected.has(h.id) : focusHero === h.id}">${portrait(h, 'tiny')}<span>${esc(h.name)}<small>${h.id === 'any' ? 'Custom calculation' : heroLabel(h) + ' · ' + unitName(h)}</small></span>${maxed(plan.stats[h.id]) ? '<small class="has">Maxed</small>' : plan.priority === h.id ? '<small class="accent">★ First</small>' : plan.owned.includes(h.id) ? '<small class="has">Owned</small>' : ''}${icon(multi && selected.has(h.id) ? 'check' : multi ? 'plus' : 'right')}</button>`,
        )
        .join('') || '<p class="empty">No matching heroes. Try another name or season.</p>';
    if (matches.length > limit)
      suggest.insertAdjacentHTML(
        'beforeend',
        '<button class="link full" data-more-results>Show more heroes</button>',
      );
    if (limit === 12) suggest.scrollTop = 0;
  };
  search.oninput = () => {
    limit = 12;
    paint();
  };
  search.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      $('button', suggest)?.click();
    }
  };
  for (const b of modal.querySelectorAll('[data-mine]'))
    b.onclick = () => {
      limit = 12;
      mine = b.dataset.mine === '1';
      for (const el of modal.querySelectorAll('[data-mine]')) el.setAttribute('aria-pressed', el === b);
      paint();
    };
  suggest.onclick = (e) => {
    if (e.target.closest('[data-more-results]')) {
      const top = suggest.scrollTop;
      limit += 12;
      paint();
      suggest.scrollTop = top;
      return;
    }
    const b = e.target.closest('[data-result]');
    if (!b) return;
    const id = b.dataset.result;
    if (replacing) {
      plan.selected = [...new Set(plan.selected.map((x) => (x === replacing ? id : x)))];
      return selectHero(id, 'exp');
    }
    if (!multi) return selectHero(id, tab);
    if (selected.has(id)) selected.delete(id);
    else selected.add(id);
    b.setAttribute('aria-pressed', selected.has(id));
    $(':scope > .icon', b).outerHTML = icon(selected.has(id) ? 'check' : 'plus');
    $('#confirm-heroes').disabled = !selected.size;
    $('#confirm-heroes').textContent = selected.size
      ? 'Add ' + selected.size + (selected.size === 1 ? ' hero' : ' heroes')
      : 'Add selected heroes';
  };
  if (multi) $('#confirm-heroes').onclick = () => addToExp([...selected]);
  paint();
}
function addToExp(ids) {
  if (!ids.length) return;
  plan.selected = [...new Set([...plan.selected.filter((id) => id !== 'any'), ...ids])];
  selectHero([...ids].sort(calculatorOrder(plan.priority, plan.stats))[0], 'exp');
}
function levels(id, target = true) {
  const p = stats(id);
  return `<label>Current level<input type="number" inputmode="numeric" min="1" max="50" data-stat="level" data-id="${id}" value="${p.level}"></label>${
    target
      ? `<label>Target level<input type="number" inputmode="numeric" min="${p.level}" max="50" data-stat="target" data-id="${id}" value="${p.target}"></label>
 <label>EXP into level<input data-progress="${id}" type="number" inputmode="numeric" min="0" max="${(XP[p.level + 1] || 1) - 1}" value="${p.progress}" ${p.level === 50 ? 'disabled' : ''}></label>`
      : ''
  }`;
}

const items = (k) => (plan.items[k] ??= {});
const expBag = () => activeExp(items('exp'));
const queue = () => [...plan.selected].sort(calculatorOrder(plan.priority, plan.stats));
function showExp() {
  const ids = queue();
  if (!ids.includes(focusHero)) focusHero = ids[0];
  const id = focusHero,
    h = heroes.get(id),
    p = stats(id),
    many = ids.length > 1;
  work.innerHTML = `<div class="growth">
  <header class="growth-title"><h1>EXP &amp; medals</h1><div class="row">${plan.owned.some((key) => !ids.includes(key)) ? '<button data-action="owned-xp">Add my roster</button>' : ''}${picker(null, true)}</div></header>
  ${many ? `<div class="lineup-strip" aria-label="Selected heroes"></div>` : ''}
  <section class="company" id="company"></section>
  <div class="growth-grid"><div class="growth-main">
  <section class="training-card">
    <div class="between"><button class="change-trainee" data-replace="${id}" aria-label="Change ${esc(h.name)}">${portrait(h, 'student')}<span><small>${id === 'any' ? 'Select a hero' : heroLabel(h) + ' · ' + unitName(h)}</small><strong>${esc(h.name)} ${icon('search')}</strong></span></button>
     <div class="row"><span id="trainee-star"></span>${id !== 'any' ? `<button class="icon-btn" aria-label="Remove ${esc(h.name)}" data-remove="${id}">${icon('close')}</button>` : ''}</div></div>
    <div class="numeric-fields">${levels(id)}</div>
    <input class="journey" type="range" min="1" max="50" value="${p.target}" aria-label="Target slider for ${esc(h.name)}" data-drag="${id}">
    <div class="stops">${[1, 10, 20, 25, 35, 45, 50].map((l) => `<button style="left:${((l - 1) * 100) / 49}%" data-stop="${l}" data-id="${id}" aria-label="Set ${esc(h.name)} target to level ${l}">${l}</button>`).join('')}</div>
    <div class="between next-train"><span id="next-cost"></span><span id="reachable"></span></div>
  </section>
  <section id="skill-body">${h.kind ? '<p class="sub">Medal costs are available for legendary combat heroes.</p>' : ''}</section>
  </div>
  <aside class="growth-totals">
    <section class="training-balance">
      <div id="exp-out" aria-live="polite"></div>
      <section id="skill-summary" ${h.kind ? 'hidden' : ''}></section>
    </section>
    <details class="plan-fold"><summary>${many ? 'Team EXP allocation' : 'EXP allocation'}<b id="all-exp"></b></summary>
      <div class="fold-body"><div id="forecast"></div>
      ${many ? '<div class="between"><button class="why" data-action="max-targets">All targets to 50</button><button class="why" data-action="clear-exp">Clear selection</button></div>' : ''}
      <div class="between"><label for="trial">Try another EXP budget</label><button class="why" data-action="reset-trial">Use bag</button></div>
      <input type="number" min="0" max="9000000000000000" id="trial" inputmode="numeric" value="${trial ?? ''}" placeholder="${fmt(tally(expBag()))}"></div>
    </details>
    <details class="plan-fold"><summary>Level-by-level EXP</summary><div class="table-scroll" id="level-costs"></div></details>
  </aside></div></div>`;
  if (!h.kind) drawSkills();
  drawExp();
  const strip = $('.lineup-strip'),
    chosen = $('.lineup-strip [aria-pressed="true"]');
  if (chosen) strip.scrollLeft = chosen.offsetLeft - strip.offsetLeft - 8;
}
function drawExp() {
  const ids = queue(),
    plans = ids.map(stats),
    rows = xpChart(plans),
    total = rows.at(-1)?.cumulative || 0;
  const available = trial ?? tally(expBag()),
    forecast = allocate(plans, available);
  const id = focusHero,
    h = heroes.get(id),
    p = stats(id),
    { need, after, spent } = forecast[ids.indexOf(id)];
  if (ids.length > 1)
    $('.lineup-strip').innerHTML = ids
      .map(
        (key) =>
          `<button data-focus="${key}" aria-pressed="${id === key}">${portrait(heroes.get(key), 'tiny')}${esc(heroes.get(key).name)}<small>${maxed(stats(key)) ? 'Maxed' : plan.priority === key ? '★ First' : 'Lv. ' + stats(key).level}</small></button>`,
      )
      .join('');
  $('#trainee-star').innerHTML =
    id === 'any' || maxed(p)
      ? ''
      : `<button class="icon-btn" data-first="${id}" aria-pressed="${plan.priority === id}" aria-label="${plan.priority === id ? 'Clear priority' : 'Prioritize hero'}" title="Use EXP for this hero first">${icon('star')}</button>`;
  const slider = $('[data-drag]');
  slider.value = p.target;
  slider.style.setProperty('--start', ((p.level - 1) * 100) / 49 + '%');
  slider.style.setProperty('--end', ((p.target - 1) * 100) / 49 + '%');
  for (const b of work.querySelectorAll('[data-stop]')) {
    b.disabled = +b.dataset.stop < p.level;
    b.setAttribute('aria-pressed', +b.dataset.stop === p.target);
  }
  $('#next-cost').textContent =
    p.level === 50 ? 'Max level' : 'Next level · ' + fmt(XP[p.level + 1] - p.progress) + ' EXP';
  $('#reachable').textContent = need
    ? after.level === p.target
      ? 'Target covered'
      : 'Reachable · Lv. ' + after.level
    : 'At target';
  $('#exp-out').innerHTML =
    `<div class="balance-heading">${icon('chart')} EXP to level ${p.target}<button class="why" data-tab="items" data-exp="yes">Count items ${icon('right')}</button></div>
    <strong class="balance-amount">${fmt(need)}</strong>
    <div class="meter" ${need && !spent ? 'hidden' : ''}><i style="width:${need ? (100 * spent) / need : 100}%"></i></div>
    <div class="mini-balance" ${!available && trial === null ? 'hidden' : ''}><span>${ids.length > 1 ? 'Allocated' : trial === null ? 'In bag' : 'Trial'} <b>${fmt(ids.length > 1 ? spent : available)}</b></span><span>Still needed <b>${fmt(need - spent)}</b></span></div>`;
  $('#all-exp').textContent = ids.length > 1 ? fmt(total) : '';
  $('#forecast').innerHTML = `<small>${trial === null ? 'In bag' : 'Trial'} · ${fmt(available)} EXP</small>
   <div class="forecast-list">${forecast.map(({ spent, after }, i) => `<button class="flow" data-focus="${ids[i]}"><span>${esc(heroes.get(ids[i]).name)}</span><b>Lv. ${after.level}</b><small>${fmt(spent)} EXP</small></button>`).join('')}</div>
   <div class="between"><span>${available >= total ? 'Surplus' : 'Shortfall'}</span><b>${fmt(Math.abs(available - total))} EXP</b></div>`;
  $('#level-costs').innerHTML = rows.length
    ? `<table><thead><tr><th>Level</th><th>Heroes</th><th>Step EXP</th><th>Total EXP</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${r.lv}</td><td>${r.count}</td><td>${fmt(r.amount)}</td><td>${fmt(r.cumulative)}</td></tr>`).join('')}</tbody></table>`
    : '<p class="empty">All targets reached.</p>';
  if (!h.kind) drawWisdom();
  showCompany();
}
function selectHero(id, target) {
  focusHero = id;
  if (target === 'exp') {
    if (id !== 'any' && plan.selected.length === 1 && plan.selected[0] === 'any') plan.selected = [];
    if (!plan.selected.includes(id)) plan.selected.push(id);
  }
  const switched = tab !== target;
  tab = target;
  modal.close();
  changed();
  render();
  if (switched) window.scrollTo(0, 0);
}
const ruleFor = (h, p) => (p.system === 'auto' ? suggested(h) : p.system);
const numbers = (cost) =>
  Object.entries(cost)
    .filter(([, n]) => n)
    .map(
      ([k, n]) =>
        n +
        ' ' +
        {
          duplicate: n === 1 ? 'copy' : 'copies',
          wisdom: 'wisdom',
          purple: 'purple',
          blue: 'blue',
          orange: 'gold',
        }[k],
    )
    .join(' · ') || 'Free';
function drawSkills() {
  const p = stats(focusHero),
    h = heroes.get(focusHero);
  $('#skill-body').innerHTML =
    `<div class="between"><h2>Skills <small id="max-count"></small></h2><button class="why" data-action="top-max">Max skills 1–4</button></div>
 <div class="skill-matrix">${p.skills
   .map(
     (lv, i) => `<div class="training-skill" data-line="${i}">
 <div class="between"><div class="skill-name"><strong>${i === 5 ? 'Awaken' : 'Skill ' + (i + 1)}</strong><small>Lv. ${gates[i]}</small></div>
 <div class="stepper"><button data-step="-1" data-index="${i}" aria-label="Decrease skill ${i + 1}">−</button><input data-skill="${i}" aria-label="Skill ${i + 1} level" type="number" inputmode="numeric" min="${i ? 0 : 1}" max="10" value="${lv}"><button data-step="1" data-index="${i}" aria-label="Increase skill ${i + 1}">+</button></div></div>
 <span class="pips" aria-hidden="true">${'<i></i>'.repeat(10)}</span>
 <button class="why" data-breakdown="${i}" aria-label="Skill ${i + 1} remaining costs"></button></div>`,
   )
   .join('')}</div>
 <p class="warning" id="skill-warning" hidden>Highlighted skills unlock above the entered hero level.</p>
 <div class="between"><small>0 locked · 10 max</small><button class="why" data-action="reset-skills">Reset skills</button></div>
 <details class="plan-fold copy-settings"><summary>Copy rules <b>${p.system === 'auto' ? 'Auto · ' : ''}${{ gold: 'Normal', four: 'Legacy', season: 'Season' }[ruleFor(h, p)]}</b></summary>
 <div class="fold-body"><div class="rule-bar">${Object.entries({
   auto: 'Auto',
   gold: 'Normal · 2',
   four: 'Legacy · 4',
   season: 'Season · 34',
 })
   .map(([key, label]) => `<button data-rule="${key}" aria-pressed="${p.system === key}">${label}</button>`)
   .join(
     '',
   )}</div><button class="why" data-action="sources">Which rules? ${icon('info')}</button></div></details>`;
}
function drawWisdom() {
  const h = heroes.get(focusHero),
    p = stats(h.id),
    rule = ruleFor(h, p);
  if (h.kind) return;
  const { rows, totals: a, pool } = skillBudget(rule, p.skills, p.early);
  const partial =
    rule === 'season' &&
    p.skills.slice(0, 4).some((x, i) => x > (i === 0 ? 1 : 0)) &&
    p.skills.slice(0, 4).some((x) => x < 10);
  const maxed = p.skills.filter((l) => l === 10).length;
  const early = rule === 'season' && !p.skills.slice(0, 4).every((x) => x === 10);
  if (!$('#skill-out'))
    $('#skill-summary').innerHTML =
      '<div id="skill-out" aria-live="polite"></div><div id="single-stock"></div><div id="shared"></div>';
  $('#max-count').textContent = maxed + ' / 8 maxed';
  $('#skill-out').innerHTML =
    `<div class="balance-heading">${icon('medal')} ${partial ? 'Estimated wisdom' : 'Wisdom medals'} to max</div><strong class="balance-amount">${fmt(a.wisdom)}</strong>
  <div class="ledger medals">${[
    ['copies', 'Matching copies', a.duplicate],
    ['gold', 'Gold medals', a.orange],
    ['purple', 'Purple medals', a.purple],
    ['blue', 'Blue medals', a.blue],
  ]
    .map(
      ([c, label, n]) =>
        `<div><span class="jewel ${c}">${icon(c === 'copies' ? 'people' : 'medal')}</span>${label}<strong>${n}</strong></div>`,
    )
    .join('')}</div>`;
  const shared = $('#shared');
  if (!early) shared.replaceChildren();
  else {
    if (!shared.firstElementChild)
      shared.innerHTML = `<details class="early"><summary>Skills 1–4 · adjust materials</summary>
 <p class="sub">These costs are shared. Enter what you already spent to narrow the estimate.</p>
 ${Object.entries({ wisdom: 300, purple: 21, blue: 54 })
   .map(
     ([k, max]) =>
       `<label>${k === 'wisdom' ? 'Unlock wisdom' : k === 'purple' ? 'Purple medals' : 'Blue medals'} / ${max}<input type="number" inputmode="numeric" data-early="${k}" min="0" max="${max}" value="${p.early[k] || 0}"></label>`,
   )
   .join('')}</details><small id="pool-note"></small>`;
    const unlock = $('[data-early="wisdom"]');
    unlock.disabled = p.skills.slice(0, 4).every(Boolean);
    if (document.activeElement !== unlock) unlock.value = unlock.disabled ? 300 : p.early.wisdom || 0;
    $('#pool-note').textContent = 'Included for skills 1–4 · ' + numbers(pool);
  }
  $('#skill-warning').hidden = !p.skills.some((l, i) => l > 0 && p.level < gates[i]);
  rows.forEach((r, i) => {
    const line = $('[data-line="' + i + '"]'),
      lv = p.skills[i];
    line.classList.toggle('complete', lv === 10);
    $('.skill-name small', line).classList.toggle('warning', p.level < gates[i] && lv > 0);
    $('[data-step="-1"]', line).disabled = lv === (i ? 0 : 1);
    $('[data-step="1"]', line).disabled = lv === 10;
    line.querySelectorAll('.pips i').forEach((el, j) => el.classList.toggle('lit', j < lv));
    const b = $('[data-breakdown]', line);
    b.disabled = lv === 10;
    b.innerHTML =
      lv === 10
        ? icon('check') + ' Maxed'
        : fmt(r.wisdom) +
          ' wisdom' +
          (r.duplicate ? ' · ' + r.duplicate + (r.duplicate === 1 ? ' copy' : ' copies') : '') +
          icon('right');
    b.title =
      lv === 10
        ? 'Maxed'
        : (lv ? 'Next level' : 'Unlock') +
          ' · ' +
          (rule === 'season' && i < 4 && !lv ? 'Shared cost' : numbers(skillCost(rule, i + 1, lv + 1)));
  });
}

function showItems() {
  const exp = itemTab === 'exp';
  const groups = exp ? ['exp'] : speedView === 'all' ? Object.keys(speedTypes) : [speedView];
  const allGroups = exp ? ['exp'] : Object.keys(speedTypes);
  work.innerHTML = `<header class="page-heading item-head"><h1>Calculator</h1><div class="segment inv-nav"><button data-inventory="exp" aria-pressed="${exp}">${icon('chart')} Hero EXP</button><button data-inventory="speed" aria-pressed="${!exp}">${icon('clock')} Speed-ups</button></div></header>
  ${exp ? `<section class="panel pad"><div class="columns inventory-levels"><div><small>Hero</small>${picker(focusHero)}</div>${levels(focusHero)}</div></section>` : ''}
  <div id="item-summary"></div><section class="panel pad">
  <div class="between"><h2>${exp ? 'EXP item quantities' : 'Speed-up quantities'}</h2><button data-action="clear-items">Clear quantities</button></div>

  ${
    exp
      ? ''
      : `<div class="speed-types">${Object.entries({ all: 'All', ...speedTypes })
          .map(([k, t]) => `<button data-speed="${k}" aria-pressed="${speedView === k}">${t}</button>`)
          .join('')}</div>`
  }
  ${exp && tally(items('exp')) !== tally(expBag()) ? '<small class="sub">Saved items in retired sizes are excluded from EXP totals.</small>' : ''}
  <div class="table-scroll"><table class="items"><thead><tr><th>${exp ? 'EXP per item' : 'Duration'}</th>${groups.map((g) => `<th>${exp ? 'Quantity' : speedTypes[g]}</th>`).join('')}<th>Total</th></tr></thead><tbody>
  ${[
    ...new Set([
      ...(exp ? units : durations),
      ...allGroups.flatMap((g) => Object.keys(exp ? expBag() : items(g)).map(Number)),
    ]),
  ]
    .sort((a, b) => a - b)
    .map(
      (u) => `<tr><td>${exp ? fmt(u) : duration(u)}</td>
  ${groups.map((g) => `<td><input type="number" inputmode="numeric" data-item="${g}" data-unit="${u}" min="0" max="1000000" aria-label="${exp ? fmt(u) + ' EXP' : speedTypes[g] + ' ' + duration(u)} quantity" placeholder="0" value="${items(g)[u] || ''}"></td>`).join('')}<td data-sum="${u}"></td></tr>`,
    )
    .join('')}
  </tbody></table></div>
  <form id="custom" class="row"><label>${exp ? 'EXP per item' : 'Minutes per speed-up'}<input type="number" name="unit" min="1" max="10000000" required placeholder="${exp ? '25000' : '45'}"></label><button>${icon('plus')} Add size</button></form></section>`;
  $('#custom').onsubmit = (e) => {
    e.preventDefault();
    const n = +e.target.elements.unit.value,
      key = groups[0];
    if (itemTab === 'exp' && !Object.hasOwn(activeExp({ [n]: 1 }), n))
      return toast('This EXP size is unavailable.');
    if (Object.keys(items(key)).length >= 50) return toast('Up to 50 item sizes per type.');
    items(key)[n] ??= 0;
    changed();
    showItems();
    $('[data-unit="' + n + '"]').focus();
  };
  drawItems();
}
function drawItems() {
  const exp = itemTab === 'exp',
    g = exp ? ['exp'] : Object.keys(speedTypes);
  const visible = !exp && speedView !== 'all' ? [speedView] : g;
  for (const el of document.querySelectorAll('[data-sum]')) {
    const n = +el.dataset.sum,
      total = sum(visible.map((k) => items(k)[n] || 0)) * n;
    el.textContent = exp ? fmt(total) : duration(total);
  }
  const out = $('#item-summary');
  if (exp) {
    const p = stats(focusHero),
      need = xpCost(p.level, p.target, p.progress),
      stock = tally(expBag()),
      after = reach(p.level, p.progress, stock);
    out.innerHTML = `<div class="panel pad"><div class="materials">${metric('EXP in bag', stock) + metric('Target cost', need) + (stock ? metric(need > stock ? 'Shortfall' : 'Surplus', Math.abs(need - stock)) : '') + metric('Reachable level', after.level, fmt(after.left) + (after.level === 50 ? ' EXP spare' : ' EXP into level'))}</div>
    <div class="meter" ${!stock ? 'hidden' : ''}><i style="width:${need ? Math.min(100, (100 * stock) / need) : 100}%"></i></div>
    <p class="sub" ${!stock ? 'hidden' : ''}>${need <= stock ? 'Target covered.' : 'You have ' + Math.floor((100 * stock) / need) + '% of the EXP needed.'}</p></div>`;
  } else {
    const total = sum(g.map((k) => tally(items(k))));
    out.innerHTML = `<div class="panel pad"><div class="between"><h2>Combined time</h2><strong class="accent">${duration(total)} · ${fmt(total)} minutes</strong></div>
    <div class="materials">${g.map((k) => metric(speedTypes[k], duration(tally(items(k))), !['universal', 'other'].includes(k) ? duration(tally(items(k)) + tally(items('universal'))) + ' with universal' : '')).join('')}</div>
    <p class="sub">The total counts universal speed-ups once.</p></div>`;
  }
}
function sources() {
  openDialog(
    'Planner guide',
    `<div class="sources">
 <h3>Legion picks</h3><p>Combine seasons to set the hero pool. Choose Use all to include every season. My team favors heroes you own. Dim portraits show gaps.</p>
 <p>Early teams weigh range, protection and skills that work together. Later teams favor established lineups. My team accounts for training and skill levels. Ideal team assumes all heroes are available and maxed. Each troop type is evaluated separately.</p>
 <h3>Which copy rules apply?</h3>
 <p><strong>2 copies</strong> · Only awakening needs a duplicate.<br><strong>4 copies</strong> · Skills 6, 7 and 8 each need one.<br><strong>34 copies</strong> · Skill 5 and later upgrades use duplicates.</p>
 <p>Check your hero’s skill 5 and 7 requirements. These rule names include recruitment. The remaining total counts only extra copies.</p>
 <h3>Buildings</h3><p>Choose a building to explore the remaining levels. Set a target for a shorter journey and material totals. Reset returns this building to its starting level. Mark a step complete to advance your saved level. Timers and material costs can vary with bonuses.</p>
 <h3>EXP planning</h3><p>Enter the EXP already earned in the current level. The first hero draws from your bag up to its target, then the next uses the balance. A trial budget never changes inventory.</p></div>`,
  );
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled || !roster) return;
  const d = b.dataset;
  if (b.id === 'login') return session ? confirmLogout() : signIn(main);
  if (d.go && d.go !== main) return switchMain(d.go);
  if (d.tab) {
    tab = d.tab;
    if (tab === 'exp') focusHero = queue()[0];
    if (tab === 'items' && !d.exp && plan.priority && !maxed(plan.stats[plan.priority]))
      focusHero = plan.priority;
    if (tab === 'items') trial = null;
    if (d.exp) {
      itemTab = 'exp';
      changed();
    }
    render();
    window.scrollTo(0, 0);
    return;
  }

  if (d.inventoryEdit) return stockDialog();
  if (d.filter) {
    const next = (arr) => (d.value ? toggled(arr, d.value) : []);
    if (d.filter === 'season') {
      filter = next(filter);
      wholeRoster = false;
    }
    if (d.filter === 'class') kinds = next(kinds);
    if (d.filter === 'troop') troop = next(troop);
    return refreshFilters();
  }
  if (d.teamMode) {
    idealTeams = d.teamMode === 'ideal';
    picks = {};
    drawCombos();
    return;
  }
  if (d.pool) {
    wholeRoster = d.pool === 'owned';
    picks = {};
    changed();
    drawCombos();
    return;
  }
  if (d.explain) return explain(d.explain);
  if (d.team) return addToExp(getTeam(d.team).ids);
  if (d.replace) return heroFinder(d.replace);
  if (d.rule) {
    stats(focusHero).system = d.rule;
    changed();
    showExp();
    $('.copy-settings').open = true;
    return;
  }
  if (d.focus) {
    focusHero = d.focus;
    changed();
    const fromForecast = b.classList.contains('flow') || b.closest('.copy-list');
    showExp();
    if (fromForecast) $('.training-card').scrollIntoView({ block: 'nearest' });
    return;
  }
  if (d.stop) {
    setTarget(d.id, +d.stop);
    return;
  }
  if (d.step || d.action === 'reset-skills' || d.action === 'top-max') {
    picks = {};
    idealTeams = false;
  }
  if (d.step) {
    const i = +d.index,
      p = stats(focusHero);
    p.skills[i] = Math.min(10, Math.max(i ? 0 : 1, p.skills[i] + Number(d.step)));
    $('[data-skill="' + i + '"]').value = p.skills[i];
    changed();
    drawExp();
    return;
  }
  if (d.speed) {
    speedView = d.speed;
    changed();
    return showItems();
  }

  if (d.first) return firstForExp(d.first);
  if (d.hero) return heroDialog(d.hero);
  if (d.breakdown !== undefined) {
    const i = +d.breakdown,
      p = stats(focusHero),
      r = ruleFor(heroes.get(focusHero), p);
    const costs = Array.from({ length: 10 - p.skills[i] }, (_, offset) => {
      const to = p.skills[i] + offset + 1;
      const value =
        r === 'season' && i < 4 && to === 1 ? 'Shared cost for skills 1–4' : numbers(skillCost(r, i + 1, to));
      return `<tr><td>${to === 1 ? 'Unlock' : to - 1 + ' → ' + to}</td><td>${value}</td></tr>`;
    });
    return openDialog(
      'Skill ' + (i + 1) + ' · remaining steps',
      `<table><thead><tr><th>Upgrade</th><th>Cost</th></tr></thead><tbody>${costs.join('')}</tbody></table>`,
    );
  }
  if (d.own) return toggleOwned(d.own);
  if (d.scope) {
    only = d.scope === 'owned';
    changed();
    showRoster();
    return;
  }
  if (d.pick) {
    picks[d.pick] = +d.next;
    changed();
    drawCombos();
    return;
  }
  if (d.plan) return selectHero(d.id, d.plan);
  if (d.inventory) {
    itemTab = d.inventory;
    changed();
    showItems();
    return;
  }
  if (d.remove) {
    plan.selected = plan.selected.filter((id) => id !== d.remove);
    if (!plan.selected.length) plan.selected = ['any'];
    changed();
    showExp();
    return;
  }
  switch (d.action) {
    case 'close':
      modal.close();
      break;
    case 'sources':
      sources();
      break;
    case 'toggle-filters':
      filtersOpen = !filtersOpen;
      $('#filter-box').hidden = !filtersOpen;
      b.setAttribute('aria-expanded', filtersOpen);
      b.innerHTML = icon('adjust') + (filtersOpen ? ' Done' : ' Filters');
      return;
    case 'picker':
      return heroFinder();
    case 'seasons':
      return seasonDialog();
    case 'default-filter':
      only = false;
      filter = ['S00'];
      kinds = ['legend'];
      troop = [];
      query = '';
      wholeRoster = false;
      return refreshFilters();

    case 'max-targets':
      for (const id of plan.selected) stats(id).target = 50;
      changed();
      return showExp();
    case 'clear-exp':
      plan.selected = ['any'];
      changed();
      return showExp();
    case 'reset-trial':
      trial = null;
      $('#trial').value = '';
      return drawExp();
    case 'expand-picks':
      expanded = !expanded;
      changed();
      drawCombos();
      break;
    case 'clear-filter':
      only = false;
      filter = [];
      kinds = [];
      troop = [];
      return refreshFilters();
    case 'owned-xp':
      return addToExp(plan.owned);
    case 'top-max': {
      const p = stats(focusHero);
      p.skills.fill(10, 0, 4);
      changed();
      showExp();
      break;
    }
    case 'reset-skills':
      if (confirm('Reset the entered skill levels and early materials for this hero?')) {
        const p = stats(focusHero);
        p.skills = [1, 0, 0, 0, 0, 0, 0, 0];
        p.early = {};
        changed();
        showExp();
      }
      break;
    case 'clear-items':
      if (
        confirm(
          'Clear ' +
            (itemTab === 'exp'
              ? 'all EXP item'
              : speedView === 'all'
                ? 'all speed-up'
                : speedTypes[speedView] + ' speed-up') +
            ' quantities?',
        )
      ) {
        for (const k of itemTab === 'exp'
          ? ['exp']
          : speedView === 'all'
            ? Object.keys(speedTypes)
            : [speedView])
          for (const u of Object.keys(items(k))) items(k)[u] = 0;
        changed();
        showItems();
      }
      break;
  }
});
function setTarget(id, n) {
  const p = stats(id);
  p.target = Math.min(50, Math.max(n, p.level));
  $('[data-stat="target"][data-id="' + id + '"]').value = p.target;
  changed();
  drawExp();
}
function numeric(el, commit) {
  const d = el.dataset;
  if (!commit && (el.value === '' || !el.validity.valid)) return;
  const n = Math.min(+el.max, Math.max(+el.min, Math.trunc(+el.value || 0)));
  if (commit) el.value = n;

  if (el.id === 'trial') {
    if (el.value === '' || (commit && el.dataset.empty === 'yes')) {
      trial = null;
      el.value = '';
    } else trial = n;
    drawExp();
    return;
  }
  if (d.skill !== undefined || d.stat === 'level') {
    picks = {};
    idealTeams = false;
  }
  if (d.skill !== undefined) {
    stats(focusHero).skills[+d.skill] = n;
  } else if (d.stat) {
    const p = stats(d.id);
    if (d.stat === 'level') {
      if (p.level !== n) p.progress = 0;
      p.level = n;
      p.target = Math.max(n, p.target);
      const target = $('[data-stat="target"][data-id="' + d.id + '"]');
      if (target) {
        target.min = n;
        target.value = p.target;
      }
      const progress = $('[data-progress="' + d.id + '"]');
      if (progress) {
        progress.value = p.progress;
        progress.max = (XP[n + 1] || 1) - 1;
        progress.disabled = n === 50;
      }
    } else p.target = n;
  } else if (d.progress) stats(d.progress).progress = n;
  else if (d.item) items(d.item)[d.unit] = n;
  else if (d.early) stats(focusHero).early[d.early] = n;
  else return;
  changed();
  ({ exp: drawExp, items: drawItems })[tab]();
}
work.addEventListener('input', (e) => {
  const el = e.target;
  if (tab === 'buildings' || tab === 'research') return;
  if (el.dataset.drag) return setTarget(el.dataset.drag, +el.value);
  if (el.type !== 'number' || el.name === 'unit') return;
  if (el.id === 'trial') {
    el.dataset.empty = el.value === '' ? 'yes' : 'no';
    if (!el.value) {
      trial = null;
      drawExp();
      return;
    }
  }
  if (!el.value && (el.dataset.item || el.dataset.progress || el.dataset.early)) {
    numeric(el, true);
    el.value = '';
    return;
  }
  numeric(el, false);
});
work.addEventListener('focusout', (e) => {
  const el = e.target;
  if (tab === 'buildings' || tab === 'research') return;
  if (el.type === 'number' && el.name !== 'unit' && el.isConnected && (!el.validity.valid || !el.value))
    numeric(el, true);
});
work.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.type === 'number' && e.target.name !== 'unit') {
    e.preventDefault();
    e.target.blur();
  }
});

async function init() {
  roster = await fetch('/roster.json').then((r) => r.json());
  list = [...roster.heroes, ...support];
  heroes = new Map(list.map((h) => [h.id, h]));
  heroes.set('any', { id: 'any', name: 'Any hero', troops: [], season: 'S00' });
  let view;
  try {
    view = JSON.parse(sessionStorage.getItem(viewKey));
  } catch {}
  if (/^[a-f0-9]{32}$/.test(view?.selector || '')) {
    try {
      const profile = await request(view.selector, 'GET', '/api/me');
      const saved = await request(view.selector, 'GET', '/api/plan');
      const dest =
        view.main === 'rewards' || (view.main === 'admin' && profile.canAddUser) ? view.main : 'planner';
      return startSession(
        { ...profile, selector: view.selector },
        saved,
        dest,
        Object.hasOwn(tabs, view.tab) ? view.tab : 'roster',
      );
    } catch (err) {
      if (err.status !== 401) {
        work.innerHTML =
          '<div class="empty">Could not restore your session. <button id="restore-retry">Retry</button></div>';
        $('#restore-retry').onclick = () => location.reload();
        return;
      }
      rememberView();
      toast('Session expired. Sign in again.');
    }
  }
  switchMain('planner');
}
init().catch((e) => {
  work.innerHTML = '<div class="empty">Could not load the directory. Reload to try again.</div>';
  console.error(e);
});

const resourceIcons = {
  Gold: 'gold',
  Food: 'grain',
  Lumber: 'lumber',
  Charcoal: 'coal',
  Marble: 'brick',
  Iron: 'iron',
  Orichalcum: 'ore',
  'Dragonbone steel': 'swords',
  'Construction materials': 'hammer',
  'Military supplies': 'tent',
};

const compactAmount = (n) =>
  new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(n);
function timeLabel(t) {
  if (!t) return '';
  if (!t.includes(':')) return t;
  const [clock, days] = t.split(' ').reverse();
  const [sec, min, hour] = clock.split(':').reverse().map(Number);
  return [days, hour && hour + 'h', min && min + 'm', sec && sec + 's'].filter(Boolean).join(' ');
}
function levelBenefit(b, r) {
  if (r.unlock) return r.unlock;
  if (r.capacity) return compactAmount(r.capacity) + ' capacity';
  if (r.speed) return r.speed + ' research speed';
  if (b.id.startsWith('camp')) return '+' + fmt(r.level * 100) + ' loyalty';
  if (r.start) return 'Starting level';
  if (r.note) {
    const parts = r.note.split(' · ');
    return parts.length > 2 ? parts.slice(0, 2).join(' · ') + ' · +' + (parts.length - 2) + ' more' : r.note;
  }
  if (r.power) return fmt(r.power) + ' power';
  return Object.entries(r.cost)
    .map(([key, n]) => fmt(n) + ' ' + key.toLowerCase())
    .join(' · ');
}
function materialList(cost) {
  return Object.entries(cost)
    .map(
      ([k, n]) =>
        `<div>${icon(resourceIcons[k] || 'swords')}<span><small>${k}</small><strong>${fmt(n)}</strong></span></div>`,
    )
    .join('');
}
function levelPage(b, row) {
  const { level, cost, capacity, power, unlock, note, speed, time, pop } = row;
  const extra = b.id === 'castle' ? dependencies[level] : null;
  const metrics = [
    [power, 'Power'],
    [capacity, 'Capacity'],
    [speed, 'Research speed'],
    [pop, 'Population'],
    [timeLabel(time), 'Typical time'],
    [b.id.startsWith('camp') ? level * 100 : null, 'Loyalty'],
  ].filter(([v]) => v);
  const gap = !Object.keys(cost).length;
  const info = unlock
    ? `Unlocks ${unlock}`
    : note ||
      (b.group === 'Military'
        ? (() => {
            const next = b.rows.find((r) => r.level > level && r.unlock);
            return next ? `Next unit · ${next.unlock} at level ${next.level}` : '';
          })()
        : b.group === 'Storage'
          ? b.id === 'food' && level === 10
            ? 'Unlocks Food Storage II'
            : level === 1 && /[23]$/.test(b.id)
              ? 'Requires the previous warehouse at level 10.'
              : ''
          : '');
  return `${info ? `<div class="folio-info">${info}</div>` : ''}
 ${metrics.length ? `<div class="folio-metrics">${metrics.map(([v, k]) => `<div><small>${k}</small><b>${typeof v === 'number' ? fmt(v) : v}</b></div>`).join('')}</div>` : ''}
 ${
   row.start
     ? '<p class="folio-info">Starting level. Select level 2 for the first upgrade.</p>'
     : `<div class="kicker">${level === 1 ? 'Construction' : 'Upgrade'} materials</div>
 <div class="folio-cost">${materialList(cost)}</div>
 ${gap || row.partial ? `<small class="missing">${gap ? 'Material costs haven’t been reported for this level.' : 'Partial cost list. Check remaining materials in game.'}</small>` : ''}`
 }
 ${b.id === 'castle' && level === 13 ? '<small>Estimates for marble and iron differ between guides.</small>' : ''}
 ${b.id === 'marble3' && level === 9 ? '<small>The guide repeats level 7 here. Level 9 follows the capacity and power sequence.</small>' : ''}
 ${extra ? `<details class="deps"><summary>Related upgrades <b>${extra.length}</b></summary><small>Separate requirements along the Castle path. Costs vary with bonuses.</small>${extra.map(([name, l, m]) => `<details><summary>${name} · Lv. ${l}</summary><div class="folio-cost">${materialList(m)}</div></details>`).join('')}</details>` : ''}`;
}
// A small skyline for each district, drawn with the same palette as the level guide.
function skyline(b) {
  const tower = (x, y, w = 20) =>
    `<g transform="translate(${x} ${y})"><path fill="#647389" d="M1 0h${w}v55H1z"/><path fill="#304258" d="M${w * 0.55} 0H${w + 1}v55H${w * 0.55}z"/><path fill="#243447" d="M-2 0l${w / 2 + 3} -19L${w + 4} 0Z"/><path fill="currentColor" d="M-2 0l${w / 2 + 3} -19L${w * 0.38} 0Z" opacity=".65"/><path stroke="#edc485" stroke-width="2" d="M6 7v6m0 6v3M${w - 4} 8v5"/></g>`;
  const hall = (x, y, w) =>
    `<g transform="translate(${x} ${y})"><path fill="#55647a" d="M0 0h${w}v40H0z"/><path fill="#27394b" d="M18 0h${w - 18}v40H18z"/><path fill="currentColor" d="M-4 1 9-15H${w - 13}L${w + 3} 1Z"/><path fill="#34465a" d="M-4 1 9-15 22 1Z"/><path fill="#112233" d="M4 28V10a5 5 0 0 1 10 0v18Z"/><path stroke="#f9c67e" stroke-width="3" d="M25 7v6m8-6v6m8-6v6"/></g>`;
  const flag = (x, y) =>
    `<path stroke="#d9b779" d="M${x} ${y}v23"/><path fill="currentColor" d="M${x} ${y}l17 4-17 5Z"/>`;
  const id = b.id,
    tier = Number(id.slice(-1)) || 1;
  const buildings =
    id === 'castle'
      ? flag(72, 4) + tower(58, 39, 26) + tower(36, 55) + tower(89, 49) + hall(48, 69, 51)
      : id === 'institute'
        ? tower(81, 45) +
          hall(35, 55, 61) +
          '<path fill="#abb2b8" d="M29 56 55 37 81 56zm6 3h5v22h-5zm13 0h5v22h-5zm13 0h5v22h-5zm12 0h5v22h-5z"/>'
        : id.startsWith('camp')
          ? flag(73, 19) +
            '<path fill="#87969b" d="M18 80 45 44 70 80Zm20 0 35-43 43 43Z"/><path fill="currentColor" d="M73 37 62 80h54Z"/><path fill="#26374b" d="M73 37 59 80h23Z"/><path fill="#162638" d="M73 55 68 80h10Z"/>'
          : b.group === 'Storage'
            ? (tier > 1 ? hall(63, 52, 47) : '') + (tier > 2 ? tower(91, 47, 16) : '') + hall(33, 61, 55)
            : id === 'archery'
              ? tower(73, 41) +
                hall(29, 67, 55) +
                '<circle cx="99" cy="63" r="12" fill="#ded8b9" stroke="currentColor" stroke-width="4"/><circle cx="99" cy="63" r="5" fill="currentColor"/>'
              : id === 'stable' || id === 'workshop'
                ? hall(51, 52, 58) + hall(23, 66, 46)
                : flag(61, 15) + tower(30, 53) + tower(86, 53) + hall(46, 62, 47);
  return `<svg class="skyline" viewBox="0 0 130 85" aria-hidden="true"><circle cx="76" cy="49" r="36" fill="currentColor" opacity=".13"/><path d="M0 75 21 55 33 61 70 33 102 57 130 32V85H0Z" fill="currentColor" opacity=".12"/>${buildings}<path d="M0 84 18 73 32 81 65 77 98 80 114 67 130 71V86H0Z" fill="#132131"/></svg>`;
}
function showBuildings() {
  const a = plan.atlas;
  work.innerHTML = `<div class="districts"><header class="district-head"><h1>Buildings</h1><label class="search">${icon('search')}<input type="search" placeholder="Find a building" aria-label="Find a building" id="place-search"></label></header>
 <div class="district-grid"></div></div>`;
  const search = $('#place-search'),
    grid = $('.district-grid');
  function paint() {
    const query = search.value.toLowerCase().trim();
    grid.innerHTML =
      Object.values(atlas)
        .filter((b) => (b.group + ' ' + b.name).toLowerCase().includes(query))
        .map((b) => {
          const id = b.id,
            current = a.levels[id],
            target = a.targets[id],
            cap = b.rows.length;
          return `<button class="district-tile" data-place="${id}" data-area="${b.group}" data-symbol="${b.icon}" aria-label="Open ${b.name}">${skyline(b)}

    <strong>${b.name}</strong>
    <span class="tile-level">Lv. ${current}${target ? ' → Lv. ' + target : current === cap ? ' · ' + (cap === 25 ? 'Guide end' : 'Max') : ' / ' + cap}${icon('right')}</span>
    <span class="tile-rail"><i style="width:${(100 * current) / cap}%"></i>${target ? `<b style="left:${(100 * target) / cap}%"></b>` : ''}</span></button>`;
        })
        .join('') || '<p class="empty">No buildings match this search.</p>';
  }
  search.oninput = paint;
  grid.onclick = (e) => {
    const btn = e.target.closest('[data-place]');
    if (!btn) return;
    a.id = btn.dataset.place;
    changed();
    showJourney();
    window.scrollTo(0, 0);
  };
  paint();
}
function targetBill(b, current, target, steps) {
  const { cost, incomplete, seconds, timed } = journeySummary(steps);
  const durationText = [
    Math.floor(seconds / 86400),
    Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((n, i) => (n ? n + ['d', 'h', 'm', 's'][i] : ''))
    .filter(Boolean)
    .join(' ');
  return `<aside class="target-bill"><span class="kicker">Target summary</span><h2>Lv. ${current} → ${target}</h2>
 <small>${steps.length} upgrade${steps.length === 1 ? '' : 's'} · ${b.name} only</small>
 <div class="folio-cost">${materialList(cost)}</div>
 ${incomplete.length ? `<p class="missing">Incomplete costs at level${incomplete.length > 1 ? 's' : ''} ${incomplete.join(', ')}. Only reported materials are included.</p>` : ''}
 ${timed ? `<div class="total-clock">${icon('clock')} <b>${durationText}</b> ${timed === steps.length ? 'estimated' : 'for ' + timed + ' of ' + steps.length + ' steps'}</div>` : ''}
 ${b.id === 'castle' ? '<small>Related building upgrades are separate.</small>' : ''}</aside>`;
}
function showJourney() {
  const a = plan.atlas,
    b = atlas[a.id],
    p = plan.construction,
    cap = b.rows.length;
  const field = (k, label, min, max, val) =>
    `<div class="level-control"><label for="build-${k}">${label}</label><div><button data-adjust="${k}" data-delta="-1" aria-label="Decrease ${label.toLowerCase()}">−</button><input type="number" inputmode="numeric" min="${min}" max="${max}" id="build-${k}" value="${val}"><button data-adjust="${k}" data-delta="1" aria-label="Increase ${label.toLowerCase()}">+</button></div></div>`;
  work.innerHTML = `<div class="journey-wrap">
 <div class="build-links"><button class="why" id="all-places">${icon('left')} All buildings</button><button class="why" id="reset-place">Reset</button></div>
 <header class="build-cover"><div><h1>${b.name}</h1></div>${skyline(b)}</header>
 <section class="route-setup">
 ${field('from', 'Current level', startLevel(b), cap, a.levels[a.id])}
 <div class="target-choice"><button id="set-goal">${icon('plus')} Set target</button><div id="choose-goal">${field('to', 'Target level', 1, cap, a.targets[a.id] || cap)}<button id="clear-goal" title="Show all remaining upgrades" aria-label="Clear target">${icon('close')}</button></div></div>
 <span class="level-limit">${cap === 25 ? 'Guide ends at' : 'Max level'} ${cap}</span></section>
 ${b.group === 'Eden' ? `<details class="discount-field"><summary>Material discount</summary>${a.id.startsWith('camp') ? `<label><input type="checkbox" id="camp-discount" ${p.campDiscount ? 'checked' : ''}>40% off levels 16–20</label>` : `<label>Reduction (%)<input type="number" inputmode="numeric" id="discount" min="0" max="56" value="${p.reduction}"></label>`}</details>` : ''}
 <div class="step-notice" hidden><span role="status"></span><button class="why" id="undo-step">Undo</button></div>
 <div id="path-output" aria-live="polite"></div></div>`;
  $('#all-places').onclick = showBuildings;
  $('#reset-place').onclick = () => {
    const level = startLevel(b);
    if (a.levels[a.id] === level && !a.targets[a.id]) return;
    previous = { level: a.levels[a.id], target: a.targets[a.id], reset: true };
    a.levels[a.id] = level;
    delete a.targets[a.id];
    changed();
    paint();
  };
  const from = $('#build-from'),
    to = $('#build-to');
  let previous = null;
  const notice = $('.step-notice');
  function update(el, value, completed = false) {
    previous = completed ? { level: a.levels[a.id], target: a.targets[a.id] } : null;
    if (el === from) {
      a.levels[a.id] = value;
      if (value >= a.targets[a.id]) delete a.targets[a.id];
    } else a.targets[a.id] = value;
    changed();
    paint();
  }
  function paint() {
    const current = a.levels[a.id],
      target = a.targets[a.id],
      done = current === cap;
    notice.hidden = !previous;
    $('span', notice).textContent = previous
      ? previous.reset
        ? 'Reset to level ' + current
        : previous.target === current
          ? 'Target reached'
          : 'Level ' + current + ' complete'
      : '';
    to.min = Math.min(cap, current + 1);
    if (document.activeElement !== from) from.value = current;
    if (document.activeElement !== to) to.value = target ?? Math.min(cap, current + 1);
    $('#set-goal').hidden = !!target || done;
    $('#choose-goal').hidden = !target;
    for (const btn of work.querySelectorAll('[data-adjust]')) {
      const el = btn.dataset.adjust === 'from' ? from : to;
      btn.disabled = btn.dataset.delta === '1' ? +el.value >= +el.max : +el.value <= +el.min;
    }
    const steps = journey(a, p);
    $('#reset-place').disabled = current === startLevel(b) && !target;
    $('#path-output').classList.toggle('with-target', !!target);
    $('#path-output').innerHTML = done
      ? `<div class="end-step">${icon('check')}<h2>${cap === 25 ? 'End of the guide' : 'Maximum level reached'}</h2><p>${cap === 25 ? 'Later requirements appear under Castle where documented.' : 'There are no further upgrades for this building.'}</p></div>`
      : `${target ? targetBill(b, current, target, steps) : ''}<section class="path-list multi">
   <div class="path-caption"><h2>Upgrade journey</h2><small>${steps.length} step${steps.length === 1 ? '' : 's'}</small></div>
   ${steps
     .map(
       (r, i) => `<details name="upgrade-step" class="path-step" ${i === 0 ? 'open' : ''}>
     <summary><span class="level-node">${r.level}</span><span><strong>${i ? 'Level ' + r.level : 'Next upgrade · Level ' + r.level}</strong><small>${levelBenefit(b, r)}</small></span>${icon('right')}</summary>
     <div class="path-body">${levelPage(b, r)}
     ${!i ? `<button class="reached" data-reached="${r.level}">${icon('check')} Mark level ${r.level} complete</button>` : ''}</div>
   </details>`,
     )
     .join('')}</section>`;
  }
  for (const el of [from, to]) {
    el.oninput = () => {
      if (el.value !== '' && el.validity.valid) update(el, +el.value);
    };
    el.onblur = () => {
      el.value = el === from ? a.levels[a.id] : (a.targets[a.id] ?? Math.min(cap, a.levels[a.id] + 1));
    };
  }
  $('.route-setup').onclick = (e) => {
    const btn = e.target.closest('[data-adjust]');
    if (!btn) return;
    const el = btn.dataset.adjust === 'from' ? from : to;
    update(el, Math.max(+el.min, Math.min(+el.max, +el.value + Number(btn.dataset.delta))));
  };
  $('#set-goal').onclick = () => {
    update(to, Math.min(cap, a.levels[a.id] + 3));
    to.focus();
    to.select();
  };
  $('#undo-step').onclick = () => {
    if (!previous) return;
    if (previous.target) a.targets[a.id] = previous.target;
    else delete a.targets[a.id];
    update(from, previous.level);
  };
  $('#clear-goal').onclick = () => {
    previous = null;
    delete a.targets[a.id];
    changed();
    paint();
  };
  $('#path-output').onclick = (e) => {
    const btn = e.target.closest('[data-reached]');
    if (btn) {
      update(from, +btn.dataset.reached, true);
      notice.scrollIntoView({ block: 'nearest' });
    }
  };
  const discount = $('#discount') || $('#camp-discount');
  if (discount)
    discount.onchange = () => {
      if (discount.type === 'number') {
        p.reduction = Math.min(56, Math.max(0, Math.trunc(+discount.value || 0)));
        discount.value = p.reduction;
      } else p.campDiscount = discount.checked;
      changed();
      paint();
    };
  paint();
}
function heroBadge(id) {
  const p = stats(id);
  const full = maxed(p);
  return `<span class="hero-level ${full ? 'complete' : ''}">${full ? 'Maxed' : `Lv. ${p.level}`}</span>`;
}
function priorityButton(id, tiny = false) {
  const first = plan.priority === id;
  const label = first ? 'First for EXP' : 'Prioritize EXP';
  return `<button class="${tiny ? 'card-star' : 'edit-star'}" data-first="${id}" aria-pressed="${first}" title="${label}" aria-label="${label} · ${esc(heroes.get(id).name)}">${icon('star')}${tiny ? '' : label}</button>`;
}
function firstForExp(id) {
  const p = stats(id);
  if (maxed(p)) return;
  const first = plan.priority === id;
  plan.priority = first ? null : id;
  if (!first) {
    plan.selected = [...new Set([id, ...plan.selected.filter((x) => x !== 'any')])];
    if (p.target <= p.level) p.target = 50;
    if (tab === 'roster' && !plan.owned.includes(id)) {
      plan.owned.push(id);
      picks = {};
      drawCombos();
    }
  }
  changed();
  if (tab === 'exp') return showExp();
  drawCards();
  if (modal.open && $('#edit-priority')) $('#edit-priority').innerHTML = priorityButton(id);
  if (modal.open && $('#hero-state')) {
    $('#hero-state').innerHTML = rosterButton(id);
    $('#edit-hint').textContent = session
      ? 'Changes save to your profile.'
      : 'Guest changes last until you reload.';
  }
  toast(first ? 'EXP priority cleared' : heroes.get(id).name + ' will use EXP first');
}
function rosterButton(id) {
  const owned = plan.owned.includes(id);
  return `<button class="${owned ? '' : 'primary'}" data-own="${id}">${icon(owned ? 'check' : 'plus')} ${owned ? 'Remove from roster' : 'Add to roster'}</button>`;
}
function mountHero(h, has, candidates) {
  const p = stats(h.id),
    panel = $('#hero-progress');
  $('#hero-state').innerHTML = rosterButton(h.id);
  const input = (name, label, val, min, max) =>
    `<label>${label}<input data-edit="${name}" value="${val}" inputmode="numeric" type="number" min="${min}" max="${max}"></label>`;
  let previous = null;
  panel.innerHTML = `<div class="profile-meter"><strong id="mastery"></strong><button class="why" id="max-hero">Max hero</button></div>
 <div class="hero-values">${input('level', 'Hero level', p.level, 1, 50)}${input('progress', 'EXP into level', p.progress, 0, (XP[p.level + 1] || 1) - 1)}</div>
 <div class="skill-editor"><div class="between"><h3>Skills</h3><small>0 = locked · 10 = max</small></div>
 ${h.kind ? input('count', 'Number of skills', p.count, 1, 8) : ''}
 <div class="skill-boxes">${p.skills.map((v, i) => input(i, i === 5 && !h.kind ? 'Awaken' : 'Skill ' + (i + 1), v, i ? 0 : 1, 10)).join('')}</div>
 <small id="gate-note"></small></div>
 <div class="hero-tools"><span id="edit-priority"></span><button data-plan="exp" data-id="${h.id}">${h.kind ? 'Plan EXP' : 'EXP &amp; medals'}</button></div>
 <small id="edit-hint"></small>`;
  const redraw = () => {
    const count = p.skills.slice(0, p.count).filter((x) => x === 10).length;
    const full = p.level === 50 && count === p.count;
    $('#mastery').textContent = full
      ? 'Fully maxed'
      : `Lv. ${p.level} / 50 · ${count}/${p.count} skills maxed`;
    $('#max-hero').textContent = previous ? 'Undo max' : full ? 'Maxed' : 'Max hero';
    $('#max-hero').disabled = full && !previous;
    const exp = $('[data-edit="progress"]');
    exp.max = (XP[p.level + 1] || 1) - 1;
    exp.disabled = p.level === 50;
    panel.querySelectorAll('[data-edit]').forEach((el) => {
      const k = el.dataset.edit,
        skill = Number.isInteger(+k);
      if (document.activeElement !== el) el.value = skill ? p.skills[+k] : p[k];
      if (skill) {
        el.parentElement.hidden = +k >= p.count;
        el.classList.toggle('skill-full', p.skills[+k] === 10);
      }
    });
    $('#gate-note').textContent =
      !h.kind && p.skills.some((x, i) => x && gates[i] > p.level)
        ? 'Some skills unlock above this level. Check your hero level.'
        : '';
    $('#edit-priority').innerHTML = !full ? priorityButton(h.id) : '';
    $('#edit-priority').hidden = full;
    $('#edit-hint').textContent = has
      ? session
        ? 'Changes save to your profile.'
        : 'Guest changes last until you reload.'
      : 'Editing progress adds this hero to your roster.';
  };
  const commit = () => {
    if (!plan.owned.includes(h.id)) {
      plan.owned.push(h.id);
      $('#hero-state').innerHTML = rosterButton(h.id);
    }
    has = true;
    picks = {};
    idealTeams = false;
    drawCombos();
    changed();
    drawCards();
    redraw();
  };
  panel.oninput = (e) => {
    const el = e.target,
      k = el.dataset.edit;
    if (!k || !el.value || !el.validity.valid) return;
    const v = Number(el.value);
    previous = null;
    if (k === 'level') {
      if (v !== p.level) p.progress = 0;
      p.level = v;
      p.target = Math.max(p.target, v);
    } else if (k === 'progress') p.progress = v;
    else if (k === 'count') p.count = v;
    else p.skills[+k] = v;
    commit();
  };

  panel.addEventListener('focusout', (e) => {
    const el = e.target,
      k = el.dataset.edit;
    if (k && (!el.value || !el.validity.valid)) el.value = Number.isInteger(+k) ? p.skills[+k] : p[k];
  });
  $('#max-hero').onclick = () => {
    if (previous) {
      Object.assign(p, previous);
      previous = null;
    } else {
      previous = structuredClone(p);
      p.level = p.target = 50;
      p.progress = 0;
      p.skills.fill(10, 0, p.count);
    }
    commit();
  };
  modal.querySelectorAll('[data-page]').forEach(
    (btn) =>
      (btn.onclick = () => {
        panel.hidden = btn.dataset.page !== 'progress';
        $('#hero-fit').hidden = !panel.hidden;
        if (panel.hidden) {
          const html = candidates();
          $('#hero-partners').innerHTML = html
            ? `<div class="companions"><h2>Where to play</h2>${html}</div>`
            : '';
        }
        modal
          .querySelectorAll('[data-page]')
          .forEach((x) => x.setAttribute('aria-pressed', String(x === btn)));
      }),
  );
  redraw();
}

function companyReport() {
  return heroRequirements(
    queue().map((id) => ({ hero: heroes.get(id), profile: stats(id) })),
    plan.medals,
    plan.copies,
    trial ?? tally(expBag()),
  );
}
function showCompany() {
  const panel = $('#company'),
    { totals, rows, estimated, unsupported } = companyReport();
  const many = rows.length > 1;
  const metric = (label, val, symbol) =>
    `<div class="company-total">${icon(symbol)}<div><small>${label}</small><b>${fmt(val.cost)}</b><span class="${val.missing ? '' : 'enough'}">${val.missing ? fmt(val.missing) + ' short' : 'Covered'}</span></div></div>`;
  const tracked = rows.filter((r) => r.medals);
  const missingCount = tracked.filter((r) => r.missing).length;
  const opened = $('details', panel)?.open ?? (many && tracked.length <= 4);
  const pos = $('.copy-list', panel)?.scrollTop || 0;
  panel.hidden = !many;
  if (!many) {
    panel.replaceChildren();
    const balance = $('#single-stock');
    if (balance && tracked.length) {
      const r = tracked[0];
      balance.innerHTML = `<span ${totals.wisdom.have || r.owned ? '' : 'hidden'}>${totals.wisdom.missing ? fmt(totals.wisdom.missing) + ' wisdom left to collect' : 'Wisdom covered'} · ${r.missing ? r.missing + (r.missing === 1 ? ' copy needed' : ' copies needed') : 'Copies covered'}</span><button class="why" data-inventory-edit="yes">Edit inventory ${icon('right')}</button>`;
    }
    return;
  }
  panel.innerHTML = `<div class="company-band">
 <div class="company-label"><span class="kicker">Team total</span><strong>${rows.length} heroes</strong></div>
 ${many ? metric(trial === null ? 'EXP to targets' : 'EXP · trial budget', totals.exp, 'chart') : ''}
 ${tracked.length ? metric(estimated ? 'Est. wisdom to max' : 'Wisdom to max', totals.wisdom, 'medal') : ''}
 ${tracked.length ? `<button data-inventory-edit="yes">${icon('plus')} Enter inventory</button>` : ''}
 </div>
 ${
   tracked.length
     ? `<details ${opened ? 'open' : ''}><summary>Copies by hero <span>${missingCount ? missingCount + (missingCount === 1 ? ' hero short' : ' heroes short') : 'All covered'}</span>${icon('right')}</summary>
 <div class="copy-list">${tracked.map((r) => `<button data-focus="${r.id}"><span>${portrait(heroes.get(r.id), 'tiny')}${esc(heroes.get(r.id).name)}</span><span>${fmt(r.owned)} / ${r.medals.duplicate} ${r.medals.duplicate === 1 ? 'copy' : 'copies'}</span><b class="${r.missing ? '' : 'enough'}">${r.missing ? r.missing + ' short' : 'Covered'}</b></button>`).join('')}</div></details>`
     : ''
 }
 ${unsupported && many ? `<small class="company-note">EXP only for ${unsupported} hero${unsupported === 1 ? '' : 'es'} without medal data.</small>` : ''}`;
  if ($('.copy-list', panel)) $('.copy-list', panel).scrollTop = pos;
}
function stockDialog() {
  const { totals, rows } = companyReport();
  const stockRow = (key, title, required, owned, isCopy) =>
    `<label class="stock-row"><span>${esc(title)}</span><b>${fmt(required)}</b><input type="number" inputmode="numeric" min="0" max="${isCopy ? 99999 : 999999999}" aria-label="${esc(title)} ${isCopy ? 'copies' : 'medals'} owned" data-kind="${isCopy ? 'copies' : 'medals'}" data-stock="${key}" value="${owned || ''}" placeholder="0"><output></output></label>`;
  const head = (title) =>
    `<div class="stock-head"><span>${title}</span><span>Need</span><span>Have</span><span>Short</span></div>`;
  openDialog(
    'Medals & copies',
    `<div class="stock-sheet"><p class="sub">Enter unspent medals once for the whole team. Count only spare copies of each hero.</p>
 ${head('Medals')}${Object.entries(medalNames)
   .map(([key, title]) => stockRow(key, title, totals[key].cost, totals[key].have, false))
   .join('')}
 ${head('Copies')}${rows
   .filter((r) => r.medals)
   .map((r) => stockRow(r.id, heroes.get(r.id).name, r.medals.duplicate, r.owned, true))
   .join('')}
 <button class="primary full" data-action="close">Done</button></div>`,
  );
  const needs = Object.fromEntries(rows.filter((r) => r.medals).map((r) => [r.id, r.medals.duplicate]));
  for (const input of modal.querySelectorAll('[data-stock]')) {
    const { kind, stock: key } = input.dataset;
    const cost = kind === 'copies' ? needs[key] : totals[key].cost;
    const update = () => {
      const missing = Math.max(0, cost - (plan[kind][key] || 0));
      const out = $('output', input.parentElement);
      out.textContent = fmt(missing);
      out.classList.toggle('enough', !missing);
    };
    input.oninput = () => {
      if (!input.validity.valid) return;
      plan[kind][key] = Number(input.value);
      update();
      changed();
      showCompany();
    };
    input.onblur = () => {
      input.value = plan[kind][key] || '';
    };
    update();
  }
}
