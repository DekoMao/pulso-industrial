// Modelo local de disposição. Não autentica responsáveis nem substitui liberação industrial.
export const STAGES = {
  judgment: "Aguardando julgamento",
  rework: "Aguardando retrabalho",
  inspection: "Aguardando reinspeção",
  failed: "Reinspeção reprovada",
  release: "Aguardando liberação",
  discard: "Aguardando descarte",
  closed: "Encerrado",
};
const nonempty = (x) => typeof x === "string" && x.trim().length > 0;
const integer = (x) => Number.isInteger(x) && x >= 0;
const fail = (message) => {
  throw new Error(message);
};
export function localDate(instant = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Manaus",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}
function dayNumber(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const n = Date.parse(s + "T12:00:00Z");
  return Number.isFinite(n) && new Date(n).toISOString().slice(0, 10) === s
    ? Math.floor(n / 86400000)
    : null;
}
export function aging(c, today = localDate()) {
  const opened = dayNumber(c.openDate),
    now = dayNumber(today),
    due = dayNumber(c.dueDate),
    done = c.closedDate ? dayNumber(c.closedDate) : null;
  return {
    days:
      opened !== null && now !== null
        ? Math.max(0, (done ?? now) - opened)
        : null,
    late:
      !c.closedDate && due !== null && now !== null
        ? Math.max(0, now - due)
        : 0,
  };
}
export function recordSnapshot(r) {
  return JSON.stringify([
    r.id,
    r.date,
    r.machine,
    r.shift,
    r.product,
    r.approved,
    r.scrap,
    r.pnc,
  ]);
}
function requireActorPayload(p) {
  for (const [k, l] of [
    ["actor", "Responsável"],
    ["reason", "Justificativa / resultado"],
    ["evidence", "Referência da evidência"],
  ])
    if (!nonempty(p[k])) fail(l + " é obrigatório.");
}
function log(c, action, p, at, meta) {
  return {
    ...c,
    history: [
      ...c.history,
      {
        id: `${c.id}-H${c.history.length + 1}`,
        action,
        actor: p.actor.trim(),
        reason: p.reason.trim(),
        evidence: p.evidence.trim(),
        at,
        ...meta,
      },
    ],
  };
}
export function createPncCase(
  r,
  p,
  { id, at = new Date().toISOString() } = {},
) {
  if (!r || !Number.isInteger(r.pnc) || r.pnc <= 0)
    fail("O apontamento precisa ter PNC original maior que zero.");
  for (const [k, l] of [
    ["lot", "Lote"],
    ["defect", "Defeito / motivo da segregação"],
    ["requirement", "Requisito e revisão"],
    ["owner", "Responsável pelo dossiê"],
    ["location", "Local de segregação"],
  ])
    if (!nonempty(p[k])) fail(l + " é obrigatório.");
  requireActorPayload(p);
  if (
    dayNumber(p.openDate) === null ||
    dayNumber(p.dueDate) === null ||
    p.dueDate < p.openDate
  )
    fail("Confira data de abertura e prazo.");
  const c = {
    schemaVersion: 1,
    id: id || crypto.randomUUID(),
    recordId: r.id,
    recordSnapshot: recordSnapshot(r),
    quantity: r.pnc,
    lot: p.lot.trim(),
    defect: p.defect.trim(),
    requirement: p.requirement.trim(),
    location: p.location.trim(),
    owner: p.owner.trim(),
    openDate: p.openDate,
    dueDate: p.dueDate,
    createdAt: at,
    simulated: p.simulated === true,
    batches: [],
    history: [],
    closedDate: null,
  };
  return log(c, "Segregação registrada", p, at, { quantity: r.pnc });
}
export function pncSummary(c) {
  let good = 0,
    reworked = 0,
    discarded = 0,
    allocated = 0;
  for (const b of c.batches || []) {
    allocated += b.quantity;
    if (b.stage === "released") {
      if (b.hadRework) reworked += b.quantity;
      else good += b.quantity;
    }
    if (b.stage === "discarded") discarded += b.quantity;
  }
  return {
    quantity: c.quantity,
    allocated,
    unassigned: c.quantity - allocated,
    good,
    reworked,
    discarded,
    pending: c.quantity - good - reworked - discarded,
    closed: good + reworked + discarded === c.quantity,
  };
}
export function caseStage(c) {
  const s = pncSummary(c);
  if (s.closed) return "closed";
  if (s.unassigned > 0) return "judgment";
  for (const stage of ["failed", "inspection", "rework", "release", "discard"])
    if (c.batches.some((b) => b.stage === stage)) return stage;
  return "judgment";
}
export function decidePnc(
  c,
  p,
  { at = new Date().toISOString(), batchId } = {},
) {
  requireActorPayload(p);
  const s = pncSummary(c);
  if (
    !Number.isInteger(p.quantity) ||
    p.quantity <= 0 ||
    p.quantity > s.unassigned
  )
    fail(
      "Quantidade deve ser inteira, positiva e limitada ao saldo sem decisão.",
    );
  if (!["good", "rework", "scrap"].includes(p.kind))
    fail("Disposição inválida.");
  if (!nonempty(p.criteria) || !nonempty(p.result))
    fail("Registre critério de aceitação e resultado da avaliação.");
  const batch = {
    id: batchId || `${c.id}-B${c.batches.length + 1}`,
    quantity: p.quantity,
    kind: p.kind,
    hadRework: false,
    stage:
      p.kind === "good"
        ? "release"
        : p.kind === "rework"
          ? "rework"
          : "discard",
    decision: {
      actor: p.actor,
      reason: p.reason,
      evidence: p.evidence,
      criteria: p.criteria,
      result: p.result,
      at,
    },
    execution: null,
    inspection: null,
    release: null,
    discard: null,
  };
  return log(
    { ...c, batches: [...c.batches, batch], closedDate: null },
    "Disposição registrada",
    p,
    at,
    { batchId: batch.id, quantity: p.quantity, kind: p.kind },
  );
}
export function movePnc(
  c,
  batchId,
  action,
  p,
  { at = new Date().toISOString() } = {},
) {
  requireActorPayload(p);
  const original = c.batches.find((b) => b.id === batchId);
  if (!original) fail("Parcela não encontrada.");
  const b = structuredClone(original),
    proof = {
      actor: p.actor.trim(),
      reason: p.reason.trim(),
      evidence: p.evidence.trim(),
      at,
    };
  if (action === "execute") {
    if (b.stage !== "rework")
      fail("Execução só é permitida após decisão de retrabalho.");
    b.hadRework = true;
    b.execution = proof;
    b.inspection = null;
    b.stage = "inspection";
  } else if (action === "inspect") {
    if (b.stage !== "inspection")
      fail("Execute o retrabalho antes da reinspeção.");
    if (!["approved", "rejected"].includes(p.result) || !nonempty(p.criteria))
      fail("Informe critério e resultado da reinspeção.");
    b.inspection = { ...proof, result: p.result, criteria: p.criteria };
    b.stage = p.result === "approved" ? "release" : "failed";
  } else if (action === "release") {
    if (b.stage !== "release")
      fail("A parcela ainda não está apta à liberação.");
    if (
      b.kind !== "good" &&
      (!b.hadRework || b.inspection?.result !== "approved")
    )
      fail("Retrabalho exige reinspeção aprovada antes da liberação.");
    b.release = proof;
    b.stage = "released";
  } else if (action === "discard") {
    if (b.stage !== "discard")
      fail("Registre a decisão de descarte antes da confirmação.");
    b.discard = proof;
    b.stage = "discarded";
  } else if (action === "repeat") {
    if (b.stage !== "failed")
      fail("Novo retrabalho exige reinspeção reprovada.");
    b.stage = "rework";
    b.inspection = null;
  } else if (action === "rejectToScrap") {
    if (b.stage !== "failed")
      fail("Redirecionamento exige reinspeção reprovada.");
    b.stage = "discard";
  } else fail("Transição desconhecida.");
  let next = {
    ...c,
    batches: c.batches.map((x) => (x.id === batchId ? b : x)),
  };
  next.closedDate = pncSummary(next).closed ? localDate(new Date(at)) : null;
  const labels = {
    execute: "Retrabalho executado",
    inspect: "Reinspeção registrada",
    release: "Liberação registrada",
    discard: "Descarte confirmado",
    repeat: "Novo retrabalho decidido",
    rejectToScrap: "Descarte após reprovação decidido",
  };
  return log(next, labels[action], p, at, {
    batchId,
    quantity: b.quantity,
    result: p.result || null,
  });
}
export function validatePncCase(c) {
  if (
    !c ||
    c.schemaVersion !== 1 ||
    !nonempty(c.id) ||
    !nonempty(c.recordId) ||
    !nonempty(c.recordSnapshot) ||
    !Number.isInteger(c.quantity) ||
    c.quantity <= 0 ||
    !Array.isArray(c.batches) ||
    !Array.isArray(c.history)
  )
    fail("Dossiê PNC inválido.");
  for (const k of ["lot", "defect", "requirement", "location", "owner"])
    if (!nonempty(c[k])) fail("Dossiê sem " + k);
  if (
    dayNumber(c.openDate) === null ||
    dayNumber(c.dueDate) === null ||
    c.dueDate < c.openDate
  )
    fail("Datas PNC inválidas.");
  if (c.batches.length > 10000 || c.history.length > 50000)
    fail("Dossiê acima dos limites.");
  for (const h of c.history) {
    requireActorPayload(h);
    if (!Number.isFinite(Date.parse(h.at)))
      fail("Data de movimentação inválida.");
  }
  const ids = new Set();
  for (const b of c.batches) {
    if (
      !b ||
      !Number.isInteger(b.quantity) ||
      b.quantity <= 0 ||
      !nonempty(b.id) ||
      ids.has(b.id) ||
      !["good", "rework", "scrap"].includes(b.kind) ||
      ![
        "rework",
        "inspection",
        "failed",
        "release",
        "discard",
        "released",
        "discarded",
      ].includes(b.stage)
    )
      fail("Parcela PNC inválida.");
    ids.add(b.id);
    if (b.kind === "good" && b.hadRework)
      fail("Parcela retrabalhada não pode ser conforme sem retrabalho.");
    for (const proof of [
      b.decision,
      b.execution,
      b.inspection,
      b.release,
      b.discard,
    ].filter(Boolean)) {
      requireActorPayload(proof);
      if (!Number.isFinite(Date.parse(proof.at)))
        fail("Data da evidência inválida.");
    }
    if (
      b.inspection &&
      (!nonempty(b.inspection.criteria) ||
        !["approved", "rejected"].includes(b.inspection.result))
    )
      fail("Reinspeção incompleta.");
    requireActorPayload(b.decision || {});
    if (!nonempty(b.decision.criteria) || !nonempty(b.decision.result))
      fail("Decisão sem avaliação.");
    if (
      b.kind === "good" &&
      ["rework", "inspection", "failed"].includes(b.stage)
    )
      fail("Parcela conforme não pode pular para retrabalho.");
    if (b.kind === "scrap" && !["discard", "discarded"].includes(b.stage))
      fail("Parcela de descarte em etapa inválida.");
    if (b.hadRework) {
      requireActorPayload(b.execution || {});
    }
    if (["inspection", "failed"].includes(b.stage) && !b.hadRework)
      fail("Etapa exige execução de retrabalho.");
    if (b.stage === "failed" && b.inspection?.result !== "rejected")
      fail("Reprovação sem reinspeção.");
    if (["release", "released"].includes(b.stage) && b.kind !== "good") {
      if (
        !b.hadRework ||
        b.inspection?.result !== "approved" ||
        !nonempty(b.inspection.criteria)
      )
        fail("Liberação sem reinspeção aprovada.");
      requireActorPayload(b.inspection);
    }
    if (b.stage === "released") requireActorPayload(b.release || {});
    if (b.stage === "discarded") requireActorPayload(b.discard || {});
  }
  if (pncSummary(c).closed && dayNumber(c.closedDate) === null)
    fail("Encerramento sem data de conclusão.");
  if (!pncSummary(c).closed && c.closedDate)
    fail("Dossiê pendente não pode ter data de encerramento.");
  if (pncSummary(c).unassigned < 0) fail("Parcelas excedem o PNC original.");
  return c;
}
export function projectPnc(records, cases) {
  return records.map((r) => {
    if (!(r.pnc > 0))
      return {
        ...r,
        pncTraceability: r.pnc === 0 ? "Sem PNC" : "Quantidade não informada",
      };
    const linked = cases.filter((c) => c.recordId === r.id);
    let error = null,
      c = linked[0];
    if (linked.length !== 1)
      error = linked.length
        ? "Dossiês PNC duplicados"
        : "PNC sem dossiê: legado numérico requer julgamento";
    else {
      try {
        validatePncCase(c);
        if (c.recordSnapshot !== recordSnapshot(r) || c.quantity !== r.pnc)
          error = "PNC: apontamento alterado após abertura do dossiê";
      } catch (e) {
        error = e.message;
      }
    }
    if (error)
      return {
        ...r,
        pncTechnicalError: error,
        pncTraceability: "Conferência pendente",
      };
    const s = pncSummary(c);
    return {
      ...r,
      pncGood: s.good,
      pncReworked: s.reworked,
      pncDiscarded: s.discarded,
      pncTechnicalError: s.pending
        ? "PNC aguardando julgamento, execução ou liberação"
        : null,
      pncTraceability: s.closed
        ? "Encerramento técnico registrado"
        : "Dossiê em andamento",
    };
  });
}
export function seedDemoCases(records, baseline) {
  // Only exact, known, untouched synthetic records receive synthetic example dossiers.
  const ref = new Map(baseline.map((r) => [r.id, recordSnapshot(r)]));
  return records
    .filter(
      (r) =>
        r.source === "Cenário simulado determinístico" &&
        ref.get(r.id) === recordSnapshot(r) &&
        r.pnc > 0,
    )
    .map((r, i) => {
      const p = {
        lot: `SIM-${r.date}-${r.machine}-${r.shift}`,
        defect: "Segregação simulada para estudo",
        requirement: "Critério didático SIM-Q-01, revisão 1",
        owner: "Qualidade — personagem simulado",
        location: "Área segregada — cenário simulado",
        openDate: r.date,
        dueDate: r.date,
        actor: "Inspetor simulado",
        reason: "EXEMPLO SIMULADO; sem inspeção industrial real.",
        evidence: "SIM-EVIDÊNCIA-" + r.id,
        simulated: true,
      };
      const opt = { id: "PNC-SIM-" + r.id, at: r.date + "T15:00:00Z" };
      let c = createPncCase(r, p, opt);
      if (i === 0) return c;
      for (const [kind, qty] of [
        ["good", r.pncGood],
        ["rework", r.pncReworked],
        ["scrap", r.pncDiscarded],
      ]) {
        if (qty <= 0) continue;
        const proof = {
          ...p,
          quantity: qty,
          kind,
          criteria: "Critério didático SIM-Q-01 rev.1",
          result: "Avaliação ilustrativa, sem medição real.",
        };
        c = decidePnc(c, proof, opt);
        const bid = c.batches.at(-1).id;
        if (kind === "good") c = movePnc(c, bid, "release", p, opt);
        if (kind === "scrap") c = movePnc(c, bid, "discard", p, opt);
        if (kind === "rework") {
          c = movePnc(c, bid, "execute", p, opt);
          c = movePnc(
            c,
            bid,
            "inspect",
            {
              ...p,
              result: "approved",
              criteria: "Critério didático SIM-Q-01 rev.1",
            },
            opt,
          );
          c = movePnc(c, bid, "release", p, opt);
        }
      }
      return c;
    });
}
export function validatePncImport(x) {
  if (
    !x ||
    x.schemaVersion !== 1 ||
    !Array.isArray(x.cases) ||
    x.cases.length > 10000
  )
    fail("Exportação PNC inválida ou acima do limite.");
  const ids = new Set(),
    records = new Set();
  for (const c of x.cases) {
    validatePncCase(c);
    if (ids.has(c.id) || records.has(c.recordId))
      fail("Dossiê ou vínculo duplicado.");
    ids.add(c.id);
    records.add(c.recordId);
  }
  return x.cases;
}
