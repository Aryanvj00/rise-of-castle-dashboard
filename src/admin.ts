import { overview, type Member } from './users.js';
const escape = (value: string) =>
  value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const count = (n: number) => n.toLocaleString('en-US');
// Only a guarded, minimal HTML view. No member identifiers or private records.
export async function adminPanel(actor: Member) {
  const { users, today, total } = await overview(actor);
  return `<div class="admin-heading"><h1>Administration</h1><button id="add-user" class="primary">Add user</button></div>
 <dl class="site-counts">
 <div><dt>Page views</dt><dd>${count(total)}</dd></div>
 <div><dt>Today · UTC</dt><dd>${count(today)}</dd></div>
 <div><dt>Users</dt><dd>${count(users.length)}</dd></div>
 </dl>
 <p class="admin-note">Page views include reloads since tracking began.</p>
 <table><caption>Users</caption><thead><tr><th scope="col">Name</th><th scope="col">Role</th><th scope="col">Sign-ins</th></tr></thead>
 <tbody>${users.map((u) => `<tr><th scope="row">${escape(u.name)}</th><td>${u.admin ? 'Admin' : 'Member'}</td><td>${count(u.visits)}</td></tr>`).join('')}</tbody></table>`;
}
