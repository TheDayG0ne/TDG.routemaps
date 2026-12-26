import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import * as tar from "tar";
import { applyDisplayNames, displayName } from "./display-names.js";
import { byKey, sortNetworks, parseBat } from "./ip.js";
import { parseDomains } from "./domains.js";

const sourceFile = /(?:\.bat|_domains?(?:\.txt)?)$/i;

export const SOURCES = [
  {
    id: "rockblack",
    label: "RockBlack-VPN/ip-address",
    tarball: "https://codeload.github.com/RockBlack-VPN/ip-address/tar.gz/refs/heads/main",
    url: "https://github.com/RockBlack-VPN/ip-address",
  },
  {
    id: "pro100byte",
    label: "PRO100BYTE/ip-address",
    tarball: "https://codeload.github.com/PRO100BYTE/ip-address/tar.gz/refs/heads/main",
    url: "https://github.com/PRO100BYTE/ip-address",
  },
];

export const CATEGORIES = {
  Global: { label: "Зарубежные сервисы", short: "Global", icon: "fa-globe" },
  "RU-RU": { label: "Российские сервисы", short: "RU-RU", icon: "fa-server" },
};

const ICONS = {
  instagram: "fa-instagram",
  facebook: "fa-facebook-f",
  meta: "fa-meta",
  threads: "fa-threads",
  twitter: "fa-twitter",
  "x (twitter)": "fa-x-twitter",
  youtube: "fa-youtube",
  tiktok: "fa-tiktok",
  whatsapp: "fa-whatsapp",
  telegram: "fa-telegram",
  discord: "fa-discord",
  vk: "fa-vk",
  google: "fa-google",
  chrome: "fa-chrome",
  netflix: "fa-play",
  spotify: "fa-spotify",
  twitch: "fa-twitch",
  steam: "fa-steam",
  github: "fa-github",
  apple: "fa-apple",
  microsoft: "fa-microsoft",
  amazon: "fa-amazon",
  cloudflare: "fa-cloud",
  aliexpress: "fa-shopping-bag",
  ozon: "fa-shopping-cart",
  wildberries: "fa-shopping-basket",
  yandex: "fa-yandex",
  mail: "fa-envelope",
  outlook: "fa-envelope-open-text",
  zoom: "fa-video",
  skype: "fa-skype",
  viber: "fa-comment-dots",
  signal: "fa-lock",
  reddit: "fa-reddit-alien",
  pinterest: "fa-pinterest-p",
  linkedin: "fa-linkedin-in",
  snapchat: "fa-snapchat-ghost",
  pornhub: "fa-video-slash",
  tor: "fa-user-secret",
  ubiquiti: "fa-wifi",
  nvidia: "fa-microchip",
  intel: "fa-microchip",
  steamcs2: "fa-crosshairs",
  roblox: "fa-gamepad",
};

function iconFor(name, category) {
  const key = String(name).toLowerCase().replace(/[()]/g, "").trim();
  return ICONS[key] || (category === "RU-RU" ? "fa-russia" : "fa-network-wired");
}

async function collectFiles(root) {
  const found = [];
  async function walk(dir) {
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.isFile() && sourceFile.test(entry.name)) found.push(full);
    }
  }
  await walk(root);
  return found;
}

export function groupServices(root) {
  const groups = new Map();
  return collectFiles(root).then((files) => {
    for (const file of files) {
      const rel = path.relative(root, file).split(path.sep).join("/");
      const parts = rel.split("/");
      if (parts.length < 2) continue;
      const category = parts[0];
      if (!CATEGORIES[category]) continue;
      // Global/<Service>/<name>.bat или RU-RU/<name>.bat
      const name = parts.length >= 3
        ? parts[1]
        : parts[1].replace(sourceFile, "");
      const id = `${category}/${name}`;
      if (!groups.has(id)) {
        groups.set(id, {
          id,
          name: displayName(name),
          rawName: name,
          category,
          icon: iconFor(name, category),
          nets: [],
          domains: new Set(),
        });
      }
      const group = groups.get(id);
      if (/\.bat$/i.test(file)) group.nets.push(...parseBatSync(file));
      else for (const domain of parseDomains(readFileSync(file, "utf8"))) group.domains.add(domain);
    }
    const services = [];
    for (const group of groups.values()) {
      const nets = sortNetworks(byKey(group.nets));
      if (!nets.length && !group.domains.size) continue;
      services.push({
        id: group.id,
        name: group.name,
        rawName: group.rawName,
        category: group.category,
        icon: group.icon,
        count: nets.length,
        domains: [...group.domains],
        cidr: nets.map((n) => n.cidr),
      });
    }
    services.sort((a, b) =>
      a.category.localeCompare(b.category) || a.name.localeCompare(b.name, "ru")
    );
    return services;
  });
}

