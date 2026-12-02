import {
  createPncCase,
  decidePnc,
  movePnc,
  pncSummary,
  validatePncCase,
  recordSnapshot,
  localDate,
} from "./pnc.mjs";

// Um sublote de cinco peças, todas medidas. Não se extrapola uma amostra ao lote.
export const DEMO_LOT = "SIM-PESO-001";
export const DEMO_SPEC = Object.freeze({
  id: "SIM-DES-01",
  revision: "A",
  unit: "g",
  lower: 19.5,
  upper: 20.5,
});
export const DEMO_MEASUREMENTS = Object.freeze(
  [20.8, 20.9, 20.7, 21.0, 20.8].map((value, i) =>
    Object.freeze({ piece: `SIM-P${i + 1}`, value }),
  ),
);
export const DEMO_RECORD = Object.freeze({
  id: "SIM-AP-PESO-001",
  date: "2026-12-01",
  machine: "SIM-INJ-01",
  shift: "1ºT",
  product: "SIM-TAMPA",
  approved: 95,
  scrap: 0,
  pnc: 5,
});
export const DEMO_EVIDENCE = "SIM-MED-001";
export function measurementResult(value) {
  if (!Number.isFinite(value)) throw Error("Medição ausente ou inválida.");
  return value >= DEMO_SPEC.lower && value <= DEMO_SPEC.upper
    ? "Dentro dos limites"
    : "Fora dos limites";
}
export function openWeightDemo(at = new Date().toISOString()) {
  const day = localDate(new Date(at));
  return createPncCase(
    DEMO_RECORD,
    {
      lot: DEMO_LOT,
      defect: "Peso acima do limite superior nas cinco peças medidas",
      requirement:
        "SIM-DES-01 rev.A · 19,5 ≤ peso ≤ 20,5 g · critério didático",
      owner: "QE — personagem simulado",
      location: "SIM-QUARENTENA-01",
      openDate: day,
      dueDate: day,
      actor: "Inspeção — personagem simulado",
      reason:
        "Cinco peças individualmente medidas e segregadas. Nenhuma inferência sobre peças não medidas.",
      evidence: DEMO_EVIDENCE,
      simulated: true,
    },
    { id: "PNC-SIM-PESO-001", at },
  );
}
export function decideWeightDemo(c, p, at = new Date().toISOString()) {
  return decidePnc(
    c,
    {
      ...p,
      quantity: 5,
      kind: "scrap",
      criteria:
        "SIM-DES-01 rev.A: 19,5 ≤ peso ≤ 20,5 g; descarte previsto no procedimento simulado SIM-DISP-01 rev.A",
      result:
        "Pesos individuais: 20,8; 20,9; 20,7; 21,0; 20,8 g. Cinco acima de 20,5 g.",
    },
    { at },
  );
}
export function confirmWeightDemo(c, p, at = new Date().toISOString()) {
  return movePnc(c, c.batches[0]?.id, "discard", p, { at });
}
export function validateWeightDemo(c) {
  validatePncCase(c);
  if (
    c.id !== "PNC-SIM-PESO-001" ||
    c.lot !== DEMO_LOT ||
    c.recordSnapshot !== recordSnapshot(DEMO_RECORD) ||
    c.quantity !== 5 ||
    !c.simulated
  )
    throw Error("Dossiê não pertence à demonstração de peso.");
  return c;
}
export function weightEvidence(c) {
  if (c) validateWeightDemo(c);
  return {
    schemaVersion: 1,
    simulated: true,
    lot: DEMO_LOT,
    scope:
      "Sublote segregado de cinco peças, 100% medido. Dados e personagens fictícios. Sem inspeção industrial real.",
    specification: DEMO_SPEC,
    measurementRecord: DEMO_EVIDENCE,
    instrument: "SIM-BAL-01 — identificação fictícia, sem certificado real",
    decisionRule:
      "Comparação didática direta com limites inclusivos. Incerteza e regra de decisão metrológica industrial não avaliadas; não usar para liberar produto real.",
    measurements: DEMO_MEASUREMENTS.map((m) => ({
      ...m,
      result: measurementResult(m.value),
    })),
    record: DEMO_RECORD,
    case: c,
    balance: c ? pncSummary(c) : null,
    limitations:
      "Dados locais editáveis; nomes informados sem autenticação. Referências não equivalem a anexos ou assinaturas. Sem sincronização de equipe ou trilha inviolável.",
  };
}
