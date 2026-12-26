import test from "node:test";
import assert from "node:assert/strict";
import { FORMATS, FORMAT_MAP, renderFormat, exampleFor } from "../server/formats.js";
import { makeNetwork, parseRouteLine } from "../server/ip.js";
import { buildRoutes } from "../server/routes.js";
import { randomServices, rng, randomNetwork } from "./generators.js";

test("примеры отражают настройки экспорта и содержат только учебные адреса", () => {
  const rand = rng(918);
  const services = randomServices(rand, 3);
  const gateway = randomNetwork(rand).address;
  const iface = `vpn${Math.floor(rand()*100)}`;
  for (const {id, comments: policy} of FORMATS) {
    for (const comments of [true, false]) {
      const sample = exampleFor(id, {comments, gateway, iface, persistent: comments}, services);
      if (id === "json") {
        const {meta,routes} = JSON.parse(sample);
        assert.equal(routes.length, meta.routesCount);
        assert.ok(routes.every(r => !!r.services === comments && /^(192\.0\.2|198\.51\.100)\./.test(r.address)));
        continue;
      }
      assert.equal(sample.includes(services[0].name), comments || policy === "required");
      if (id === "domains") {
        assert.ok(sample.split(/\r?\n/).filter(l => !l.startsWith("#")).every(l => l.endsWith("example.com")));
        continue;
      }
      const {routes} = extractRoutes(id, sample);
      assert.ok(routes.length > 0 && routes.every(r => /^(192\.0\.2|198\.51\.100)\./.test(r.address)));
      if (["windows","mikrotik","cisco"].includes(id)) assert.ok(sample.includes(gateway));
      if (id === "windows") assert.equal(sample.includes(" -p "), comments);
      if (id === "openwrt") assert.ok(sample.includes(iface));
    }
  }
});

function extractRoutes(format, content) {
  const commentPrefix = { keenetic: "REM ", windows: "REM ", cisco: "! " }[format] || "# ";
  const lines = content.split(/\r?\n/).filter(Boolean);
  const comments = [];
  const routes = [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith(commentPrefix)) comments.push({ line: lines[i], next: lines[i + 1] });
    else if (format === "openwrt") {
      // Четыре строки на один блок config route.
      if (lines[i].startsWith("config route")) {
        const target = lines[i + 2]?.match(/option target '([^']+)'/)?.[1];
        const mask = lines[i + 3]?.match(/option netmask '([^']+)'/)?.[1];
        if (target && mask) routes.push(parseRouteLine(`route add ${target} mask ${mask} 0.0.0.0`));
      }
    } else if (format === "mikrotik") {
      const cidr = lines[i].match(/dst-address=(\S+)/)?.[1];
      if (cidr) routes.push(parseRouteLine(cidr));
    } else if (format === "cisco") {
      const m = lines[i].match(/^ip route (\S+) (\S+) (\S+)$/);
      if (m) routes.push(parseRouteLine(`route add ${m[1]} mask ${m[2]} ${m[3]}`));
    } else {
      const net = parseRouteLine(lines[i]);
      if (net) routes.push(net);
    }
  }
  return { lines, comments, routes };
}

