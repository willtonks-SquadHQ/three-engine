// The studio page: every library shape that needs no asset, in one page, picked from a list.
import { Viewer, bindButtons } from './viewer.js';

export function runStudio(builds) {
  const data = JSON.parse(document.getElementById('studio-data').textContent);
  const byId = Object.fromEntries(data.map((d) => [d.id, d]));
  const list = document.querySelector('[data-list]');
  const search = document.querySelector('[data-search]');
  const card = { name: document.querySelector('[data-name]'), shelf: document.querySelector('[data-shelf]'),
    about: document.querySelector('[data-about]'), source: document.querySelector('[data-source]') };
  const viewer = new Viewer(document.querySelector('[data-three-scene]'));
  bindButtons(viewer);

  let shelf = '';
  list.innerHTML = data.map((d) => {
    const head = d.shelf !== shelf ? '<li class="group" role="presentation">' + esc((shelf = d.shelf)) + '</li>' : '';
    return head + '<li><button type="button" data-id="' + esc(d.id) + '">' + esc(d.name) + '</button></li>';
  }).join('');

  let busy = Promise.resolve();
  function pick(id) {
    const d = byId[id] || data[0];
    list.querySelectorAll('button').forEach((b) => b.setAttribute('aria-current', String(b.dataset.id === d.id)));
    card.name.textContent = d.name;
    card.shelf.textContent = d.shelf;
    card.about.textContent = d.about;
    card.source.textContent = d.source;
    if (location.hash.slice(1) !== d.id) history.replaceState(null, '', '#' + d.id);
    busy = busy.then(() => viewer.show(builds[d.id], d.options)).catch((err) => { card.about.textContent = 'This shape did not load: ' + err.message; });
  }
  list.addEventListener('click', (e) => { const b = e.target.closest('button[data-id]'); if (b) pick(b.dataset.id); });
  list.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const buttons = [...list.querySelectorAll('li:not([hidden]) button')];
    const i = buttons.indexOf(document.activeElement);
    const next = buttons[Math.max(0, Math.min(buttons.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))];
    if (next) { e.preventDefault(); next.focus(); pick(next.dataset.id); }
  });
  search.addEventListener('input', () => {
    const q = search.value.trim().toLowerCase();
    list.querySelectorAll('button[data-id]').forEach((b) => {
      const d = byId[b.dataset.id];
      b.parentElement.hidden = q && !(d.name + ' ' + d.tags.join(' ') + ' ' + d.shelf).toLowerCase().includes(q);
    });
  });
  window.addEventListener('hashchange', () => { if (byId[location.hash.slice(1)]) pick(location.hash.slice(1)); });
  pick(location.hash.slice(1));
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
