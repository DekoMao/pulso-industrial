import test from "node:test";
import assert from "node:assert/strict";
import {
  calculate,
  aggregate,
  demo,
  validateImport,
} from "../src/domain/engine.mjs";
const p = { code: "A", cycle: 24, cavities: 2 };
const r = {
  id: "A",
  date: "2025-04-01",
  machine: "S01",
  shift: "1ºT",
  product: "A",
  approved: 950,
  scrap: 40,
  pnc: 10,
  reworkedApproved: 0,
  pncGood: 0,
  pncReworked: 10,
  pncDiscarded: 0,
  planned: 240,
  stops: 30,
  verified: true,
};
test("D × P × Q e destino PNC sem dupla contagem", () => {
  const x = calculate(r, p);
  assert.equal(x.total, 1000);
  assert.equal(x.good, 950);
  assert.equal(x.oee, 190 / 240);
  assert.ok(Math.abs(x.d * x.p * x.q - x.oee) < 1e-10);
});
test("PNC pendente e vazio bloqueiam", () => {
  assert.equal(calculate({ ...r, pncReworked: 0 }, p).valid, false);
  assert.equal(calculate({ ...r, scrap: null }, p).valid, false);
});
test("P acima de 100% não é limitado artificialmente", () => {
  const x = calculate({ ...r, planned: 60, stops: 0 }, p);
  assert.ok(x.p > 1);
  assert.equal(x.valid, false);
});
test("turno sem produção mantém denominador", () => {
  const z = {
    ...r,
    id: "B",
    machine: "S02",
    approved: 0,
    scrap: 0,
    pnc: 0,
    pncReworked: 0,
    stops: 240,
  };
  const a = aggregate([r, z], [p]);
  assert.equal(a.planned, 480);
  assert.equal(a.oee, 190 / 480);
});
test("duplicados bloqueiam ambos", () =>
  assert.equal(aggregate([r, { ...r }], [p]).valid, 0));
test("mix ponderado preserva identidade", () => {
  const d = demo(),
    a = aggregate(d.records, d.products);
  assert.equal(a.valid, 270);
  assert.ok(Math.abs(a.d * a.p * a.q - a.oee) < 1e-10);
  assert.ok(a.oee > 0 && a.oee < 1);
});
test("importação recusa esquema incompleto", () =>
  assert.throws(() => validateImport({ records: [] })));
test("destinos acima do PNC original bloqueiam", () =>
  assert.equal(calculate({ ...r, pncReworked: 11 }, p).valid, false));
test("aprovadas retrabalhadas não são boas na primeira passagem", () =>
  assert.equal(calculate({ ...r, reworkedApproved: 20 }, p).good, 930));
test("contagem negativa e tempo impossível bloqueiam", () => {
  assert.equal(calculate({ ...r, scrap: -1 }, p).valid, false);
  assert.equal(calculate({ ...r, stops: 241 }, p).valid, false);
});
test("cadastro sem ciclo/cavidades bloqueia", () => {
  assert.equal(calculate(r, { ...p, cycle: 0 }).valid, false);
  assert.equal(calculate(r, { ...p, cavities: null }).valid, false);
});
test("base demonstrativa pode ser exportada e reimportada", () => {
  const d = demo();
  assert.deepEqual(validateImport(JSON.parse(JSON.stringify(d))), d);
});
test("importação rejeita data impossível", () => {
  const d = demo();
  d.records[0].date = "2025-02-30";
  assert.throws(() => validateImport(d));
});
test("importação rejeita texto estruturado em campos exibidos", () => {
  const d = demo();
  d.records[0].name = { html: "indevido" };
  assert.throws(() => validateImport(d));
});
