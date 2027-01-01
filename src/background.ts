import browser from "webextension-polyfill";
import { buildBlockedUrl, BlockReason } from "./blockpage";
import { findMatchingDomain } from "./domains";
import {
  getDomains,
  getStats,
  getTimeWindows,
  setDomains,
  setStats,
  Stats,
  TimeWindows,
} from "./storage";
import { isAllowedAt, TimeWindow } from "./time";

let domains: string[];
let timeWindows: TimeWindows;

async function init() {
  domains = await getDomains();
  timeWindows = await getTimeWindows();

  if (domains.length === 0) {
    domains = ["youtube.com"];
    await setDomains(domains);
  }

  return true;
}

async function checkDomains(
  tabId: number,
  changeInfo: browser.Tabs.OnUpdatedChangeInfoType,
  tab: browser.Tabs.Tab,
) {
  const currentDomain = findMatchingDomain(changeInfo.url!, domains);

  if (currentDomain === null) {
    console.error("should not happen");
    return false;
  }

  let timeWindow = timeWindows[currentDomain];

  if (timeWindow !== undefined && !isAllowedAt(timeWindow, new Date())) {
    await blockTab(tabId, currentDomain, "time", timeWindow);
    return true;
  }

  let tabs = await browser.tabs.query({ url: createFilter([currentDomain]) });

  if (tabs.length > 1) {
    await blockTab(tabId, currentDomain, "duplicate");
  }

  return true;
}

async function blockTab(
  tabId: number,
  domain: string,
  reason: BlockReason,
  timeWindow?: TimeWindow,
) {
  const count = await updateStats(domain);

  const url = buildBlockedUrl(browser.runtime.getURL("dist/blocked.html"), {
    domain,
    reason,
    count,
    from: timeWindow?.from,
    to: timeWindow?.to,
  });

  await browser.tabs.update(tabId, { url });
}

function createFilter(domains: string[]): string[] {
  let filter: string[] = [];

  domains.forEach((domain) => {
    filter.push(`*://*.${domain}/*`);
  });

  return filter;
}

async function updateStats(domain: string): Promise<number> {
  let stats: Stats = await getStats();

  if (stats === undefined) {
    stats = { domains: new Map() };
  }

  let count: number = stats.domains.get(domain) ?? 0;

  count += 1;

  stats.domains.set(domain, count);

  await setStats(stats);

  return count;
}

function storageUpdate(
  changes: Record<string, browser.Storage.StorageChange>,
  areaName: string,
) {
  if (areaName !== "local") {
    return;
  }

  if (changes["timeWindows"] !== undefined) {
    timeWindows = changes["timeWindows"].newValue as TimeWindows;
  }

  if (changes["domains"] !== undefined) {
    // update var and tab on update listener
    domains = changes["domains"].newValue as string[];

    let urlFilter = createFilter(domains);

    browser.tabs.onUpdated.removeListener(checkDomains);
    browser.tabs.onUpdated.addListener(checkDomains, {
      urls: urlFilter,
      properties: ["url"],
    });
  }
}

init().then(() => {
  let urlFilter = createFilter(domains);

  browser.storage.onChanged.addListener(storageUpdate);

  browser.tabs.onUpdated.addListener(checkDomains, {
    urls: urlFilter,
    properties: ["url"],
  });
});
