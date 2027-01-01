export type BlockReason = "duplicate" | "time";

export interface BlockInfo {
  domain: string;
  reason: BlockReason;
  count: number;
  from?: string;
  to?: string;
}

export function buildBlockedUrl(pageUrl: string, info: BlockInfo): string {
  const params = new URLSearchParams({
    domain: info.domain,
    reason: info.reason,
    count: String(info.count),
  });

  if (info.from !== undefined) {
    params.set("from", info.from);
  }
  if (info.to !== undefined) {
    params.set("to", info.to);
  }

  return `${pageUrl}?${params.toString()}`;
}

export function parseBlockInfo(search: string): BlockInfo | null {
  const params = new URLSearchParams(search);

  const domain = params.get("domain");
  const reason = params.get("reason");

  if (domain === null || (reason !== "duplicate" && reason !== "time")) {
    return null;
  }

  const count = Number(params.get("count"));

  return {
    domain,
    reason,
    count: Number.isFinite(count) ? count : 0,
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
  };
}

export function blockMessage(info: BlockInfo): string {
  if (info.reason === "time") {
    return info.from !== undefined && info.to !== undefined
      ? `Outside the allowed time (${info.from}–${info.to}).`
      : "Outside the allowed time.";
  }

  return "A tab for this domain is already open.";
}