test("каждый формат экономно и точно переносит случайный набор маршрутов", () => {
  const rand = rng(101);
  const services = randomServices(rand, 4);
  const routes = buildRoutes(services);
  const expected = new Set(routes.map((r) => r.cidr));

  for (const spec of FORMATS) {
    if (spec.id === "domains") continue; // Проверяется отдельно на доменных данных.
    for (const wantComments of [true, false]) {
      const out = renderFormat({
        format: spec.id,
        routes,
        services,
        options: { comments: wantComments, gateway: "10.1.2.3", iface: "wg0" },
      });
      const shouldHaveComments = spec.comments === "required" || wantComments;
      assert.equal(out.comments, shouldHaveComments, spec.id);

      if (spec.id === "json") {
        const payload = JSON.parse(out.files[0].content);
        assert.equal(payload.meta.routesCount, routes.length);
        assert.equal(payload.routes.length, routes.length);
        assert.deepEqual(new Set(payload.routes.map((r) => r.cidr)), expected);
        assert.ok(payload.routes.every((r) => ("services" in r) === shouldHaveComments));
        if (shouldHaveComments) {
          for (const row of payload.routes) {
            const source = routes.find((r) => r.cidr === row.cidr);
            assert.deepEqual(row.services, source.services.map((s) => s.name));
          }
        }
        continue;
      }

      const { lines, comments, routes: parsed } = extractRoutes(spec.id, out.files[0].content);
      assert.deepEqual(new Set(parsed.map((n) => n.cidr)), expected, spec.id);
      if (shouldHaveComments) {
        assert.equal(comments.length, routes.length, spec.id);
        const knownNames = new Set(routes.flatMap((r) => r.services.map((s) => s.name)));
        for (const c of comments) {
          assert.ok([...knownNames].some((name) => c.line.includes(name)), `${spec.id}: ${c.line}`);
          if (spec.id === "openwrt") {
            assert.equal(c.next, "config route");
          } else {
            const nextRoute = extractRoutes(spec.id, c.next).routes[0];
            const owner = routes.find((r) => r.cidr === nextRoute?.cidr);
            assert.ok(owner && c.line.includes(owner.services[0].name), `${spec.id}: ${c.line}`);
          }
        }
      } else {
        assert.equal(comments.length, 0, spec.id);
      }
      assert.equal(lines.length > 0, true);
      if (spec.id === "windows") {
        assert.ok(out.files[0].content.includes("10.1.2.3"));
      }
    }
  }
  assert.throws(() => renderFormat({ format: "undefined-format", routes }));
  assert.ok(Object.keys(FORMAT_MAP).length === FORMATS.length);
});

test("Keenetic разбивает больше 1024 маршрутов, сохраняя комментарий рядом с маршрутом", () => {
  const rand = rng(202);
  const total = 1024 + Math.floor(rand() * 300);
  const routes = Array.from({ length: total }, (_, i) => {
    const net = makeNetwork(`10.${Math.floor(i / 256)}.${i % 256}.0`, 24);
    return { ...net, services: [{ id: `Global/S${i}`, name: `Сервис ${i}` }] };
  });
  const out = renderFormat({ format: "keenetic", routes, options: { comments: false, maxLines: 1024 } });
  assert.ok(out.files.length >= 2);
  assert.ok(out.files.reduce((sum, f) => sum + f.routes, 0) === total);

  for (const file of out.files) {
    assert.ok(file.routes <= 1024);
    const lines = file.content.split(/\r?\n/).filter(Boolean);
    assert.equal(lines.length, file.routes * 2);
    for (let i = 0; i < lines.length; i += 2) {
      assert.ok(lines[i].startsWith("REM "));
      assert.ok(/^route add \S+ mask \S+ 0\.0\.0\.0$/.test(lines[i + 1]));
      const expectedOwner = routes.find((r) => lines[i + 1].includes(r.address));
      assert.ok(lines[i].includes(expectedOwner.services[0].name));
    }
  }
});

test("в не-Keenetic форматах комментарии включаются и выключаются по выбору", () => {
  const rand = rng(303);
  const routes = buildRoutes(randomServices(rand, 2));
  for (const spec of FORMATS.filter((f) => f.comments === "optional" && f.id !== "domains")) {
    const withComments = renderFormat({ format: spec.id, routes, options: { comments: true } });
    const without = renderFormat({ format: spec.id, routes, options: { comments: false } });
    assert.equal(withComments.comments, true);
    assert.equal(without.comments, false);
    assert.notEqual(withComments.files[0].content, without.files[0].content);
  }
  const keeneticOff = renderFormat({ format: "keenetic", routes, options: { comments: false } });
  assert.equal(keeneticOff.comments, true);
});
