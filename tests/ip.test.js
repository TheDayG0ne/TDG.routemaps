import test from "node:test";
import assert from "node:assert/strict";
import {
  collapseNetworks, dedupeSpecific, hasOverlaps, makeNetwork,
  maskToPrefix, parseBat, parseRouteLine, prefixToMask,
} from "../server/ip.js";
import { buildRoutes } from "../server/routes.js";
import { ownersFor, randomNetwork, randomServices, referenceWinners, rng, toBat } from "./generators.js";

test("маски и адреса согласованы для случайных префиксов", () => {
  const rand = rng();
  for (let i = 0; i < 100; i++) {
    const prefix = Math.floor(rand() * 33);
    const mask = prefixToMask(prefix);
    assert.equal(maskToPrefix(mask), prefix);
    const net = makeNetwork(`${Math.floor(rand() * 256)}.${Math.floor(rand() * 256)}.0.0`, prefix);
    assert.equal(net.address, makeNetwork(net.address, prefix).address);
    assert.equal(net.end - net.start + 1, 2 ** (32 - prefix));
  }
  assert.equal(maskToPrefix("255.0.255.0"), null);
});

test("парсер восстанавливает случайный набор маршрутов из .bat", () => {
  for (let seed = 1; seed <= 6; seed++) {
    const rand = rng(seed);
    const nets = Array.from({ length: 40 }, () => randomNetwork(rand));
    const parsed = parseBat(toBat(nets, rand));
    assert.deepEqual(
      new Set(parsed.map((n) => n.cidr)),
      new Set(nets.map((n) => n.cidr))
    );
  }
  assert.equal(parseRouteLine("  "), null);
  assert.equal(parseRouteLine("@echo off"), null);
  assert.equal(parseRouteLine("REM комментарий"), null);
});

test("dedupeSpecific совпадает с эталоном по адресам и не синтезирует суперсети", () => {
  for (let seed = 10; seed < 20; seed++) {
    const rand = rng(seed);
    const services = randomServices(rand, 4);
    const input = services.flatMap((s) => s.cidr);
    const expected = referenceWinners(services);
    const actual = dedupeSpecific(services.flatMap((s) => s.cidr.map((c) => parseRouteLine(c))));

    assert.deepEqual(actual.map((n) => n.cidr), expected.map((n) => n.cidr));
    assert.equal(hasOverlaps(actual), false);
    assert.equal(new Set(actual.map((n) => n.cidr)).size, actual.length);
    assert.ok(actual.every((n) => input.includes(n.cidr)), "появилась сеть, которой не было в исходных данных");
  }
});

test("buildRoutes приписывает каждой сети всех владельцев без коллизий", () => {
  for (let seed = 20; seed < 26; seed++) {
    const rand = rng(seed);
    const services = randomServices(rand, 5);
    const routes = buildRoutes(services);
    assert.equal(hasOverlaps(routes), false);
    assert.deepEqual(routes.map((r) => r.cidr), referenceWinners(services).map((n) => n.cidr));
    for (const route of routes) {
      assert.deepEqual(route.services, ownersFor(services, route));
    }
  }
});

test("collapseNetworks сохраняет покрытие адресов и убирает перекрытия", () => {
  for (let seed = 30; seed < 36; seed++) {
    const rand = rng(seed);
    const nets = Array.from({ length: 30 }, () => randomNetwork(rand));
    const inputSet = new Set(nets.map((n) => n.cidr));
    const collapsed = collapseNetworks(nets);
    assert.equal(hasOverlaps(collapsed), false);

    const covered = (list, addr) => list.some((n) => n.start <= addr && addr <= n.end);
    const sample = [0, 1, 17, 63, 128, 199, 254, 255].map((x) => makeNetwork(`10.0.${x}.0`, 24).start);
    for (const addr of sample) {
      assert.equal(covered(collapsed, addr), covered(nets, addr));
    }
    // Укрупнение допустимо только при слиянии вложенных/смежных сетей.
    for (const n of collapsed) {
      assert.ok(n.prefix <= Math.min(...nets.filter((x) => x.start <= n.start && x.end >= n.end).map((x) => x.prefix)));
    }
    assert.ok(collapsed.length <= inputSet.size);
  }
});
