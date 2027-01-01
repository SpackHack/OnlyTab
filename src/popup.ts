import browser from "webextension-polyfill";
import { getDomains, getStats, setDomains } from "./storage";

function $(id: string){ return document.getElementById(id)! as HTMLElement }

function createFilter(domains: string[]): string[] {
  return domains.map(d => `*://*.${d}/*`);
}

async function renderList(list: string[]){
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
    const span = document.createElement('span');
    span.textContent = u;
    span.style.wordBreak = 'break-all';

    const btns = document.createElement('div');

    const binSvg = '<svg class="remove-svg" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M6 7h12v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7zm3-4h6l1 1H8l1-1zM9 9v9h2V9H9zm4 0v9h2V9h-2z"/></svg>';
    const crossSvg = '<svg class="remove-svg" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M18.3 5.71a1 1 0 0 0-1.41 0L12 10.59 7.11 5.7A1 1 0 0 0 5.7 7.11L10.59 12l-4.9 4.89a1 1 0 1 0 1.41 1.41L12 13.41l4.89 4.9a1 1 0 0 0 1.41-1.41L13.41 12l4.9-4.89a1 1 0 0 0 0-1.4z"/></svg>';
    const checkSvg = '<svg class="remove-svg" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>';

    function makeBinButton(domain: string, container: HTMLElement) {
      const btn = document.createElement('button');
      btn.className = 'icon-btn';
      btn.title = 'Remove';
      btn.setAttribute('aria-label', 'Remove URL');
      btn.innerHTML = binSvg;
      btn.addEventListener('click', () => {
        // replace with confirm/cancel
        container.innerHTML = '';

        const cancel = document.createElement('button');
        cancel.className = 'icon-btn';
        cancel.title = 'Cancel';
        cancel.innerHTML = crossSvg;
        cancel.addEventListener('click', () => {
          container.innerHTML = '';
          container.appendChild(makeBinButton(domain, container));
        });

        const confirm = document.createElement('button');
        confirm.className = 'icon-btn';
        confirm.title = 'Confirm';
        confirm.innerHTML = checkSvg;
        confirm.addEventListener('click', async () => {
          const domains = await getDomains();
          await setDomains(domains.filter(d => d !== domain));
          await updateAll();
        });

        container.appendChild(cancel);
        container.appendChild(confirm);
      });
      return btn;
    }

    btns.appendChild(makeBinButton(u, btns));
    li.appendChild(span);
    li.appendChild(btns);
    ul.appendChild(li);
  });
}

async function countOpenMatching(list: string[]): Promise<number>{
  if (!list || list.length === 0) return 0;
  const filter = createFilter(list);
  try{
    const tabs = await browser.tabs.query({ url: filter as any });
    return tabs.length;
  }catch(e){
    // fallback to stats sum
    const stats = await getStats();
    let total = 0;
    for (const v of stats.domains.values()) total += v;
    return total;
  }
}

async function updateBlockedDisplay(list: string[]){
  const el = $('blockedCount');
  const cnt = await countOpenMatching(list);
  el.textContent = String(cnt);
}

async function updateAll(){
  const list = await getDomains();
  await renderList(list);
  await updateBlockedDisplay(list);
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
    if (changes['domains'] || changes['stats']) updateAll();
  });

  updateAll().catch(e => console.error(e));
});
