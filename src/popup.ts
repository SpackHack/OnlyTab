import browser from "webextension-polyfill";
import {
  getDomains,
  getStats,
  getTimeWindows,
  setDomains,
  setTimeWindows,
  Stats,
  TimeWindows,
} from "./storage";
import { TimeWindow } from "./time";

function $(id: string){ return document.getElementById(id)! as HTMLElement }

async function saveWindow(domain: string, timeWindow: TimeWindow | null) {
  const windows = await getTimeWindows();
  if (timeWindow === null) {
    delete windows[domain];
  } else {
    windows[domain] = timeWindow;
  }
  await setTimeWindows(windows);
}

function makeTimeRow(domain: string, timeWindow: TimeWindow | undefined): HTMLElement {
  const row = document.createElement('div');
  row.className = 'time-row';

  const toggle = document.createElement('input');
  toggle.type = 'checkbox';
  toggle.checked = timeWindow !== undefined;
  toggle.title = 'Enable time restriction';

  const label = document.createElement('label');
  label.appendChild(toggle);
  label.appendChild(document.createTextNode(' Allowed'));

  const from = document.createElement('input');
  from.type = 'time';
  from.value = timeWindow?.from ?? '';
  from.disabled = !toggle.checked;
  from.title = 'Allowed from';

  const dash = document.createElement('span');
  dash.textContent = '–';

  const to = document.createElement('input');
  to.type = 'time';
  to.value = timeWindow?.to ?? '';
  to.disabled = !toggle.checked;
  to.title = 'Allowed until';

  const error = document.createElement('span');
  error.className = 'error';

  async function save() {
    if (!toggle.checked) {
      error.textContent = '';
      await saveWindow(domain, null);
      return;
    }

    if (!from.value || !to.value) {
      // user is still editing
      return;
    }

    if (from.value === to.value) {
      error.textContent = 'From and to must differ';
      return;
    }

    error.textContent = '';
    await saveWindow(domain, { from: from.value, to: to.value });
  }

  toggle.addEventListener('change', () => {
    from.disabled = !toggle.checked;
    to.disabled = !toggle.checked;
    save();
  });
  from.addEventListener('change', save);
  to.addEventListener('change', save);

  row.appendChild(label);
  row.appendChild(from);
  row.appendChild(dash);
  row.appendChild(to);
  row.appendChild(error);

  return row;
}

async function renderList(list: string[], windows: TimeWindows, stats: Stats){
  const ul = $('urlList') as HTMLUListElement;
  ul.innerHTML = '';
  if (list.length === 0){
    const li = document.createElement('li');
    li.textContent = 'No tracked URLs yet';
    ul.appendChild(li);
    return;
  }

  list.forEach((u, i) => {
    const li = document.createElement('li');
    li.className = 'domain-item';

    const row = document.createElement('div');
    row.className = 'domain-row';

    const info = document.createElement('div');
    info.className = 'domain-info';

    const span = document.createElement('span');
    span.textContent = u;
    span.style.wordBreak = 'break-all';

    const count = document.createElement('span');
    count.className = 'blocked-count';
    count.textContent = `${stats.domains.get(u) ?? 0}× blocked`;

    info.appendChild(span);
    info.appendChild(count);

    const btns = document.createElement('div');

    function makeBinButton(domain: string, container: HTMLElement) {
      const btn = document.createElement('button');
      btn.className = 'icon-btn';
      btn.title = 'Remove';
      btn.setAttribute('aria-label', 'Remove URL');
      btn.innerHTML = '<svg class="remove-svg" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M6 7h12v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7zm3-4h6l1 1H8l1-1zM9 9v9h2V9H9zm4 0v9h2V9h-2z"/></svg>';
      btn.addEventListener('click', () => {
        // replace with confirm/cancel
        container.innerHTML = '';

        const cancel = document.createElement('button');
        cancel.className = 'icon-btn';
        cancel.title = 'Cancel';
        cancel.innerHTML = '<svg class="remove-svg" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M18.3 5.71a1 1 0 0 0-1.41 0L12 10.59 7.11 5.7A1 1 0 0 0 5.7 7.11L10.59 12l-4.9 4.89a1 1 0 1 0 1.41 1.41L12 13.41l4.89 4.9a1 1 0 0 0 1.41-1.41L13.41 12l4.9-4.89a1 1 0 0 0 0-1.4z"/></svg>';
        cancel.addEventListener('click', () => {
          container.innerHTML = '';
          container.appendChild(makeBinButton(domain, container));
        });

        const confirm = document.createElement('button');
        confirm.className = 'icon-btn';
        confirm.title = 'Confirm';
        confirm.innerHTML = '<svg class="remove-svg" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>';
        confirm.addEventListener('click', async () => {
          const domains = await getDomains();
          await setDomains(domains.filter(d => d !== domain));
          await saveWindow(domain, null);
          await updateAll();
        });

        container.appendChild(cancel);
        container.appendChild(confirm);
      });
      return btn;
    }

    btns.appendChild(makeBinButton(u, btns));
    row.appendChild(info);
    row.appendChild(btns);

    li.appendChild(row);
    li.appendChild(makeTimeRow(u, windows[u]));
    ul.appendChild(li);
  });
}

async function updateAll(){
  const list = await getDomains();
  const windows = await getTimeWindows();
  const stats = await getStats();
  await renderList(list, windows, stats);
}

async function add(){
  const input = $('input') as HTMLInputElement;
  const err = $('error');
  const raw = input.value.trim();
  if (!raw) return;

  // validate and extract hostname
  let hostname: string | null = null;
  try{
    let url: URL;
    try{ url = new URL(raw); }
    catch(_){ url = new URL('http://' + raw); }
    hostname = url.hostname;
  }catch(e){ hostname = null; }

  if (!hostname){
    err.textContent = 'Please enter a valid URL or domain';
    return;
  }

  // normalize: strip leading www.
  if (hostname.startsWith('www.')) hostname = hostname.slice(4);

  const domains = await getDomains();
  if (!domains.includes(hostname)){
    domains.push(hostname);
    await setDomains(domains);
    input.value = '';
    err.textContent = '';
    await updateAll();
  } else {
    err.textContent = 'Domain already tracked';
  }
}

// wire up
document.addEventListener('DOMContentLoaded', () => {
  const addBtn = $('add');
  const inputEl = $('input') as HTMLInputElement;
  const err = $('error');

  addBtn.addEventListener('click', add);

  inputEl.addEventListener('input', () => { err.textContent = ''; });

  // listen for storage changes
  browser.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes['domains'] || changes['stats'] || changes['timeWindows']) updateAll();
  });

  updateAll().catch(e => console.error(e));
});
