// Чистая IPv4-арифметика без внешних зависимостей.
// Сеть представляется объектом { start, end, prefix, cidr, address, mask },
// где start/end — границы диапазона адресов как uint32.

const ROUTE_LINE = /^route\s+(?:-p\s+)?add\s+(\d{1,3}(?:\.\d{1,3}){3})\s+mask\s+(\d{1,3}(?:\.\d{1,3}){3})\s+(\S+)/i;
const CIDR_LINE = /^(\d{1,3}(?:\.\d{1,3}){3})\/(\d{1,2})$/;

export function parseIpv4(value) {
  if (typeof value !== "string") return null;
  const parts = value.trim().split(".");
  if (parts.length !== 4) return null;
  let num = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const octet = Number(part);
    if (octet > 255) return null;
    num = (num * 256) + octet;
  }
  return num >>> 0;
}

export function formatIpv4(num) {
  return [
    (num >>> 24) & 255,
    (num >>> 16) & 255,
    (num >>> 8) & 255,
    num & 255,
  ].join(".");
}

export function maskToPrefix(mask) {
  const value = typeof mask === "number" ? mask : parseIpv4(mask);
  if (value === null || value === undefined) return null;
  // Маска должна быть непрерывной последовательностью единиц слева.
  const inverted = (~value) >>> 0;
  if (((inverted + 1) & inverted) !== 0) return null;
  let prefix = 0;
  let bits = value >>> 0;
  while (bits) {
    prefix += bits & 1;
    bits >>>= 1;
  }
  return prefix;
}

export function prefixToMask(prefix) {
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) return null;
  if (prefix === 0) return "0.0.0.0";
  return formatIpv4((0xffffffff << (32 - prefix)) >>> 0);
}

export function makeNetwork(ip, prefix) {
  const parsed = typeof ip === "number" ? ip : parseIpv4(ip);
  if (parsed === null || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
    return null;
  }
  const hostBits = 32 - prefix;
  const mask = hostBits === 32 ? 0 : (0xffffffff << hostBits) >>> 0;
  const start = (parsed & mask) >>> 0;
  const end = (start | (~mask >>> 0)) >>> 0;
  const address = formatIpv4(start);
  return {
    start,
    end,
    prefix,
    cidr: `${address}/${prefix}`,
    address,
    mask: prefixToMask(prefix),
  };
}

export function parseRouteLine(line) {
  const text = String(line || "").replace(/^\uFEFF/, "").trim();
  if (!text || /^(#|REM\b|@)/i.test(text)) return null;
  const route = ROUTE_LINE.exec(text);
  if (route) {
    const prefix = maskToPrefix(route[2]);
    if (prefix === null) return null;
    return makeNetwork(route[1], prefix);
  }
  const cidr = CIDR_LINE.exec(text);
  if (cidr) {
    const prefix = Number(cidr[2]);
    if (prefix > 32) return null;
    return makeNetwork(cidr[1], prefix);
  }
  return null;
}

export function parseBat(content) {
  const nets = [];
  for (const line of String(content || "").split(/\r?\n/)) {
    const net = parseRouteLine(line);
    if (net) nets.push(net);
  }
  return nets;
}

export function byKey(nets) {
  const map = new Map();
  for (const net of nets) {
    if (!map.has(net.cidr)) map.set(net.cidr, net);
  }
  return [...map.values()];
}

export function sortNetworks(nets) {
  return [...nets].sort((a, b) => (a.start - b.start) || (a.prefix - b.prefix));
}

// Схлопывание вложенных и смежных сетей в минимальный набор (для одного сервиса).
export function collapseNetworks(nets) {
  const sorted = sortNetworks(byKey(nets));
  const result = [];
  for (const original of sorted) {
    let cur = original;
    while (result.length) {
      const last = result[result.length - 1];
      if (cur.start > last.end + 1) break;
      if (cur.start <= last.end) {
        if (cur.prefix >= last.prefix) { cur = null; break; } // внутри last
        result.pop(); // last внутри cur — заменяем на более широкую сеть
        continue;
      }
      // Соседняя справа сеть того же размера — объединяем и повторяем проверку.
      const size = 2 ** (32 - last.prefix);
      if (last.prefix > 0 && last.prefix === cur.prefix && last.start + size === cur.start) {
        result.pop();
        cur = makeNetwork(last.start, last.prefix - 1);
        continue;
      }
      break;
    }
    if (cur) result.push(cur);
  }
  return result;
}

// Удаление дублей и перекрытий без укрупнения: остаются конкретные блоки
// сервисов (побеждает более конкретная сеть, суперсети не синтезируются).
export function dedupeSpecific(nets) {
  const ordered = byKey(nets).sort((a, b) =>
    (b.prefix - a.prefix) || (a.start - b.start)
  );
  const kept = []; // отсортирован по start, диапазоны не пересекаются
  for (const net of ordered) {
    let lo = 0;
    let hi = kept.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (kept[mid].start < net.start) lo = mid + 1;
      else hi = mid;
    }
    const prev = kept[lo - 1];
    const next = kept[lo];
    if (prev && prev.end >= net.start) continue;
    if (next && net.end >= next.start) continue;
    kept.splice(lo, 0, net);
  }
  return kept;
}

export function hasOverlaps(nets) {
  const sorted = sortNetworks(nets);
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].start <= sorted[i - 1].end) return true;
  }
  return false;
}
