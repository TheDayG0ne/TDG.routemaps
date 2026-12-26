import { domainToASCII } from "node:url";
import { isIP } from "node:net";

export function parseDomains(text) {
  const domains = new Set();
  for (const line of text.split(/\r?\n/)) {
    const raw = line.split("#", 1)[0].trim().replace(/\.$/, "");
    if (!/^[\p{L}\p{N}_.-]+$/u.test(raw)) continue;
    const domain = domainToASCII(raw);
    if (!domain.includes(".") || isIP(domain) || domain.length > 253) continue;
    if (domain.split(".").every(label => /^(?!-)[\w-]{1,63}(?<!-)$/.test(label))) {
      domains.add(domain);
    }
  }
  return [...domains];
}

export function buildDomains(services) {
  const entries = new Map();
  for (const { id, name, domains } of services) {
    for (const domain of domains || []) {
      if (!entries.has(domain)) entries.set(domain, { domain, services: [] });
      entries.get(domain).services.push({ id, name });
    }
  }
  return [...entries.values()];
}
