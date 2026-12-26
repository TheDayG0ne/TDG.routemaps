import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import * as tar from "tar";
import { applyDisplayNames } from "../server/display-names.js";
import { groupServices, parseTarball, SOURCES, Updater } from "../server/updater.js";
import { randomNetwork, rng, toBat } from "./generators.js";

async function makeFixture(rand, categories = ["Global", "RU-RU"]) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "tdg-fixture-"));
  const treeRoot = path.join(root, "ip-address-main");
  const expected = [];

  for (const category of categories) {
    const serviceCount = 2 + Math.floor(rand() * 2);
    for (let i = 0; i < serviceCount; i++) {
      const name = `${category === "RU-RU" ? "Сервис" : "Service"}${Math.floor(rand() * 10000)}`;
      const nested = category === "Global";
      const dir = nested
        ? path.join(treeRoot, category, name)
        : path.join(treeRoot, category);
      await fs.mkdir(dir, { recursive: true });
      const nets = Array.from({ length: 2 + Math.floor(rand() * 5) }, () => randomNetwork(rand));
      const content = toBat(nets, rand);
      const file = path.join(dir, `${name}.bat`);
      await fs.writeFile(file, content, "utf8");
      const domain = `svc-${i}-${Math.floor(rand()*10000)}.test`;
      await fs.writeFile(path.join(dir, `${name}_domain${i%2 ? "s" : ""}`), `# ${name}\n${domain}\n${domain.toUpperCase()} `);
      expected.push({
        id: `${category}/${name}`,
        domain,
        cidr: [...new Set(nets.sort((a,b) => a.start-b.start || a.prefix-b.prefix).map(n => n.cidr))],
      });
    }
  }
  await fs.writeFile(path.join(treeRoot, "README.md"), "ignored");
  const archive = path.join(root, "fixture.tar.gz");
  await tar.c({ file: archive, cwd: root, gzip: true }, ["ip-address-main"]);
  return { root, archive, expected };
}

test("groupServices и parseTarball динамически собирают сервисы из архива", async () => {
  for (let seed = 1; seed <= 3; seed++) {
    const { root, archive, expected } = await makeFixture(rng(seed));
    try {
      const fromDir = await groupServices(path.join(root, "ip-address-main"));
      const fromTar = await parseTarball(await fs.readFile(archive));
      assert.equal(fromDir.length, expected.length);
      assert.equal(fromTar.length, expected.length);
      for (const item of expected) {
        const a = fromDir.find((s) => s.id === item.id);
        const b = fromTar.find((s) => s.id === item.id);
        assert.ok(a && b, item.id);
        assert.deepEqual(a.domains, [item.domain]);
        assert.deepEqual(b.domains, [item.domain]);
        assert.deepEqual(a.cidr, item.cidr);
        assert.deepEqual(b.cidr, item.cidr);
      }
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  }
});

test("Updater при отказе основного репозитория переходит к резерву", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "tdg-cache-"));
  const rand = rng();
  const fake = Array.from({ length: 3 }, (_, i) => ({
    id: `Global/Generated${i}`,
    name: `Generated ${i}`,
    category: "Global",
    icon: "fa-network-wired",
    count: 1,
    cidr: [randomNetwork(rand).cidr],
  }));
  const updater = new Updater({
    cacheFile: path.join(dir, "snapshot.json"),
    fetcher: async (source) => {
      if (source.id === SOURCES[0].id) throw new Error("источник недоступен");
      return fake;
    },
  });
  try {
    const snapshot = await updater.refresh(true);
    assert.equal(snapshot.source.id, SOURCES[1].id);
    assert.equal(updater.status.fallbackUsed, true);
    assert.equal(updater.status.lastError, null);
    const cached = JSON.parse(await fs.readFile(path.join(dir, "snapshot.json"), "utf8"));
    assert.deepEqual(cached.services, applyDisplayNames(fake));
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