// Синхронное чтение внутри обхода (файлы маленькие, до ~50 КБ).
import { readFileSync } from "node:fs";
function parseBatSync(file) {
  return parseBat(readFileSync(file, "utf8"));
}

export async function parseTarball(buffer) {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "tdg-routemaps-"));
  try {
    const archive = path.join(tmp, "source.tar.gz");
    await fs.writeFile(archive, buffer);
    const extractDir = path.join(tmp, "extracted");
    await fs.mkdir(extractDir);
    await tar.x({
      file: archive,
      cwd: extractDir,
      gzip: true,
      filter: (p, entry) => entry.type === "File" && /(?:^|\/)(?:Global|RU-RU)\//.test(p) && sourceFile.test(p),
    });
    // GitHub-архив кладёт всё в корневую папку <repo>-<sha>/
    const top = await fs.readdir(extractDir);
    const root = top.length === 1 && (await fs.stat(path.join(extractDir, top[0]))).isDirectory()
      ? path.join(extractDir, top[0])
      : extractDir;
    return await groupServices(root);
  } finally {
    await fs.rm(tmp, { recursive: true, force: true, maxRetries: 3 });
  }
}

export async function fetchSource(source, timeoutMs = 45_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(source.tarball, {
      signal: controller.signal,
      headers: { "User-Agent": "TDG.routemaps/1.0" },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const buffer = Buffer.from(await response.arrayBuffer());
    const services = await parseTarball(buffer);
    if (!services.length) throw new Error("В архиве не найдено маршрутов");
    return services;
  } finally {
    clearTimeout(timer);
  }
}

export class Updater {
  constructor({ cacheFile, intervalHours = 6, fetcher = fetchSource } = {}) {
    this.cacheFile = cacheFile;
    this.fetcher = fetcher;
    this.intervalMs = Math.max(1, Number(intervalHours) || 6) * 3600 * 1000;
    this.snapshot = null;
    this.status = {
      source: null,
      updatedAt: null,
      fetchedAt: null,
      lastError: null,
      nextUpdateAt: null,
      busy: false,
      fallbackUsed: false,
    };
    this._pending = null;
  }

  async loadCache() {
    try {
      const data = JSON.parse(await fs.readFile(this.cacheFile, "utf8"));
      if (Array.isArray(data.services) && data.services.length) {
        this.snapshot = { ...data, services: applyDisplayNames(data.services) };
        this.status.source = data.source;
        this.status.updatedAt = data.updatedAt;
        this.status.fetchedAt = data.services.every(s => Array.isArray(s.domains)) ? data.fetchedAt : null;
      }
    } catch {
      // Первый запуск или повреждённый кэш — обновимся с источника.
    }
  }

  async saveCache(snapshot) {
    await fs.mkdir(path.dirname(this.cacheFile), { recursive: true });
    const tmp = `${this.cacheFile}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(snapshot));
    await fs.rename(tmp, this.cacheFile);
  }

  isStale() {
    if (!this.snapshot || !this.status.fetchedAt) return true;
    return Date.now() - Date.parse(this.status.fetchedAt) > this.intervalMs;
  }

  async refresh(force = false) {
    if (this._pending) return this._pending;
    if (!force && !this.isStale()) return this.snapshot;
    this._pending = this._doRefresh().finally(() => { this._pending = null; });
    return this._pending;
  }

  async _doRefresh() {
    this.status.busy = true;
    const errors = [];
    try {
      for (const source of SOURCES) {
        try {
          const services = applyDisplayNames(await this.fetcher(source));
          const snapshot = {
            updatedAt: new Date().toISOString(),
            fetchedAt: new Date().toISOString(),
            source: {
              id: source.id,
              label: source.label,
              url: source.url,
            },
            services,
          };
          await this.saveCache(snapshot);
          this.snapshot = snapshot;
          this.status.source = snapshot.source;
          this.status.updatedAt = snapshot.updatedAt;
          this.status.fetchedAt = snapshot.fetchedAt;
          this.status.fallbackUsed = source.id !== SOURCES[0].id;
          this.status.lastError = null;
          this.status.nextUpdateAt = new Date(Date.now() + this.intervalMs).toISOString();
          console.log(`[updater] ${source.label}: ${services.length} сервисов обновлено`);
          return snapshot;
        } catch (err) {
          errors.push(`${source.label}: ${err.message}`);
          console.warn(`[updater] ${source.label} недоступен: ${err.message}`);
        }
      }
      this.status.lastError = errors.join("; ");
      this.status.nextUpdateAt = new Date(Date.now() + this.intervalMs).toISOString();
      return this.snapshot;
    } finally {
      this.status.busy = false;
    }
  }

  async start() {
    await this.loadCache();
    await this.refresh(false);
    const timer = setInterval(() => { this.refresh(false).catch(() => {}); }, this.intervalMs);
    timer.unref();
    this.timer = timer;
  }
}
