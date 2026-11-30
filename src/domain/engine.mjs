export function calculate(r, p) {
  const errors = [];
  if (r.pncTechnicalError) errors.push(r.pncTechnicalError);
  const fields = [
    "approved",
    "scrap",
    "pnc",
    "reworkedApproved",
    "pncGood",
    "pncReworked",
    "pncDiscarded",
  ];
  if (
    !p ||
    !Number.isFinite(p.cycle) ||
    p.cycle <= 0 ||
    !Number.isInteger(p.cavities) ||
    p.cavities <= 0
  )
    errors.push("Cadastro de ciclo/cavidades incompleto");
  if (fields.some((k) => !Number.isInteger(r[k]) || r[k] < 0))
    errors.push("Conferir contagens e destinos PNC");
  if (
    !Number.isFinite(r.planned) ||
    r.planned <= 0 ||
    !Number.isFinite(r.stops) ||
    r.stops < 0 ||
    r.stops > r.planned
  )
    errors.push("Conferir tempos planejado/paradas");
  if (r.verified !== true)
    errors.push("Contagens e primeira passagem não conferidas");
  if (errors.length) return { errors, valid: false };
  const pending = r.pnc - r.pncGood - r.pncReworked - r.pncDiscarded;
  if (pending !== 0)
    errors.push(
      pending > 0
        ? "PNC aguardando destinação"
        : "Destinos PNC excedem o original",
    );
  if (r.reworkedApproved > r.approved)
    errors.push("Retrabalho supera aprovadas");
  const total = r.approved + r.scrap + r.pnc,
    good = r.approved - r.reworkedApproved + r.pncGood,
    operation = r.planned - r.stops;
  const idealTotal = (total * p.cycle) / p.cavities / 60,
    idealGood = (good * p.cycle) / p.cavities / 60;
  if (total > 0 && operation === 0)
    errors.push("Produção sem tempo de operação");
  const d = operation / r.planned,
    pf = operation > 0 ? idealTotal / operation : 0,
    q = idealTotal > 0 ? idealGood / idealTotal : null;
  if (pf > 1 + 1e-8)
    errors.push("Desempenho acima de 100%: revisar referência e contagem");
  return {
    errors,
    valid: errors.length === 0,
    total,
    good,
    pending,
    operation,
    planned: r.planned,
    idealTotal,
    idealGood,
    d,
    p: pf,
    q,
    oee: idealGood / r.planned,
  };
}
export function aggregate(records, products) {
  const results = records.map((r) => ({
    r,
    ...calculate(
      r,
      products.find((p) => p.code === r.product),
    ),
  }));
  const ids = new Map(),
    keys = new Map();
  const keyOf = (r) => [r.date, r.machine, r.shift].join("|");
  for (const x of results) {
    ids.set(x.r.id, (ids.get(x.r.id) || 0) + 1);
    const k = keyOf(x.r);
    keys.set(k, (keys.get(k) || 0) + 1);
  }
  for (const x of results) {
    if (ids.get(x.r.id) > 1 || keys.get(keyOf(x.r)) > 1) {
      x.valid = false;
      x.errors.push(
        "ID duplicado ou mais de um produto no turno: dividir tempos",
      );
    }
  }
  const valid = results.filter((x) => x.valid),
    sum = (k) => valid.reduce((a, x) => a + x[k], 0),
    planned = sum("planned"),
    operation = sum("operation"),
    idealTotal = sum("idealTotal"),
    idealGood = sum("idealGood");
  return {
    results,
    valid: valid.length,
    count: records.length,
    d: planned ? operation / planned : null,
    p: operation ? idealTotal / operation : null,
    q: idealTotal ? idealGood / idealTotal : null,
    oee: planned ? idealGood / planned : null,
    planned,
    operation,
    idealTotal,
    idealGood,
  };
}
export function demo() {
  const products = [
    {
      code: "DM01",
      name: "Carcaça técnica",
      cycle: 27,
      cavities: 4,
      cost: 0.72,
    },
    {
      code: "DM02",
      name: "Tampa de proteção",
      cycle: 32,
      cavities: 2,
      cost: 0.93,
    },
    {
      code: "DM03",
      name: "Suporte injetado",
      cycle: 24,
      cavities: 1,
      cost: 0.48,
    },
  ];
  const records = [],
    scraps = [],
    events = [];
  const reasons = [
    "Contaminação",
    "Falha de preenchimento",
    "Bolhas",
    "Mancha superficial",
    "Rebarba",
    "Outros",
  ];
  for (let day = 1; day <= 30; day++)
    for (let m = 1; m <= 3; m++)
      for (let t = 1; t <= 3; t++) {
        const date = `2025-04-${String(day).padStart(2, "0")}`,
          machine = `S0${m}`,
          shift = `${t}ºT`,
          p = products[m - 1],
          planned = [500, 495, 445][t - 1],
          stops = 20 + ((day * 7 + m * 13 + t * 9) % 70),
          total = Math.floor(
            (((planned - stops) * 60 * p.cavities) / p.cycle) *
              (0.84 + ((day + m + t) % 12) / 100),
          ),
          scrap = Math.floor(total * (0.018 + ((day * m + t) % 7) / 1000)),
          pnc = 6 + ((day + t) % 9),
          reworkedApproved = (day + m) % 4,
          pncGood = Math.floor(pnc / 3),
          pncReworked = Math.floor(pnc / 3),
          pncDiscarded = pnc - pncGood - pncReworked,
          id = `D${day}-${m}-${t}`;
        records.push({
          id,
          date,
          machine,
          shift,
          product: p.code,
          name: p.name,
          approved: total - scrap - pnc,
          scrap,
          pnc,
          reworkedApproved,
          pncGood,
          pncReworked,
          pncDiscarded,
          planned,
          stops,
          verified: true,
          observed: null,
          source: "Cenário simulado determinístico",
        });
        scraps.push({
          id: "S" + id,
          date,
          machine,
          shift,
          product: p.code,
          name: p.name,
          reason: reasons[(day + m + t) % 6],
          code: "DEMO",
          quantity: scrap,
          cost: p.cost,
          source: "Simulado; scrap original, destinos PNC separados",
        });
        events.push({
          id: "P" + id,
          date,
          machine,
          shift,
          minutes: stops,
          code: "SIM",
          reason: "Parada simulada",
          start: null,
          end: null,
          source: "Duração simulada; sem horários observados",
        });
      }
  return { products, records, scraps, events };
}
export function validateImport(x) {
  if (
    !x ||
    !["products", "records", "scraps", "events"].every((k) =>
      Array.isArray(x[k]),
    )
  )
    throw Error("JSON exige products, records, scraps e events.");
  if (
    x.records.length > 10000 ||
    x.scraps.length > 50000 ||
    x.events.length > 50000 ||
    x.products.length > 2000
  )
    throw Error("Arquivo excede os limites desta versão.");
  for (const p of x.products)
    if (
      typeof p.code !== "string" ||
      typeof p.name !== "string" ||
      !Number.isFinite(p.cycle) ||
      p.cycle <= 0 ||
      !Number.isInteger(p.cavities) ||
      p.cavities <= 0 ||
      !Number.isFinite(p.cost) ||
      p.cost < 0
    )
      throw Error(
        "Cadastro inválido: código, nome, ciclo, cavidades e custo são obrigatórios.",
      );
  if (new Set(x.products.map((p) => p.code)).size !== x.products.length)
    throw Error("Código de produto duplicado.");
  for (const r of [...x.records, ...x.scraps, ...x.events])
    if (
      typeof r.id !== "string" ||
      typeof r.date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(r.date) ||
      typeof r.machine !== "string" ||
      !["1ºT", "2ºT", "3ºT"].includes(r.shift)
    )
      throw Error("Identificação, data, máquina ou turno inválidos.");
  for (const r of [...x.records, ...x.scraps, ...x.events]) {
    for (const k of ["source", "name", "reason", "product", "code"])
      if (r[k] !== undefined && typeof r[k] !== "string")
        throw Error("Campos de texto inválidos.");
    if (
      Number.isNaN(Date.parse(r.date + "T00:00:00Z")) ||
      new Date(r.date + "T00:00:00Z").toISOString().slice(0, 10) !== r.date
    )
      throw Error("Data de calendário inválida.");
  }
  for (const r of x.scraps)
    if (
      !Number.isInteger(r.quantity) ||
      r.quantity < 0 ||
      !Number.isFinite(r.cost) ||
      r.cost < 0 ||
      typeof r.reason !== "string"
    )
      throw Error("Scrap inválido.");
  for (const r of x.events)
    if (r.minutes !== null && (!Number.isFinite(r.minutes) || r.minutes < 0))
      throw Error("Duração de parada inválida.");
  return x;
}
