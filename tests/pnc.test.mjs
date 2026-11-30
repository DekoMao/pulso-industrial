import test from "node:test";
import assert from "node:assert/strict";
import {
  createPncCase,
  decidePnc,
  movePnc,
  pncSummary,
  projectPnc,
  seedDemoCases,
  validatePncImport,
  aging,
  recordSnapshot,
} from "../src/domain/pnc.mjs";
import { aggregate, demo } from "../src/domain/engine.mjs";
const r = {
  id: "R1",
  date: "2026-11-29",
  machine: "S01",
  shift: "1ºT",
  product: "P1",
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
const proof = {
  actor: "Responsável de teste",
  reason: "Resultado documentado do ensaio",
  evidence: "REG-TESTE-01 rev.1",
};
const opening = {
  ...proof,
  lot: "LOTE-TESTE",
  defect: "Variação sob avaliação",
  requirement: "REQ-01 revisão 2",
  owner: "Qualidade teste",
  location: "Área segregada",
  openDate: "2026-11-29",
  dueDate: "2026-12-02",
};
const options = { id: "C1", at: "2026-11-29T15:00:00Z" };
const make = () => createPncCase(r, opening, options);
const decision = (qty, kind = "rework") => ({
  ...proof,
  quantity: qty,
  kind,
  criteria: "REQ-01 rev.2",
  result: "Medição registrada no relatório",
});
const batch = (c) => c.batches.at(-1).id;
test("segregação inicia sem destino e sem presumir decisão", () => {
  const c = make();
  assert.equal(pncSummary(c).pending, 10);
  assert.equal(pncSummary(c).unassigned, 10);
  assert.equal(c.history.length, 1);
});
test("julgamento exige critério, medição, pessoa, evidência e motivo", () => {
  for (const k of ["actor", "reason", "evidence", "criteria", "result"])
    assert.throws(() => decidePnc(make(), { ...decision(5), [k]: "" }));
});
test("decisões parciais nunca excedem o original nem contam peça novamente", () => {
  const c = decidePnc(make(), decision(7));
  assert.equal(pncSummary(c).pending, 10);
  assert.equal(pncSummary(c).unassigned, 3);
  assert.throws(() => decidePnc(c, decision(4)));
  assert.throws(() => decidePnc(c, decision(1.5)));
});
test("retrabalho exige execução antes de reinspeção", () => {
  const c = decidePnc(make(), decision(10));
  assert.throws(() =>
    movePnc(c, batch(c), "inspect", {
      ...proof,
      result: "approved",
      criteria: "REQ",
    }),
  );
  assert.throws(() => movePnc(c, batch(c), "release", proof));
});
test("execução não libera nem fecha PNC", () => {
  let c = decidePnc(make(), decision(10));
  c = movePnc(c, batch(c), "execute", proof);
  assert.equal(pncSummary(c).pending, 10);
  assert.equal(pncSummary(c).reworked, 0);
  assert.equal(c.batches[0].stage, "inspection");
});
test("reinspeção aprovada ainda exige liberação humana", () => {
  let c = decidePnc(make(), decision(10));
  c = movePnc(c, batch(c), "execute", proof);
  c = movePnc(c, batch(c), "inspect", {
    ...proof,
    result: "approved",
    criteria: "REQ",
  });
  assert.equal(pncSummary(c).pending, 10);
  c = movePnc(c, batch(c), "release", proof, options);
  assert.equal(pncSummary(c).reworked, 10);
  assert.equal(pncSummary(c).good, 0);
  assert.equal(c.closedDate, "2026-11-29");
});
test("reinspeção reprovada bloqueia liberação e aceita novo retrabalho", () => {
  let c = decidePnc(make(), decision(10));
  c = movePnc(c, batch(c), "execute", proof);
  c = movePnc(c, batch(c), "inspect", {
    ...proof,
    result: "rejected",
    criteria: "REQ",
  });
  assert.throws(() => movePnc(c, batch(c), "release", proof));
  c = movePnc(c, batch(c), "repeat", proof);
  assert.equal(c.batches[0].stage, "rework");
  assert.equal(pncSummary(c).pending, 10);
});
test("descarte após retrabalho é contabilizado uma única vez", () => {
  let c = decidePnc(make(), decision(10));
  c = movePnc(c, batch(c), "execute", proof);
  c = movePnc(c, batch(c), "inspect", {
    ...proof,
    result: "rejected",
    criteria: "REQ",
  });
  c = movePnc(c, batch(c), "rejectToScrap", proof);
  assert.equal(pncSummary(c).pending, 10);
  c = movePnc(c, batch(c), "discard", proof, options);
  assert.equal(pncSummary(c).discarded, 10);
  assert.equal(pncSummary(c).reworked, 0);
  assert.equal(pncSummary(c).good, 0);
});
test("confirmação conforme sem intervenção também exige liberação", () => {
  let c = decidePnc(make(), decision(10, "good"));
  assert.equal(pncSummary(c).pending, 10);
  c = movePnc(c, batch(c), "release", proof, options);
  assert.equal(pncSummary(c).good, 10);
});
test("decisão de descarte não equivale a descarte confirmado", () => {
  let c = decidePnc(make(), decision(10, "scrap"));
  assert.equal(pncSummary(c).discarded, 0);
  c = movePnc(c, batch(c), "discard", proof, options);
  assert.equal(pncSummary(c).discarded, 10);
});
test("movimentação preserva o estado anterior e registra responsável e referência", () => {
  const c = make(),
    x = decidePnc(c, decision(4));
  assert.equal(c.batches.length, 0);
  assert.equal(c.history.length, 1);
  assert.equal(x.history.at(-1).actor, proof.actor);
  assert.equal(x.history.at(-1).evidence, proof.evidence);
});
test("legado numérico sem dossiê não produz OEE validado", () => {
  const projected = projectPnc([r], []);
  const a = aggregate(projected, [{ code: "P1", cycle: 24, cavities: 2 }]);
  assert.equal(a.valid, 0);
  assert.match(a.results[0].errors.join(" "), /dossiê/);
});
test("edição do apontamento depois do julgamento exige nova conferência", () => {
  const c = make();
  const x = projectPnc([{ ...r, pnc: 11 }], [c]);
  assert.match(x[0].pncTechnicalError, /alterado/);
});
test("caso aberto prevalece sobre destinos numéricos legados", () => {
  const x = projectPnc([r], [make()])[0];
  assert.equal(x.pncReworked, 0);
  assert.match(x.pncTechnicalError, /aguardando/);
});
test("dossiês duplicados para o mesmo apontamento bloqueiam", () =>
  assert.match(
    projectPnc([r], [make(), make()])[0].pncTechnicalError,
    /duplicados/,
  ));
test("sem PNC, a projeção não exige dossiê", () =>
  assert.equal(
    projectPnc([{ ...r, pnc: 0 }], [])[0].pncTechnicalError,
    undefined,
  ));
test("aging usa datas de calendário e prazo, sem horas parciais", () => {
  const c = make();
  assert.deepEqual(aging(c, "2026-12-04"), { days: 5, late: 2 });
  assert.deepEqual(aging(c, "2026-11-28"), { days: 0, late: 0 });
});
test("dossiês demonstrativos são explícitos, só para registros sintéticos intactos", () => {
  const d = demo();
  const c = seedDemoCases(d.records, d.records);
  assert.equal(c.length, 270);
  assert.ok(c.every((c) => c.simulated));
  const a = aggregate(projectPnc(d.records, c), d.products);
  assert.equal(a.valid, 269);
  assert.ok(a.oee > 0 && a.oee < 1);
  const changed = { ...d.records[0], approved: d.records[0].approved + 1 };
  assert.equal(seedDemoCases([changed], d.records).length, 0);
  assert.equal(
    seedDemoCases([{ ...d.records[0], source: "Importado" }], d.records).length,
    0,
  );
});
test("exportação de PNC pode ser reimportada sem perder o histórico", () => {
  let c = decidePnc(make(), decision(10, "scrap"));
  c = movePnc(c, batch(c), "discard", proof, options);
  const x = validatePncImport(
    JSON.parse(JSON.stringify({ schemaVersion: 1, cases: [c] })),
  );
  assert.deepEqual(x, [c]);
});
test("importação rejeita liberação de retrabalho sem reinspeção", () => {
  const c = decidePnc(make(), decision(10));
  c.batches[0].stage = "released";
  c.batches[0].release = proof;
  assert.throws(() => validatePncImport({ schemaVersion: 1, cases: [c] }));
});
test("importação rejeita quantidade duplicada ou acima do PNC", () => {
  const c = decidePnc(make(), decision(10));
  assert.throws(() => validatePncImport({ schemaVersion: 1, cases: [c, c] }));
  c.batches[0].quantity = 11;
  assert.throws(() => validatePncImport({ schemaVersion: 1, cases: [c] }));
});
test("importação rejeita datas inválidas e fechamento sem comprovação", () => {
  let c = decidePnc(make(), decision(10, "good"));
  c = movePnc(c, batch(c), "release", proof, options);
  c.history[0].at = "inválida";
  assert.throws(() => validatePncImport({ schemaVersion: 1, cases: [c] }));
});
test("PNC liberada retorna ao OEE com balanço distinto e sem boa após retrabalho", () => {
  let c = decidePnc(make(), decision(10));
  c = movePnc(c, batch(c), "execute", proof);
  c = movePnc(c, batch(c), "inspect", {
    ...proof,
    result: "approved",
    criteria: "REQ",
  });
  c = movePnc(c, batch(c), "release", proof, options);
  const x = aggregate(projectPnc([r], [c]), [
    { code: "P1", cycle: 24, cavities: 2 },
  ]);
  assert.equal(x.valid, 1);
  assert.equal(x.results[0].total, 1000);
  assert.equal(x.results[0].good, 950);
  assert.ok(Math.abs(x.oee - 190 / 240) < 1e-12);
});
