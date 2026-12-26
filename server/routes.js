import { collapseNetworks, dedupeSpecific, makeNetwork, sortNetworks } from "./ip.js";

// Преобразование строк CIDR из снапшота в объекты сетей с кэшем на процесс.
const cache = new WeakMap();

export function netsForService(service) {
  let store = cache.get(service);
  if (!store) {
    store = [];
    for (const cidr of service.cidr || []) {
      const [ip, prefix] = String(cidr).split("/");
      const net = makeNetwork(ip, Number(prefix));
      if (net) store.push(net);
    }
    cache.set(service, store);
  }
  return store;
}

// Для проверки принадлежности используем схлопнутое представление того же
// адресного пространства: оно покрывает ровно те же адреса, но быстрее ищется.
function coverageFor(service) {
  return sortNetworks(collapseNetworks(netsForService(service)));
}

function covers(nets, target) {
  let lo = 0;
  let hi = nets.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (nets[mid].start <= target.start) lo = mid + 1;
    else hi = mid;
  }
  const prev = nets[lo - 1];
  return Boolean(prev && prev.end >= target.end);
}

// Сборка конкретных подсетей выбранных сервисов без коллизий, укрупнений,
// перекрытий и наложений. Побеждает самая конкретная сеть; для каждой
// сохранённой сети указываются все сервисы, в чьи диапазоны она входит.
export function buildRoutes(services) {
  const coverage = services.map((service) => ({
    service,
    nets: coverageFor(service),
  }));
  const all = services.flatMap(netsForService);
  const kept = dedupeSpecific(all);
  return sortNetworks(kept).map((net) => ({
    ...net,
    services: coverage
      .filter((entry) => covers(entry.nets, net))
      .map((entry) => ({ id: entry.service.id, name: entry.service.name })),
  }));
}

export function uniqueServicesById(snapshot, ids) {
  if (!ids || !ids.length) return [];
  const wanted = new Set(ids);
  const byId = new Map(snapshot.services.map((s) => [s.id, s]));
  return [...wanted].map((id) => byId.get(id)).filter(Boolean);
}
