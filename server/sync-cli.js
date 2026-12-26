import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { groupServices, SOURCES, Updater } from "./updater.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CACHE_FILE = path.join(ROOT, "data", "snapshot.json");

const force = process.argv.includes("--force");
const local = process.argv.includes("--local");
const updater = new Updater({ cacheFile: CACHE_FILE, intervalHours: 6 });

if (local) {
  // Офлайн-заполнение кэша из локальных клонов репозиториев (если есть).
  const candidates = [
    path.resolve(ROOT, "..", "ip-address"),
    path.resolve(ROOT, "..", "..", "RockBlack-VPN", "ip-address"),
  ];
  let done = false;
  for (const dir of candidates) {
    try {
      if (!(await fs.stat(dir)).isDirectory()) continue;
      const services = await groupServices(dir);
      if (!services.length) continue;
      const snapshot = {
        updatedAt: new Date().toISOString(),
        fetchedAt: new Date().toISOString(),
        source: { id: "local", label: `локально: ${dir}`, url: SOURCES[1].url },
        services,
      };
      await updater.saveCache(snapshot);
      console.log(`Локальный кэш: ${services.length} сервисов из ${dir}`);
      done = true;
      break;
    } catch {
      // отсутствующий клон — пробуем следующий
    }
  }
  if (!done) {
    console.error("Локальные клоны ip-address не найдены");
    process.exitCode = 1;
  }
} else {
  const snapshot = await updater.refresh(force);
  console.log(
    snapshot
      ? `Обновлено: ${snapshot.services.length} сервисов, источник ${snapshot.source.label}`
      : "Обновление не удалось, использован существующий кэш"
  );
  if (updater.status.lastError) console.error(updater.status.lastError);
}
