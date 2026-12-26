import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import JSZip from "jszip";
import { FORMATS, FORMAT_MAP, renderFormat, exportName, exampleFor } from "./formats.js";
import { buildDomains } from "./domains.js";
import { buildRoutes, uniqueServicesById } from "./routes.js";
import { CATEGORIES, SOURCES, Updater } from "./updater.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.env.PORT) || 3174;
const CACHE_FILE = process.env.CACHE_FILE || path.join(ROOT, "data", "snapshot.json");
const SYNC_INTERVAL_HOURS = Number(process.env.SYNC_INTERVAL_HOURS) || 6;

export function createApp({ updater }) {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  const getSnapshot = async () => {
    const snapshot = await updater.refresh(false);
    if (!snapshot) {
      const err = new Error("Нет загруженных данных о подсетях. Попробуйте обновить источники.");
      err.status = 503;
      throw err;
    }
    return snapshot;
  };

  const parseParams = (query) => {
    const raw = query.services ?? query.service ?? "";
    const services = String(raw)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const format = Object.hasOwn(FORMAT_MAP, query.format) ? String(query.format) : "keenetic";
    const options = {
      gateway: query.gateway,
      iface: query.iface,
      persistent: query.persistent !== "false",
      maxLines: Number(query.maxLines) || 1024,
      comments: format === "domains" ? query.comments === "true" : query.comments !== "false",
    };
    return { services, format, options };
  };

  const build = async (query) => {
    const snapshot = await getSnapshot();
    const params = parseParams(query);
    const selected = uniqueServicesById(snapshot, params.services);
    if (!selected.length || selected.length !== new Set(params.services).size) {
      throw Object.assign(new Error("Выберите сервисы из каталога."), { status: 400 });
    }
    const domains = params.format === "domains";
    const missing = selected.filter(s => !(domains ? s.domains : s.cidr)?.length);
    if (missing.length) {
      throw Object.assign(new Error(`Нет ${domains ? "доменов" : "подсетей"}: ${missing.map(s => s.name).join(", ")}`), { status: 422 });
    }
    const routes = domains ? buildDomains(selected) : buildRoutes(selected);
    const rendered = renderFormat({
      format: params.format,
      routes,
      services: selected,
      options: params.options,
      meta: { source: snapshot.source?.label, updatedAt: snapshot.updatedAt },
    });
    return { snapshot, params, selected, routes, rendered };
  };

  app.get("/api/status", async (_req, res) => {
    await updater.refresh(false);
    const s = updater.status;
    res.json({
      status: s,
      sources: SOURCES,
      categories: CATEGORIES,
      formats: FORMATS.map(f => ({...f, example: exampleFor(f.id, {comments: f.id !== "domains"})})),
      servicesCount: updater.snapshot?.services.length || 0,
      routesCount: updater.snapshot?.services.reduce((n, s) => n + s.count, 0) || 0,
    });
  });

  app.get("/api/services", async (req, res) => {
    const snapshot = await getSnapshot();
    const q = String(req.query.q || "").trim().toLowerCase();
    const category = String(req.query.category || "").trim();
    const services = snapshot.services.filter((s) => {
      if (category && s.category !== category) return false;
      if (q && ![s.name, s.rawName, s.id].some((v) => String(v || "").toLowerCase().includes(q))) return false;
      return true;
    });
    res.json({
      services: services.map(({domains, ...service}) => ({...service, domainCount: domains?.length || 0})),
      updatedAt: snapshot.updatedAt,
      source: snapshot.source,
      categories: CATEGORIES,
    });
  });

  app.get("/api/preview", async (req, res, next) => {
    try {
      const { params, rendered, snapshot, selected } = await build(req.query);
      res.json({
        format: rendered.spec,
        count: rendered.count,
        comments: rendered.comments,
        services: selected.map((s) => ({ id: s.id, name: s.name, category: s.category })),
        files: rendered.files.map((f) => ({
          name: f.name,
          routes: f.routes,
          lines: f.content.split(/\r?\n/).filter(Boolean).length,
        })),
        previewLines: exampleFor(params.format, params.options, selected).split(/\r?\n/),
        isExample: true,
        updatedAt: snapshot.updatedAt,
        source: snapshot.source,
      });
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/download", async (req, res, next) => {
    try {
      const { rendered, selected } = await build(req.query);
      const files = rendered.files;
      res.setHeader("Cache-Control", "no-store");
      if (files.length === 1) {
        const only = files[0];
        res.attachment(only.name);
        res.setHeader("Content-Type", rendered.spec.mime);
        return res.send(only.content);
      }
      const zip = new JSZip();
      for (const file of files) zip.file(file.name, file.content);
      const buf = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
      res.setHeader("Content-Type", "application/zip");
      res.attachment(`${exportName(selected, rendered.spec.id)}.zip`);
      return res.send(buf);
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/update", async (_req, res, next) => {
    try {
      const snapshot = await updater.refresh(true);
      res.json({
        ok: Boolean(snapshot),
        status: updater.status,
        servicesCount: snapshot?.services.length || 0,
      });
    } catch (err) {
      next(err);
    }
  });

  // Статический фронтенд в production.
  const dist = path.join(ROOT, "dist");
  if (fs.existsSync(dist)) {
    app.use(express.static(dist));
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api/")) return next();
      res.sendFile(path.join(dist, "index.html"));
    });
  }

  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    if (status >= 500) console.error("[api]", err);
    res.status(status).json({ error: err.message || "Внутренняя ошибка" });
  });

  return app;
}

export function createUpdater() {
  return new Updater({ cacheFile: CACHE_FILE, intervalHours: SYNC_INTERVAL_HOURS });
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  const updater = createUpdater();
  await updater.start();
  const app = createApp({ updater });
  app.listen(PORT, () => {
    console.log(`TDG.routemaps API: http://127.0.0.1:${PORT} (источник: ${updater.status.source?.label || "нет"})`);
  });
}
