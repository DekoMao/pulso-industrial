import test from "node:test";
import assert from "node:assert/strict";
import {
  DEMO_MEASUREMENTS,
  measurementResult,
  openWeightDemo,
  decideWeightDemo,
  confirmWeightDemo,
  validateWeightDemo,
  weightEvidence,
} from "../src/domain/pnc-demo.mjs";
import { movePnc, pncSummary, projectPnc } from "../src/domain/pnc.mjs";
import { DEMO_RECORD } from "../src/domain/pnc-demo.mjs";
const proof = {
  actor: "QE simulado",
  reason: "Aplicação do procedimento fictício",
  evidence: "SIM-MED-001",
};
test("caso de peso: inspeção, julgamento, confirmação e recuperação sem duplicar peças", () => {
  assert.equal(DEMO_MEASUREMENTS.length, 5);
  assert.ok(
    DEMO_MEASUREMENTS.every(
      (m) => measurementResult(m.value) === "Fora dos limites",
    ),
  );
  let c = openWeightDemo();
  assert.equal(pncSummary(c).pending, 5);
  assert.ok(projectPnc([DEMO_RECORD], [c])[0].pncTechnicalError);
  c = decideWeightDemo(c, proof);
  assert.equal(pncSummary(c).discarded, 0);
  assert.equal(pncSummary(c).pending, 5);
  assert.throws(() => movePnc(c, c.batches[0].id, "release", proof), /apta/);
  c = confirmWeightDemo(c, proof);
  assert.equal(pncSummary(c).discarded, 5);
  assert.equal(pncSummary(c).pending, 0);
  assert.equal(c.history.length, 3);
  assert.throws(() => confirmWeightDemo(c, proof));
  const saved = validateWeightDemo(JSON.parse(JSON.stringify(c)));
  assert.equal(saved.batches[0].decision.actor, "QE simulado");
  assert.match(saved.batches[0].decision.criteria, /rev.A/);
  assert.equal(weightEvidence(saved).measurements.length, 5);
  assert.equal(weightEvidence(saved).balance.quantity, 5);
});
test("limites inclusivos e recusa de medidas ausentes", () => {
  assert.equal(measurementResult(19.5), "Dentro dos limites");
  assert.equal(measurementResult(20.5), "Dentro dos limites");
  assert.equal(measurementResult(20.51), "Fora dos limites");
  assert.throws(() => measurementResult(null));
});
test("demonstração recusa evidência de outro vínculo e decisão sem responsável", () => {
  const c = openWeightDemo();
  assert.throws(() => validateWeightDemo({ ...c, lot: "outro" }));
  assert.throws(() => decideWeightDemo(c, { ...proof, actor: "" }));
});
