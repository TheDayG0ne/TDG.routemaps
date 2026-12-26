import { makeNetwork, parseIpv4, prefixToMask } from "./ip.js";

export function exportName(services, format) {
  let base = "";
  for (const [i, service] of services.entries()) {
    const name = service.name.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").trim().replace(/[. ]+$/, "");
    const next = base ? `${base}_${name}` : name;
    if (new TextEncoder().encode(next).length > 160) {
      if (!base) base = Array.from(name).slice(0, 40).join("");
      base += `_plus${services.length - i}`;
      break;
    }
    base = next;
  }
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(base)) base = "_" + base;
  return (base || "routes") + (format === "domains" ? "_domain" : "");
}

export const FORMATS = [
  {
    id: "keenetic",
    label: "Keenetic / Netcraze",
    ext: "bat",
    mime: "text/plain; charset=utf-8",
    desc: "Файлы для загрузки в веб-интерфейс роутера, до 1024 маршрутов на файл. Комментарии с сервисами включены всегда.",
    comments: "required",
    chunked: true,
  },
  {
    id: "domains", label: "Список доменов (TXT)", ext: "txt",
    mime: "text/plain; charset=utf-8", comments: "optional",
    desc: "По одному домену на строку. Для импорта чистого списка отключите комментарии.",
  },
  {
    id: "windows",
    label: "Windows (route.exe)",
    ext: "bat",
    mime: "text/plain; charset=utf-8",
    desc: "Команды маршрутизации Windows с указанным шлюзом и флагом -p. Запускать от имени администратора.",
    comments: "optional",
  },
  {
    id: "openwrt",
    label: "OpenWRT (UCI)",
    ext: "conf",
    mime: "text/plain; charset=utf-8",
    desc: "Блоки config route для /etc/config/network. Интерфейс задаётся в настройках сборки.",
    comments: "optional",
  },
  {
    id: "mikrotik",
    label: "MikroTik (RouterOS)",
    ext: "rsc",
    mime: "text/plain; charset=utf-8",
    desc: "Скрипт /ip route add для импорта в RouterOS.",
    comments: "optional",
  },
  {
    id: "cisco",
    label: "Cisco IOS",
    ext: "txt",
    mime: "text/plain; charset=utf-8",
    desc: "Команды ip route в режиме глобальной конфигурации.",
    comments: "optional",
  },
  {
    id: "json",
    label: "JSON",
    ext: "json",
    mime: "application/json; charset=utf-8",
    desc: "Метаинформация и список подсетей в CIDR и маске. Комментарии добавляют поле services к каждой записи.",
    comments: "optional",
  },
  {
    id: "txt",
    label: "TXT (CIDR)",
    ext: "txt",
    mime: "text/plain; charset=utf-8",
    desc: "Список подсетей в CIDR, по одной на строку.",
    comments: "optional",
  },
];

export const FORMAT_MAP = Object.fromEntries(FORMATS.map((f) => [f.id, f]));

// RFC 5737 / RFC 2606: шаблоны не содержат рабочих адресов сервисов.
export function exampleFor(format, options = {}, selected = []) {
  const services = selected.length ? selected.slice(0, 1)
    : [{id: "Global/Example", name: "Example", category: "Global"}];
  const entries = format === "domains"
    ? [{domain: "example.com"}, {domain: "cdn.example.com"}]
    : [makeNetwork("192.0.2.0", 24), makeNetwork("198.51.100.128", 25)];
  return renderFormat({
    format, options, services, baseName: "example",
    routes: entries.map(entry => ({...entry, services})),
  }).files[0].content.trimEnd();
}

function sanitize(value, fallback) {
  const str = String(value ?? "").trim();
  if (/^[\w.:-]{1,64}$/.test(str)) return str;
  return fallback;
}

function commentLine(format, names) {
  const text = names.join(", ");
  if (!text) return null;
  switch (format) {
    case "keenetic":
    case "windows":
      return `REM ${text}`;
    case "cisco":
      return `! ${text}`;
    default:
      return `# ${text}`;
  }
}

export function renderFormat({
  format = "keenetic",
  routes = [],
  nets = [],
  services = [],
  options = {},
  baseName = exportName(services, format),
  meta = {},
} = {}) {
  const spec = FORMAT_MAP[format];
  if (!spec) throw new Error(`Неизвестный формат: ${format}`);
  // Обратная совместимость: если передан массив сетей без метаданных сервисов.
  const entries = routes.length ? routes : nets.map((n) => ({ ...n, services: [] }));

  const gateway = parseIpv4(options.gateway) !== null ? String(options.gateway).trim() : "192.168.1.1";
  const iface = sanitize(options.iface, "vpn");
  const persistent = options.persistent !== false;
  const comments = spec.comments === "required" || options.comments === true;
  const maxLines = Math.min(1024, Math.max(1, Math.floor(Number(options.maxLines) || 1024)));
  const eol = "\r\n";

  const blocks = entries.map((entry) => {
    const n = entry;
    let line;
    switch (format) {
      case "domains":
        line = n.domain;
        break;
      case "keenetic":
        line = `route add ${n.address} mask ${n.mask} 0.0.0.0`;
        break;
      case "windows":
        line = `route ${persistent ? "-p " : ""}add ${n.address} mask ${n.mask} ${gateway}`;
        break;
      case "openwrt":
        line = [
          "config route",
          `\toption interface '${iface}'`,
          `\toption target '${n.address}'`,
          `\toption netmask '${n.mask}'`,
        ].join(eol);
        break;
      case "mikrotik":
        line = `/ip route add dst-address=${n.cidr} gateway=${gateway}`;
        break;
      case "cisco":
        line = `ip route ${n.address} ${prefixToMask(n.prefix)} ${gateway}`;
        break;
      case "txt":
        line = n.cidr;
        break;
      default:
        line = "";
    }
    const comment = comments ? commentLine(format, (entry.services || []).map((s) => s.name)) : null;
    return comment ? `${comment}${eol}${line}` : line;
  });

  let files = [];
  if (format === "json") {
    const payload = {
      meta: {
        generator: "TDG.routemaps",
        format: "json",
        generatedAt: new Date().toISOString(),
        source: meta.source || null,
        sourceUpdatedAt: meta.updatedAt || null,
        services: services.map((s) => ({ id: s.id, name: s.name, category: s.category })),
        routesCount: entries.length,
        comments,
      },
      routes: entries.map((n) => {
        const row = {
          cidr: n.cidr,
          address: n.address,
          mask: n.mask,
          prefix: n.prefix,
        };
        if (comments) {
          row.services = (n.services || []).map((s) => s.name);
          row.comment = row.services.join(", ");
        }
        return row;
      }),
    };
    files = [{ name: `${baseName}.json`, content: JSON.stringify(payload, null, 2) + "\n", routes: entries.length }];
  } else {
    const chunkSize = spec.chunked ? maxLines : Number.MAX_SAFE_INTEGER;
    for (let i = 0; i < Math.max(1, blocks.length); i += chunkSize) {
      const part = blocks.slice(i, i + chunkSize);
      const suffix = blocks.length <= chunkSize ? "" : `_${Math.floor(i / chunkSize) + 1}`;
      files.push({
        name: `${baseName}${suffix}.${spec.ext}`,
        content: part.join(eol) + (part.length ? eol : ""),
        routes: part.length,
      });
      if (chunkSize === Number.MAX_SAFE_INTEGER) break;
    }
  }

  return {
    spec,
    files,
    count: entries.length,
    comments,
  };
}
