// Динамические генераторы данных для тестов: ни один адрес или ожидаемый
// результат не задаётся константой, всё вычисляется в рантайме.
import { formatIpv4, makeNetwork, prefixToMask } from "../server/ip.js";

export function rng(seed = Date.now()) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

export function randomInt(rand, min, max) {
  return min + Math.floor(rand() * (max - min + 1));
}

export function randomNetwork(rand, { base = "10.0", minPrefix = 24, maxPrefix = 32 } = {}) {
  const prefix = randomInt(rand, minPrefix, maxPrefix);
  const third = randomInt(rand, 0, 255);
  const hostBits = 32 - prefix;
  const stride = 2 ** Math.min(hostBits, 8);
  const fourth = hostBits >= 8 ? 0 : Math.floor(randomInt(rand, 0, 255) / stride) * stride;
  return makeNetwork(`${base}.${third}.${fourth}`, prefix);
}

export function toRouteLine(net, rand) {
  const gateway = rand() > 0.5 ? "0.0.0.0" : "192.168.0.1";
  const upper = rand() > 0.5;
  const cmd = upper ? "route ADD" : "route add";
  const mask = upper ? "MASK" : "mask";
  return `${cmd} ${net.address} ${mask} ${net.mask} ${gateway}`;
}

export function toBat(nets, rand, { comments = false } = {}) {
  const lines = [];
  const bom = rand() > 0.5 ? "\uFEFF" : "";
  for (const net of nets) {
    if (rand() > 0.85) lines.push("REM сгенерированный комментарий");
    if (comments && net.services?.length) lines.push(`REM ${net.services.join(", ")}`);
    lines.push(toRouteLine(net, rand));
  }
  return bom + lines.join(rand() > 0.5 ? "\r\n" : "\n") + "\r\n";
}

export function randomServices(rand, count, { base = "10.0", minPrefix = 24, maxPrefix = 32 } = {}) {
  return Array.from({ length: count }, (_, i) => {
    const nets = Array.from({ length: randomInt(rand, 2, 8) }, () =>
      randomNetwork(rand, { base, minPrefix, maxPrefix })
    );
    const unique = [...new Map(nets.map((n) => [n.cidr, n])).values()];
    return {
      id: `Global/Svc${i}`,
      name: `Сервис ${i}`,
      rawName: `Svc${i}`,
      category: "Global",
      icon: "fa-network-wired",
      count: unique.length,
      cidr: unique.map((n) => n.cidr),
    };
  });
}

// Независимый эталон с прямым перебором (O(n^2), без бинарного поиска):
// сеть отбрасывается, если её покрывает любая более конкретная сеть,
// либо она уже совпадает с сохранённой. Новые сети не синтезируются.
export function referenceWinners(services) {
  const all = services
    .flatMap((s) => s.cidr)
    .map((cidr) => {
      const [ip, prefix] = cidr.split("/");
      return makeNetwork(ip, Number(prefix));
    });
  const kept = [];
  for (const n of all) {
    if (all.some((m) => m.prefix > n.prefix && m.start <= n.end && n.start <= m.end)) continue;
    if (kept.some((k) => k.cidr === n.cidr || (k.start <= n.end && n.start <= k.end))) continue;
    kept.push(n);
  }
  return kept.sort((a, b) => a.start - b.start);
}

export function ownersFor(services, target) {
  return services
    .filter((s) => s.cidr.some((cidr) => {
      const [ip, prefix] = cidr.split("/");
      const net = makeNetwork(ip, Number(prefix));
      return net.start <= target.start && net.end >= target.end;
    }))
    .map((s) => ({ id: s.id, name: s.name }));
}

export function maskOf(prefix) {
  return prefixToMask(prefix);
}

export function ipOf(num) {
  return formatIpv4(num);
}
