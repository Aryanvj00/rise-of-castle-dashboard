// Mounted only after authentication. Destroying the view cancels polling.
export function mountRewards(host, request, notify) {
  host.innerHTML = `<div class="reward-wrap">
  <header>
    <div>
      <h1>Daily rewards</h1>
      <div class="sub">Resets at midnight UTC−2</div>
    </div>
    <div class="spacer"></div>
    <button id="add-btn">+ Add account</button>
    <button id="claim-all-btn" disabled class="primary">Claim all now</button>
  </header>

  <section class="stats">
    <div class="stat"><div class="label">Accounts</div><div class="value" id="st-accounts">–</div><div class="hint" id="st-enabled"></div></div>
    <div class="stat"><div class="label">Claimed today</div><div class="value" id="st-today">–</div></div>
    <div class="stat"><div class="label">Total points</div><div class="value" id="st-points">–</div></div>
    <div class="stat"><div class="label">Next auto-claim</div><div class="value" id="st-next" style="font-size:17px">–</div><div class="hint" id="st-next-hint"></div></div>
  </section>

  <section class="panel" id="progress-panel" hidden>
    <div class="progress">
      <div class="row"><span class="spinner" style="color:var(--accent)"></span><strong id="progress-title">Claiming…</strong><span class="spacer"></span><span class="sub" id="progress-count"></span></div>
      <div class="bar"><div id="progress-bar" style="width:0%"></div></div>
    </div>
  </section>

  <section class="panel">
    <div class="panel-head"><h2>Accounts</h2></div>
    <div class="table-scroll">
      <table>
        <thead><tr><th>Account</th><th>Today</th><th>Points</th><th>Last run</th><th>Auto</th><th></th></tr></thead>
        <tbody id="accounts"></tbody>
      </table>
    </div>
    <div class="empty" id="accounts-empty" hidden>Add a game account to start claiming rewards.</div>
  </section>

  <section class="panel" id="recent-panel" hidden>
    <div class="panel-head"><h2>Recent runs</h2></div>
    <div id="runs"></div>

  </section>
</div>

<dialog id="account-dialog">
  <form method="dialog" id="account-form">
    <h3 id="account-title">Add account</h3>
    <label class="field">Player ID
      <input type="text" name="id" required autocomplete="off" spellcheck="false" placeholder="e.g. RX6BBA53" pattern="[A-Za-z0-9]{4,24}">
    </label>
    <label class="field">Store password
      <input type="password" name="pswd" autocomplete="new-password">
    </label>
    <label class="field">Label (optional)
      <input type="text" name="label" maxlength="60" placeholder="e.g. Main, Farm 1">
    </label>
    <label class="row"><span class="switch"><input type="checkbox" name="enabled" checked><span></span></span> Include in daily auto-claim</label>
    <div class="form-error" id="account-error"></div>
    <div class="form-actions">
      <button type="button" data-close>Cancel</button>
      <button type="submit" class="primary">Save</button>
    </div>
  </form>
</dialog>

<dialog id="delete-dialog">
  <form method="dialog" id="delete-form">
    <h3>Delete account?</h3>
    <div id="delete-text"></div>
    <div class="form-actions">
      <button type="button" data-close>Cancel</button>
      <button type="submit" class="primary" style="background:var(--err);border-color:var(--err)">Delete</button>
    </div>
  </form>
</dialog>

`;
  const api = (...args) => {
    if (stopped) throw new Error('Session ended');
    return request(...args);
  };
  const toast = (msg) => {
    if (!stopped) notify(msg);
  };

  const $ = (sel) => host.querySelector(sel);
  const state = { accounts: [], status: null, runs: [], editing: null, deleting: null };

  // ---------- helpers ----------
  const esc = (s) =>
    String(s ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  // The store's day runs on UTC-2.
  const storeDay = (t) => new Date(new Date(t).getTime() - 2 * 3600e3).toISOString().slice(0, 10);
  const isToday = (t) => t && storeDay(t) === storeDay(Date.now());
  function ago(t) {
    const s = Math.round((Date.now() - new Date(t)) / 1000);
    if (s < 60) return 'just now';
    if (s < 3600) return `${Math.floor(s / 60)} min ago`;
    if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
    return `${Math.floor(s / 86400)} d ago`;
  }
  const fmtTime = (t) =>
    new Date(t).toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' });
  const TASK_NAMES = { Checkin: 'Check-in', Browse: 'Browse', Buy: 'Purchase', TotalRecharge: 'Top-up' };

  // ---------- render ----------
  function accountState(a) {
    const run = state.status?.running;
    if (run && run.accountIds.includes(a.id) && !run.results.some((r) => r.id === a.id)) {
      const next = run.accountIds.find((id) => !run.results.some((r) => r.id === id));
      return next === a.id
        ? `<span class="badge b-warn"><span class="spinner"></span>Claiming…</span>`
        : `<span class="badge b-idle">Queued</span>`;
    }
    const l = a.last;
    if (!l) return `<span class="badge b-idle">Not run yet</span>`;
    if (!l.ok) return `<span class="badge b-err">Failed</span>`;
    if (l.calendar === 'ip-limit' && isToday(l.at)) return `<span class="badge b-err">IP limit</span>`;
    if (l.pending && isToday(l.at)) return `<span class="badge b-warn">Pending</span>`;
    if (isToday(l.at)) return `<span class="badge b-ok">✓ Claimed</span>`;
    return `<span class="badge b-warn">Due</span>`;
  }

  function lastDetail(l) {
    if (!l) return '<span class="sub">—</span>';
    if (!l.ok) return `<div>${esc(ago(l.at))}</div><div class="detail err">${esc(l.error)}</div>`;
    const parts = [];
    const day = l.calendarDay ? ` (day ${l.calendarDay.claimed}/${l.calendarDay.total})` : '';
    const cal =
      {
        claimed: 'Calendar ✓',
        'not-open-yet': 'Calendar not open yet',
        'ip-limit': 'Calendar refused: IP daily sign-in limit',
      }[l.calendar] || 'Calendar (already)';
    parts.push(cal + day);
    const r = state.status?.retry;
    if (r && r.ids.includes(l.id))
      parts.push(
        `retry ${r.attempt}/${r.max} at ${new Date(r.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      );
    for (const t of l.claimedTasks) parts.push(`${TASK_NAMES[t.task] || t.task} +${t.points}`);
    if (l.browse === 'visited-but-not-completed') parts.push('browse not counted');
    return `<div>${esc(ago(l.at))}</div><div class="detail">${esc(parts.join(' · '))}</div>`;
  }

  function renderAccounts() {
    const running = !!state.status?.running;
    const rows = state.accounts
      .map(
        (a) => `
    <tr class="${a.enabled ? '' : 'disabled'}" data-id="${esc(a.id)}">
      <td><div class="id">${esc(a.id)}</div><div class="name">${esc([a.label, a.last?.nickname].filter(Boolean).join(' · ') || '—')}</div></td>
      <td>${accountState(a)}</td>
      <td class="num">${esc(a.last?.balance ?? '—')}</td>
      <td>${lastDetail(a.last)}</td>
      <td><label class="switch" title="Include in daily auto-claim"><input type="checkbox" aria-label="Auto-claim for ${esc(a.id)}" data-action="toggle" ${a.enabled ? 'checked' : ''}><span></span></label></td>
      <td><div class="actions">
        <button class="small" data-action="claim" ${running ? 'disabled' : ''}>Claim</button>
        <button class="small" data-action="edit">Edit</button>
        <button class="small danger" data-action="delete" aria-label="Delete ${esc(a.id)}">✕</button>
      </div></td>
    </tr>`,
      )
      .join('');
    $('#accounts').innerHTML = rows;
    $('#accounts-empty').hidden = state.accounts.length > 0;
    $('.stats').hidden = !state.accounts.length;
    $('#accounts').closest('.table-scroll').hidden = !state.accounts.length;
    $('#claim-all-btn').hidden = !state.accounts.length;

    const enabled = state.accounts.filter((a) => a.enabled).length;
    $('#st-accounts').textContent = state.accounts.length;
    $('#st-enabled').textContent = `${enabled} in auto-claim`;
    $('#st-today').textContent =
      `${state.accounts.filter((a) => a.last?.ok && !a.last.pending && a.last.calendar !== 'ip-limit' && isToday(a.last.at)).length} / ${state.accounts.length}`;
    $('#st-points').textContent = state.accounts.reduce((sum, a) => sum + (a.last?.balance ?? 0), 0);
  }

  function renderStatus() {
    const s = state.status;
    const run = s?.running;
    $('#claim-all-btn').disabled = !!run || !state.accounts.some((a) => a.enabled);
    $('#progress-panel').hidden = !run;
    if (run) {
      const done = run.results.length;
      $('#progress-title').textContent = `Claiming ${run.trigger === 'cron' ? '(scheduled)' : ''}…`;
      $('#progress-count').textContent = `${done} / ${run.total} accounts`;
      $('#progress-bar').style.width = `${(done / run.total) * 100}%`;
    }
    if (s?.cron?.nextRun) {
      $('#st-next').textContent = fmtTime(s.cron.nextRun);
      $('#st-next-hint').textContent =
        `cron "${s.cron.schedule}" · ${s.cron.timezone === 'Etc/GMT+2' ? 'UTC-2' : s.cron.timezone}`;
    } else {
      $('#st-next').textContent = 'Off';
      $('#st-next-hint').textContent = '';
    }
  }

  function renderRuns() {
    $('#runs').innerHTML = state.runs
      .slice(0, 15)
      .map((run) => {
        const ok = run.results.filter((r) => r.ok).length;
        const badge = run.error ? 'b-err' : ok === run.total ? 'b-ok' : ok === 0 ? 'b-err' : 'b-warn';
        const lines = run.results
          .map((r) =>
            r.ok
              ? `<div>✓ ${esc(r.id)} · calendar ${esc(r.calendar)} · ${esc(r.claimedTasks.map((t) => `${TASK_NAMES[t.task] || t.task} +${t.points}`).join(', ') || 'no points ready')} · balance ${esc(r.balance)}</div>`
              : `<div style="color:var(--err)">✗ ${esc(r.id)} · ${esc(r.error)}</div>`,
          )
          .join('');
        return `<details class="run"><summary>
        <span class="badge ${badge}">${ok}/${run.total} ok</span>
        <span>${esc(new Date(run.startedAt).toLocaleString())}</span>
        <span class="sub">${esc(run.trigger)}</span>
      </summary><div class="run-lines">${lines || ''}${run.error ? `<div style="color:var(--err)">Run error: ${esc(run.error)}</div>` : ''}</div></details>`;
      })
      .join('');
    $('#recent-panel').hidden = !state.runs.length;
  }

  // ---------- data loading ----------
  let pollTimer,
    stopped = false,
    refreshing = 0;
  async function refresh() {
    if (stopped) return;
    const ticket = ++refreshing;
    clearTimeout(pollTimer);
    try {
      const [accounts, status, runs] = await Promise.all([
        api('GET', '/api/accounts'),
        api('GET', '/api/status'),
        api('GET', '/api/history'),
      ]);
      if (stopped || ticket !== refreshing) return;
      const wasRunning = !!state.status?.running;
      Object.assign(state, { accounts, status, runs });
      renderAccounts();
      renderStatus();
      renderRuns();
      if (wasRunning && !status.running && runs[0]) {
        const ok = runs[0].results.filter((r) => r.ok).length;
        toast(`Run finished: ${ok}/${runs[0].total} accounts succeeded`);
      }
      pollTimer = setTimeout(refresh, status.running ? 2000 : 30000);
    } catch (err) {
      if (stopped || ticket !== refreshing) return;
      toast(err.message);
      pollTimer = setTimeout(refresh, 10000);
    }
  }

  async function claim(ids) {
    try {
      await api('POST', '/api/claim', ids ? { ids } : {});
      toast(ids ? `Claiming ${ids[0]}…` : 'Claiming all enabled accounts…');
    } catch (err) {
      toast(err.message);
    }
    refresh();
  }

  // ---------- dialogs ----------
  function openAccountDialog(account) {
    state.editing = account || null;
    const f = $('#account-form');
    f.reset();
    $('#account-title').textContent = account ? `Edit ${account.id}` : 'Add account';
    f.elements.namedItem('id').value = account?.id || '';
    f.elements.namedItem('id').readOnly = !!account;
    f.pswd.required = !account;
    f.pswd.placeholder = account ? 'Leave blank to keep current password' : '';
    f.elements.namedItem('label').value = account?.label || '';
    f.enabled.checked = account ? account.enabled : true;
    $('#account-error').textContent = '';
    $('#account-dialog').showModal();
    (account ? f.pswd : f.elements.namedItem('id')).focus();
  }

  $('#account-dialog').addEventListener('close', () => {
    if (!stopped) $('#account-form').pswd.value = '';
  });
  $('#account-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const body = { pswd: f.pswd.value, label: f.elements.namedItem('label').value, enabled: f.enabled.checked };
    try {
      if (state.editing) await api('PUT', `/api/accounts/${encodeURIComponent(state.editing.id)}`, body);
      else await api('POST', '/api/accounts', { id: f.elements.namedItem('id').value, ...body });
      if (stopped) return;
      $('#account-dialog').close();
      f.pswd.value = '';
      toast(
        state.editing ? `Saved ${state.editing.id}` : `Added ${f.elements.namedItem('id').value.toUpperCase()}`,
      );
      refresh();
    } catch (err) {
      if (!stopped) $('#account-error').textContent = err.message;
    }
  });

  $('#delete-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = state.deleting;
    try {
      await api('DELETE', `/api/accounts/${encodeURIComponent(id)}`);
      if (stopped) return;
      $('#delete-dialog').close();
      toast(`Deleted ${id}`);
      refresh();
    } catch (err) {
      toast(err.message);
    }
  });

  host
    .querySelectorAll('[data-close]')
    .forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));

  // ---------- events ----------
  $('#add-btn').addEventListener('click', () => openAccountDialog());
  $('#claim-all-btn').addEventListener('click', () => claim());

  $('#accounts').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn || btn.dataset.action === 'toggle') return;
    const account = state.accounts.find((a) => a.id === btn.closest('tr').dataset.id);
    if (btn.dataset.action === 'claim') claim([account.id]);
    if (btn.dataset.action === 'edit') openAccountDialog(account);
    if (btn.dataset.action === 'delete') {
      state.deleting = account.id;
      $('#delete-text').innerHTML =
        `This removes <strong class="id">${esc(account.id)}</strong> and its saved password from this profile.`;
      $('#delete-dialog').showModal();
    }
  });

  $('#accounts').addEventListener('change', async (e) => {
    if (e.target.dataset.action !== 'toggle') return;
    const id = e.target.closest('tr').dataset.id;
    try {
      await api('PUT', `/api/accounts/${encodeURIComponent(id)}`, { enabled: e.target.checked });
      toast(`${id} ${e.target.checked ? 'included in' : 'excluded from'} auto-claim`);
    } catch (err) {
      toast(err.message);
      e.target.checked = !e.target.checked;
    }
    refresh();
  });

  refresh();
  return () => {
    stopped = true;
    clearTimeout(pollTimer);
    for (const dialog of host.querySelectorAll('dialog[open]')) dialog.close();
    host.replaceChildren();
  };
}
