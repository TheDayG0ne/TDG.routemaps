import test from "node:test";
import assert from "node:assert/strict";
import JSZip from "jszip";
import { createApp } from "../server/index.js";
import { randomServices, rng } from "./generators.js";
import { buildRoutes } from "../server/routes.js";
import { DISPLAY_NAMES, displayName } from "../server/display-names.js";

test("названия из справочника сохраняются независимо от регистра", () => {
  for (const [raw, name] of Object.entries(DISPLAY_NAMES)) {
    assert.equal(displayName(` ${raw.toUpperCase()} `), name);
  }
});

test("скачивание: общие домены, неполная сборка, имена файлов и частей ZIP", async t => {
  const services = randomServices(rng(77), 3);
  const shared = `${services.length}.example.org`;
  services.forEach((s,i) => {
    s.name = s.rawName;
    s.domains = i < 2 ? [shared, `${s.name.toLowerCase()}.test`] : [];
  });
  const app = createApp({updater: {refresh: async () => ({ services })}});
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await new Promise(resolve => server.once("listening", resolve));
  const get = (n, format, options = {}) => {
    const query = new URLSearchParams({services: services.slice(0,n).map(s => s.id).join(","), format, ...options});
    return fetch(`http://127.0.0.1:${server.address().port}/api/download?${query}`);
  };
  const pair = services.slice(0,2);
  const base = pair.map(s => s.name).join("_");
  const plain = await get(2, "domains");
  assert.ok(plain.headers.get("content-disposition").includes(`"${base}_domain.txt"`));
  assert.deepEqual((await plain.text()).trim().split(/\r?\n/), [...new Set(pair.flatMap(s=>s.domains))]);
  const annotated = await get(2, "domains", {comments:true});
  assert.ok((await annotated.text()).startsWith(`# ${pair.map(s=>s.name).join(", ")}\r\n${shared}\r\n`));
  assert.equal((await get(3, "domains")).status, 422);
  for (const [format,ext] of [["keenetic","bat"],["json","json"]]) {
    const single = await get(1,format);
    assert.ok(single.headers.get("content-disposition").includes(`"${services[0].name}.${ext}"`));
  }
  const archive = await get(2,"keenetic",{maxLines:1});
  assert.ok(archive.headers.get("content-disposition").includes(`"${base}.zip"`));
  const zip = await JSZip.loadAsync(await archive.arrayBuffer());
  assert.deepEqual(Object.keys(zip.files), buildRoutes(pair).map((_,i)=>`${base}_${i+1}.bat`));
});
