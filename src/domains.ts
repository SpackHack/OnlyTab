export function hostnameMatchesDomain(
  hostname: string,
  domain: string,
): boolean {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

export function findMatchingDomain(
  url: string,
  domains: string[],
): string | null {
  let hostname: string;

  try {
    hostname = new URL(url).hostname;
  } catch {
    return null;
  }

  let best: string | null = null;

  for (const domain of domains) {
    if (hostnameMatchesDomain(hostname, domain)) {
      // most specific (longest) domain wins on overlap
      if (best === null || domain.length > best.length) {
        best = domain;
      }
    }
  }

  return best;
}
