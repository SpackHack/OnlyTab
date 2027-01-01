import browser from "webextension-polyfill";
import { TimeWindow } from "./time";

export type TimeWindows = Record<string, TimeWindow>;

export async function getStats(): Promise<Stats> {
  let { stats } = await browser.storage.local.get("stats");

  if (stats === undefined) {
    return { domains: new Map() };
  }

  return stats as Stats;
}

export async function setStats(config: Stats) {
  return browser.storage.local.set({ stats: config });
}

export interface Stats {
  domains: Map<string, number>;
}

export async function getDomains() {
  let { domains } = await browser.storage.local.get("domains");

  if (domains === undefined) {
    return [];
  }

  return domains as string[];
}

export async function setDomains(config: string[]) {
  return browser.storage.local.set({ domains: config });
}

export async function getTimeWindows(): Promise<TimeWindows> {
  let { timeWindows } = await browser.storage.local.get("timeWindows");

  if (timeWindows === undefined) {
    return {};
  }

  return timeWindows as TimeWindows;
}

export async function setTimeWindows(config: TimeWindows) {
  return browser.storage.local.set({ timeWindows: config });
}
