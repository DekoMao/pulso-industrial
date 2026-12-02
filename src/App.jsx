import React, { useState, useEffect, useRef } from "react";
import {
  Activity,
  LayoutDashboard,
  Database,
  SlidersHorizontal,
  ClipboardCheck,
  BookOpen,
  Settings2,
  Download,
  Upload,
  RotateCcw,
  Search,
  Plus,
  X,
  Check,
  AlertTriangle,
  ArrowUpRight,
  Clock,
  Boxes,
  ChevronRight,
} from "lucide-react";
import historical from "./data/historical.json";
import { aggregate, demo, validateImport } from "./domain/engine.mjs";
import { n, pct, money, date, sum, group } from "./utils/format.mjs";
import {
  FilterField,
  Field,
  InfoMark,
  Empty,
  Kpi,
  Panel,
  Trend,
  DataTable,
} from "./components/ui.jsx";
import Simulator from "./components/Simulator.jsx";
import Button from "./components/Button.jsx";
import PncDemo from "./components/PncDemo.jsx";
import PncControl from "./components/PncControl.jsx";
import { projectPnc, seedDemoCases, validatePncImport } from "./domain/pnc.mjs";
const tabs = [
  ["dashboard", "Visão operacional", LayoutDashboard],
  ["registros", "Bases de dados", Database],
  ["cadastros", "Cadastros", Settings2],
  ["simulador", "Laboratório OEE", SlidersHorizontal],
  ["pnc", "PNC e disposição", ClipboardCheck],
  ["demo-pnc", "Demonstração PNC", ClipboardCheck],
  ["acoes", "Plano de ações", ClipboardCheck],
  ["metodo", "Método e integridade", BookOpen],
];
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function download(name, data, type = "application/json") {
  const u = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 5000);
}
function csv(rows) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]);
  return (
    "\ufeff" +
    [keys, ...rows.map((r) => keys.map((k) => r[k] ?? ""))]
      .map((row) =>
        row.map((x) => '"' + String(x).replaceAll('"', '""') + '"').join(";"),
      )
      .join("\r\n")
  );
}
export default function App() {
  const [tab, setTab] = useState("dashboard"),
    [base, setBase] = useState("demo"),
    [data, setData] = useState(() => read("rgsp039-v1-data", demo())),
    [actions, setActions] = useState(() => read("rgsp039-v1-actions", [])),
    [machine, setMachine] = useState("Todas"),
    [shift, setShift] = useState("Todos"),
    [product, setProduct] = useState("Todos"),
    [from, setFrom] = useState("2025-04-01"),
    [to, setTo] = useState("2025-04-30"),
    [sub, setSub] = useState("records"),
    [query, setQuery] = useState(""),
    [page, setPage] = useState(0),
    [toast, setToast] = useState(""),
    [modal, setModal] = useState(null),
    [saveError, setSaveError] = useState("");
  const [pncCases, setPncCases] = useState(
    () =>
      read("pulso-v12-pnc", null) ??
      seedDemoCases(data.records, demo().records),
  );
  const upload = useRef();
  useEffect(() => {
    try {
      localStorage.setItem("pulso-v12-pnc", JSON.stringify(pncCases));
      localStorage.setItem("rgsp039-v1-data", JSON.stringify(data));
      localStorage.setItem("rgsp039-v1-actions", JSON.stringify(actions));
      setSaveError("");
    } catch {
      setSaveError(
        "Armazenamento local indisponível. Exporte uma cópia JSON para preservar as alterações.",
      );
    }
  }, [data, actions, pncCases]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(""), 6000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  useEffect(
    () => setPage(0),
    [query, sub, base, machine, shift, product, from, to],
  );
  const source = base === "historical" ? historical : data;
  const matches = (r) =>
    (machine === "Todas" || r.machine === machine) &&
    (shift === "Todos" || r.shift === shift) &&
    (product === "Todos" || r.product === product) &&
    (!from || r.date >= from) &&
    (!to || r.date <= to);
  const records = projectPnc(source.records, pncCases).filter(matches),
    scraps = source.scraps.filter(matches),
    events = source.events.filter(
      (r) =>
        (machine === "Todas" || r.machine === machine) &&
        (shift === "Todos" || r.shift === shift) &&
        (!from || r.date >= from) &&
        (!to || r.date <= to),
    );
  const agg = aggregate(records, source.products),
    machines = [
      ...new Set(
        [...source.records, ...source.scraps, ...source.events].map(
          (r) => r.machine,
        ),
      ),
    ].sort(),
    totalScrap = sum(scraps, "quantity"),
    scrapCost = scraps.reduce((a, r) => a + r.quantity * r.cost, 0),
    stopTotal = sum(events, "minutes"),
    validOee = base === "historical" ? null : agg.oee;
  const fault = group(scraps, "reason", "quantity"),
    byMachine = group(scraps, "machine", "quantity"),
    byDay = group(scraps, "date", "quantity").sort((a, b) =>
      a[0].localeCompare(b[0]),
    ),
    byProduct = group(scraps, "name", "quantity");
  const reset = () => {
    setMachine("Todas");
    setShift("Todos");
    setProduct("Todos");
    setFrom("2025-04-01");
    setTo("2025-04-30");
  };
  function switchBase(v) {
    setBase(v);
    reset();
    setQuery("");
  }
  function saveForm(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    try {
      if (modal === "product") {
        if (data.products.some((p) => p.code === f.code))
          throw Error("Código já cadastrado.");
        const p = {
          code: f.code.trim(),
          name: f.name.trim(),
          cycle: +f.cycle,
          cavities: +f.cavities,
          cost: +f.cost,
        };
        if (p.cycle <= 0 || !Number.isInteger(p.cavities) || p.cavities <= 0)
          throw Error("Confira ciclo e cavidades.");
        setData({ ...data, products: [...data.products, p] });
      } else if (modal === "action") {
        setActions([
          ...actions,
          {
            id: crypto.randomUUID(),
            title: f.title,
            machine: f.machine,
            owner: f.owner,
            deadline: f.deadline,
            status: "Em aberto",
            hypothesis: f.hypothesis,
            evidence: "",
          },
        ]);
      } else {
        const r = {
          id: modal?.id || crypto.randomUUID(),
          date: f.date,
          machine: f.machine,
          shift: f.shift,
          product: f.product,
          name: data.products.find((p) => p.code === f.product)?.name,
          source: "Registro manual do usuário",
          verified: f.verified === "on",
        };
        for (const k of [
          "approved",
          "scrap",
          "pnc",
          "reworkedApproved",
          "pncGood",
          "pncReworked",
          "pncDiscarded",
          "planned",
          "stops",
        ])
          r[k] =
            f[k] === ""
              ? ["pncGood", "pncReworked", "pncDiscarded"].includes(k) &&
                Number(f.pnc) === 0
                ? 0
                : null
              : +f[k];
        setData({
          ...data,
          records: modal?.id
            ? data.records.map((x) => (x.id === modal.id ? r : x))
            : [...data.records, r],
        });
      }
      setModal(null);
      setToast("Alteração salva neste navegador.");
    } catch (e) {
      setToast(e.message);
    }
  }
  async function importData(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 15e6) throw Error("Limite de importação: 15 MB.");
      const x = JSON.parse(await file.text());
      validateImport(x);
      const incomingPnc = x.pncCases
        ? validatePncImport({ schemaVersion: 1, cases: x.pncCases })
        : null;
      setData(x);
      if (incomingPnc) setPncCases(incomingPnc);
      switchBase("demo");
      setToast("Base de trabalho importada. Revise os resultados na apuração.");
    } catch (err) {
      setToast("Importação recusada: " + err.message);
    }
    e.target.value = "";
  }
  useEffect(() => {
    const close = (e) => {
      if (e.key === "Escape") setModal(null);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, []);
  const title = tabs.find((t) => t[0] === tab)?.[1];
  return (
    <div className="shell">
      <aside>
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setTab("dashboard");
          }}
        >
          <span className="brand-icon">
            <Activity size={26} />
          </span>
          <span>
            PULSO<span className="amber"> INDUSTRIAL</span>
            <small>OEE · QUALIDADE · PERDAS</small>
          </span>
        </a>
        <div className="nav-label">WORKSPACE / QUALIDADE</div>
        <nav>
          {tabs.map(([id, label, Icon]) => (
            <button
              key={id}
              className={tab === id ? "active" : ""}
              onClick={() => setTab(id)}
            >
              <Icon size={19} />
              <span>{label}</span>
              {tab === id && <ChevronRight size={15} />}
            </button>
          ))}
        </nav>
        <div className="aside-note">
          <span className="mini-label">DADOS COM CONTEXTO</span>
          <p>
            Do apontamento à decisão. Cada indicador tem uma base e um
            denominador.
          </p>
          <button onClick={() => setTab("metodo")}>
            Conhecer o método <BookOpen size={15} />
          </button>
        </div>
        <div className="profile">
          <div className="avatar">WU</div>
          <span>
            Wanderley Uchôa<small>Projetos independentes</small>
          </span>
          <span className="version">v1.3</span>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <span className="breadcrumb">
            Workspace <ChevronRight size={14} /> <b>{title}</b>
          </span>
          <span className="top-right">
            <span className="local-label">Armazenamento local</span>
            <div className="avatar small">WU</div>
          </span>
        </header>
        <main>
          <div className="page-head">
            <div>
              <span className="eyebrow">QUALIDADE · PROCESSOS · DADOS</span>
              <h1>{title}</h1>
              <p>
                {tab === "dashboard"
                  ? "Enxergue as perdas. Entenda a base. Priorize a próxima análise."
                  : "Explore as informações e mantenha as premissas à vista."}
              </p>
            </div>
            <div className="head-actions">
              <Button
                onClick={() =>
                  download(
                    "PulsoIndustrial_" +
                      (base === "historical" ? "historico" : "base-trabalho") +
                      ".json",
                    JSON.stringify(
                      {
                        ...source,
                        pncCases: base === "historical" ? [] : pncCases,
                      },
                      null,
                      2,
                    ),
                  )
                }
              >
                <Download size={16} />
                Exportar base
              </Button>
              <button
                className="btn primary"
                onClick={() => {
                  setTab("registros");
                  setSub("records");
                  if (base === "historical") switchBase("demo");
                  setModal("record");
                }}
              >
                <Plus size={17} />
                Novo apontamento
              </button>
            </div>
          </div>
          <div className={"notice " + (base === "historical" ? "warning" : "")}>
            <span className="notice-icon">
              {base === "historical" ? (
                <AlertTriangle size={19} />
              ) : (
                <Activity size={19} />
              )}
            </span>
            <div>
              <b>
                {base === "historical"
                  ? "Histórico parcial · Abril de 2025"
                  : "Base de trabalho · iniciada com dados simulados"}
              </b>
              <span>
                {base === "historical"
                  ? "Apontamentos e scrap têm coberturas diferentes. OEE histórico permanece N/D até a validação."
                  : "Cenário educacional, sem implementação ou resultado industrial atribuído. Alterações ficam neste navegador."}
              </span>
            </div>
            <select
              aria-label="Selecionar base"
              value={base}
              onChange={(e) => switchBase(e.target.value)}
            >
              <option value="demo">Demonstração / trabalho</option>
              {historical.records.length > 0 && (
                <option value="historical">Histórico parcial</option>
              )}
            </select>
          </div>
          {saveError && (
            <div role="alert" className="notice warning">
              {saveError}
            </div>
          )}
          {["dashboard", "registros"].includes(tab) && (
            <div className="filters">
              <FilterField label="Máquina">
                <select
                  aria-label="Máquina"
                  value={machine}
                  onChange={(e) => setMachine(e.target.value)}
                >
                  <option>Todas</option>
                  {machines.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </FilterField>
              <FilterField label="Turno">
                <select
                  aria-label="Turno"
                  value={shift}
                  onChange={(e) => setShift(e.target.value)}
                >
                  <option>Todos</option>
                  {["1ºT", "2ºT", "3ºT"].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </FilterField>
              <FilterField label="Produto">
                <select
                  aria-label="Produto"
                  value={product}
                  onChange={(e) => setProduct(e.target.value)}
                >
                  <option>Todos</option>
                  {source.products.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </FilterField>
              <FilterField label="De">
                <input
                  aria-label="Data inicial"
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
              </FilterField>
              <FilterField label="Até">
                <input
                  aria-label="Data final"
                  type="date"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
              </FilterField>
              <button
                className="icon-btn"
                aria-label="Limpar filtros"
                title="Limpar filtros"
                onClick={reset}
              >
                <RotateCcw size={18} />
              </button>
            </div>
          )}
          {from > to && (
            <p className="error">O início do período deve anteceder o fim.</p>
          )}
          {tab === "dashboard" && (
            <>
              <div className="section-line">
                <h2>Visão geral do período</h2>
                <span>
                  {base === "demo"
                    ? "CENÁRIO DEMONSTRATIVO"
                    : "REGISTROS HISTÓRICOS"}{" "}
                  · {date(from)} — {date(to)}
                </span>
              </div>
              <div className="kpi-grid">
                <Kpi
                  label="Scrap registrado"
                  value={n(totalScrap)}
                  unit="peças"
                  detail={`${n(scraps.length)} lançamentos de descarte`}
                  icon={Boxes}
                  tone="amber"
                />
                <Kpi
                  label="Custo do scrap"
                  value={money(scrapCost)}
                  detail="Quantidade × custo unitário cadastrado"
                  icon={ArrowUpRight}
                />
                <Kpi
                  label="Paradas registradas"
                  value={n(stopTotal)}
                  unit="min"
                  detail="Eventos; filtro de produto não se aplica"
                  icon={Clock}
                />
                <Kpi
                  label="Aprovadas apontadas"
                  value={n(sum(records, "approved"))}
                  unit="peças"
                  detail={
                    base === "historical"
                      ? "Cobertura parcial: não é produção mensal"
                      : "PNC original registrado separadamente"
                  }
                  icon={ClipboardCheck}
                />
              </div>
              <div className="oee-band">
                <div className="oee-main">
                  <span className="mini-label">OEE CONSOLIDADO</span>
                  <strong>{pct(validOee)}</strong>
                  <span>
                    {base === "historical"
                      ? "Validação histórica pendente"
                      : `${agg.valid} de ${agg.count} recortes válidos`}
                  </span>
                </div>
                <div className="oee-components">
                  {[
                    [
                      "Disponibilidade",
                      base === "historical" ? null : agg.d,
                      "Operação / tempo planejado",
                    ],
                    [
                      "Desempenho",
                      base === "historical" ? null : agg.p,
                      "Tempo ideal total / operação",
                    ],
                    [
                      "Qualidade ponderada",
                      base === "historical" ? null : agg.q,
                      "Tempo ideal bom / ideal total",
                    ],
                  ].map(([l, v, d]) => (
                    <div key={l}>
                      <span>{l}</span>
                      <b>{pct(v)}</b>
                      <div className="track">
                        <i
                          style={{ width: `${Math.min(100, (v || 0) * 100)}%` }}
                        />
                      </div>
                      <small>{d}</small>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => {
                    setTab("registros");
                    setSub("audit");
                  }}
                  className="oee-link"
                >
                  Ver apuração <ChevronRight size={16} />
                </button>
              </div>
              {base === "demo" && agg.valid < agg.count && (
                <p className="inline-warning">
                  <AlertTriangle size={16} /> OEE calculado apenas sobre
                  recortes válidos. Consulte as pendências nas bases.
                </p>
              )}
              <div className="chart-grid">
                <Panel
                  title="Onde o scrap se concentra"
                  subtitle="Quantidade por máquina · peças"
                  tag="MÁQUINAS"
                >
                  <div className="vertical-bars">
                    {byMachine.map(([m, v]) => (
                      <button
                        title={`${m}: ${n(v)} peças. Filtrar máquina.`}
                        key={m}
                        onClick={() => setMachine(machine === m ? "Todas" : m)}
                      >
                        <strong>{n(v)}</strong>
                        <div className="bar-slot">
                          <i
                            style={{
                              height: Math.max(
                                2,
                                (v /
                                  Math.max(...byMachine.map((x) => x[1]), 1)) *
                                  150,
                              ),
                            }}
                          />
                        </div>
                        <span>{m}</span>
                      </button>
                    ))}
                    {!byMachine.length && <Empty />}
                  </div>
                  <div className="chart-foot">
                    Base zero · clique em uma máquina para filtrar
                  </div>
                </Panel>
                <Panel
                  title="Prioridades de perda"
                  subtitle="Pareto de defeitos · participação sobre todo o scrap"
                  tag="TOP 5"
                >
                  <div className="pareto">
                    {fault.slice(0, 5).map(([name, v], i) => (
                      <div className="pareto-row" key={name}>
                        <span className="rank">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <div>
                          <div className="bar-label">
                            <span>{name}</span>
                            <b>
                              {n(v)}{" "}
                              <small>
                                {pct(totalScrap ? v / totalScrap : 0)} · acum.{" "}
                                {pct(
                                  totalScrap
                                    ? fault
                                        .slice(0, i + 1)
                                        .reduce((a, x) => a + x[1], 0) /
                                        totalScrap
                                    : 0,
                                )}
                              </small>
                            </b>
                          </div>
                          <div className="track">
                            <i
                              style={{
                                width: `${(v / (fault[0]?.[1] || 1)) * 100}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                    {!fault.length && <Empty />}
                  </div>
                </Panel>
                <Panel
                  title="Evolução do scrap"
                  subtitle="Quantidade diária · peças"
                  tag="ABR / 2025"
                >
                  <Trend rows={byDay} />
                </Panel>
                <Panel
                  title="Produtos com maior descarte"
                  subtitle="Ranking por quantidade registrada · peças"
                  tag="PRODUTOS"
                >
                  <div className="product-list">
                    {byProduct.slice(0, 5).map(([name, v]) => (
                      <div key={name}>
                        <span>{name}</span>
                        <b>{n(v)}</b>
                        <div className="track">
                          <i
                            style={{
                              width: `${(v / (byProduct[0]?.[1] || 1)) * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                    {!byProduct.length && <Empty />}
                  </div>
                </Panel>
              </div>
              <Panel
                title="Integridade antes do indicador"
                subtitle="O que esta base permite concluir"
              >
                <div className="integrity">
                  <div>
                    <Check size={20} />
                    <span>
                      <b>
                        {base === "historical"
                          ? "2.606 lançamentos de scrap reconciliados"
                          : "270 recortes no cenário inicial"}
                      </b>
                      <small>
                        {base === "historical"
                          ? "Total original de abril: 41.275 peças · R$ 35.010,29"
                          : "3 máquinas × 3 turnos × 30 dias; cadastros fictícios."}
                      </small>
                    </span>
                  </div>
                  <div>
                    <AlertTriangle size={20} />
                    <span>
                      <b>
                        {base === "historical"
                          ? "Sem taxa mensal de scrap ou OEE validado"
                          : "PNC sem encerramento bloqueia o recorte"}
                      </b>
                      <small>
                        {base === "historical"
                          ? "Aprovadas parciais não formam o denominador do scrap mensal."
                          : "Consulte PNC e disposição. Julgamento, execução, reinspeção e liberação têm registros separados."}
                      </small>
                    </span>
                  </div>
                </div>
              </Panel>
            </>
          )}
          {tab === "registros" && (
            <>
              <div className="toolbar">
                <div className="segmented">
                  {[
                    ["records", "Produção"],
                    ["scraps", "Scrap"],
                    ["events", "Paradas"],
                    ["audit", "Apuração"],
                  ].map(([v, l]) => (
                    <button
                      className={sub === v ? "selected" : ""}
                      onClick={() => setSub(v)}
                      key={v}
                    >
                      {l}
                    </button>
                  ))}
                </div>
                <div className="head-actions">
                  <label className="search">
                    <Search size={16} />
                    <input
                      placeholder="Pesquisar registros"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </label>
                  <button
                    className="btn"
                    onClick={() => upload.current.click()}
                  >
                    <Upload size={16} />
                    Importar JSON
                  </button>
                  <input
                    hidden
                    type="file"
                    accept="application/json,.json"
                    ref={upload}
                    onChange={importData}
                  />
                </div>
              </div>
              <Panel
                title={
                  sub === "audit"
                    ? "Apuração por recorte"
                    : "Registros e evidências"
                }
                subtitle="Vazios permanecem N/D. A base histórica é preservada para consulta."
                action={
                  <button
                    className="btn"
                    onClick={() =>
                      download(
                        `PulsoIndustrial_${sub}.csv`,
                        csv(
                          sub === "audit"
                            ? agg.results.map((x) => ({
                                id: x.r.id,
                                status: x.valid
                                  ? "Válido"
                                  : x.errors.join(" | "),
                                D: x.d,
                                P: x.p,
                                Q: x.q,
                                OEE: x.valid ? x.oee : null,
                              }))
                            : sub === "records"
                              ? records
                              : sub === "scraps"
                                ? scraps
                                : events,
                        ),
                        "text/csv;charset=utf-8",
                      )
                    }
                  >
                    Exportar CSV
                  </button>
                }
              >
                <DataTable
                  rows={(sub === "audit"
                    ? agg.results.map((x) => ({
                        ...x.r,
                        status: x.valid ? "Válido" : x.errors.join(" · "),
                        oee: x.valid ? x.oee : null,
                      }))
                    : sub === "records"
                      ? records
                      : sub === "scraps"
                        ? scraps
                        : events
                  ).filter((r) =>
                    JSON.stringify(r)
                      .toLowerCase()
                      .includes(query.toLowerCase()),
                  )}
                  type={sub}
                  page={page}
                  setPage={setPage}
                  edit={
                    base === "demo" && sub === "records"
                      ? (r) => setModal(r)
                      : null
                  }
                />
              </Panel>
            </>
          )}
          {tab === "cadastros" && (
            <Panel
              title="Referências de produto"
              subtitle="O ciclo padrão é por injeção; cavidades convertem o ciclo em segundos por peça."
              action={
                base === "demo" && (
                  <button
                    className="btn primary"
                    onClick={() => setModal("product")}
                  >
                    <Plus size={16} />
                    Adicionar produto
                  </button>
                )
              }
            >
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      {[
                        "Código",
                        "Produto",
                        "Ciclo padrão",
                        "Cavidades",
                        "Ideal por peça",
                        "Custo unitário",
                        "Origem",
                      ].map((x) => (
                        <th key={x}>{x}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {source.products.map((p) => (
                      <tr key={p.code}>
                        <td className="mono">{p.code}</td>
                        <td>{p.name}</td>
                        <td>{n(p.cycle, 1)} s/injeção</td>
                        <td>{n(p.cavities)}</td>
                        <td>
                          {p.cycle && p.cavities
                            ? n(p.cycle / p.cavities, 2) + " s/peça"
                            : "N/D"}
                        </td>
                        <td>{money(p.cost)}</td>
                        <td className="source-cell">
                          {p.source || "Simulado / cadastro local"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}
          {tab === "simulador" && <Simulator />}
          {tab === "demo-pnc" && <PncDemo />}
          {tab === "pnc" && (
            <PncControl
              records={data.records}
              cases={pncCases}
              onChange={setPncCases}
              notify={setToast}
            />
          )}
          {tab === "acoes" && (
            <>
              <div className="notice">
                <InfoMark />
                <div>
                  <b>Investigar antes de afirmar a causa</b>
                  <span>
                    Hipóteses, evidências e decisões têm campos separados.
                    Nenhuma ação é concluída automaticamente pelo ranking de
                    scrap.
                  </span>
                </div>
              </div>
              <Panel
                title="Plano de investigação e ações"
                subtitle="Registro independente dos filtros operacionais · salvo neste navegador"
                action={
                  <button
                    className="btn primary"
                    onClick={() => setModal("action")}
                  >
                    <Plus size={16} />
                    Nova ação
                  </button>
                }
              >
                {actions.length ? (
                  <div className="action-list">
                    {actions.map((a) => (
                      <article key={a.id}>
                        <div className="action-top">
                          <h3>{a.title}</h3>
                          <select
                            aria-label={"Status de " + a.title}
                            value={a.status}
                            onChange={(e) => {
                              if (
                                e.target.value === "Concluída" &&
                                !a.evidence.trim()
                              ) {
                                setToast(
                                  "Registre a evidência de verificação antes de concluir.",
                                );
                                return;
                              }
                              setActions(
                                actions.map((x) =>
                                  x.id === a.id
                                    ? { ...x, status: e.target.value }
                                    : x,
                                ),
                              );
                            }}
                          >
                            {[
                              "Em aberto",
                              "Em investigação",
                              "Em execução",
                              "Concluída",
                            ].map((s) => (
                              <option key={s}>{s}</option>
                            ))}
                          </select>
                        </div>
                        <p>
                          {a.machine || "Máquina não definida"} · {a.owner} ·
                          Prazo: {date(a.deadline)}
                        </p>
                        <p>
                          <b>Hipótese a verificar:</b>{" "}
                          {a.hypothesis || "Ainda não registrada"}
                        </p>
                        <label>
                          Evidência de verificação
                          <textarea
                            value={a.evidence}
                            onChange={(e) =>
                              setActions(
                                actions.map((x) =>
                                  x.id === a.id
                                    ? {
                                        ...x,
                                        evidence: e.target.value,
                                        status:
                                          x.status === "Concluída" &&
                                          !e.target.value.trim()
                                            ? "Em investigação"
                                            : x.status,
                                      }
                                    : x,
                                ),
                              )
                            }
                            placeholder="Registre o teste, resultado, data e referência da evidência."
                          />
                        </label>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="empty-large">
                    <ClipboardCheck size={36} />
                    <h3>Nenhuma ação registrada</h3>
                    <p>
                      Comece por uma perda observada. Registre a hipótese e o
                      teste necessário.
                    </p>
                    <button className="btn" onClick={() => setModal("action")}>
                      Criar primeira ação
                    </button>
                  </div>
                )}
              </Panel>
              <button
                className="btn"
                onClick={() =>
                  download(
                    "PulsoIndustrial_acoes.json",
                    JSON.stringify(actions, null, 2),
                  )
                }
              >
                <Download size={16} />
                Exportar ações
              </button>
            </>
          )}
          {tab === "metodo" && (
            <div className="method-grid">
              <Panel
                title="Como o OEE é calculado"
                subtitle="Consolidação ponderada por tempo ideal"
              >
                <div className="formulas">
                  <p>
                    <b>D</b>
                    <span>Σ tempo de operação / Σ tempo planejado</span>
                  </p>
                  <p>
                    <b>P</b>
                    <span>Σ tempo ideal total / Σ tempo de operação</span>
                  </p>
                  <p>
                    <b>Q</b>
                    <span>Σ tempo ideal bom / Σ tempo ideal total</span>
                  </p>
                  <p>
                    <b>OEE</b>
                    <span>
                      Σ tempo ideal bom / Σ tempo planejado = D × P × Q
                    </span>
                  </p>
                </div>
                <p>
                  Tempo ideal por peça = ciclo padrão (s/injeção) / cavidades.
                  Converter segundos para minutos antes de comparar com os
                  tempos apontados.
                </p>
                <p>
                  A qualidade consolidada é ponderada por tempo ideal. Em mix de
                  produtos com ciclos diferentes, pode diferir da proporção
                  simples de peças boas.
                </p>
              </Panel>
              <Panel
                title="PNC, scrap e primeira passagem"
                subtitle="Sem somar duas vezes a mesma peça"
              >
                <ul className="method-list">
                  <li>
                    Total distinto = aprovadas originais + scrap original + PNC
                    original.
                  </li>
                  <li>
                    Boas na primeira passagem = aprovadas − aprovadas
                    retrabalhadas + PNC confirmadas boas sem retrabalho.
                  </li>
                  <li>
                    PNC original = conformes liberadas sem retrabalho +
                    retrabalhadas e liberadas + descartadas com confirmação +
                    sem encerramento.
                  </li>
                  <li>
                    O scrap do dashboard é o descarte original registrado;
                    destinação posterior de PNC fica no recorte e não é
                    adicionada automaticamente ao histórico de scrap.
                  </li>
                </ul>
              </Panel>
              <Panel
                title="Bloqueios de integridade"
                subtitle="O que exige conferência"
              >
                <ul className="method-list">
                  <li>
                    Vazio não significa zero. Contagens desconhecidas bloqueiam
                    o recorte.
                  </li>
                  <li>
                    PNC sem dossiê ou sem encerramento técnico, tempos
                    inconsistentes, cadastro incompleto e desempenho acima de
                    100% bloqueiam o recorte.
                  </li>
                  <li>
                    Um produto por turno nesta versão. Mais de um exige dividir
                    tempos; turnos duplicados são bloqueados.
                  </li>
                  <li>
                    Turno validado sem produção mantém o tempo planejado no
                    denominador.
                  </li>
                  <li>
                    OEE exibido sobre os recortes válidos, com cobertura
                    explícita; a base histórica permanece N/D.
                  </li>
                </ul>
              </Panel>
              <Panel
                title="Origem e limites desta versão"
                subtitle="Aplicação reconstruída a partir do código fornecido"
              >
                <p>
                  Histórico: quando disponível na instalação privada, permanece
                  separado da demonstração e exige conferência de cobertura e
                  referências. Dados históricos de empresas não integram a
                  distribuição do portfólio.
                </p>
                <p>
                  Paradas: duração por evento registrado; sobreposições e
                  intervalos incompletos exigem revisão. O filtro de produto não
                  é aplicado às paradas porque não há vínculo comprovado entre
                  evento e produto.
                </p>
                <p>
                  Demonstração: cenário determinístico identificado como
                  simulado, com cadastros fictícios. Não demonstra resultado de
                  cliente, causa de falha ou ganho obtido.
                </p>
                <p>
                  Dados editáveis ficam no navegador, sem banco compartilhado,
                  autenticação de equipe ou sincronização com Excel. Exporte
                  JSON para cópia e transferência. Limites de importação: 15 MB;
                  10 mil recortes.
                </p>
              </Panel>
            </div>
          )}
          <footer>
            <span>
              Pulso Industrial <b>OEE · Qualidade · Perdas</b>
            </span>
            <span>Qualidade que se Aplica · Projetos independentes</span>
            <span>Contagens, premissas e evidências.</span>
          </footer>
        </main>
      </div>
      {toast && (
        <div className="toast" role="status">
          {toast}
          <button onClick={() => setToast("")} aria-label="Fechar aviso">
            <X size={17} />
          </button>
        </div>
      )}
      {modal && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModal(null);
          }}
        >
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div className="panel-head">
              <h2 id="modal-title">
                {modal === "product"
                  ? "Adicionar produto"
                  : modal === "action"
                    ? "Nova ação de investigação"
                    : modal?.id
                      ? "Editar apontamento"
                      : "Novo apontamento"}
              </h2>
              <button
                className="icon-btn"
                aria-label="Fechar formulário"
                onClick={() => setModal(null)}
              >
                <X />
              </button>
            </div>
            <form onSubmit={saveForm}>
              {modal === "product" ? (
                <div className="form-grid">
                  <Field name="code" label="Código único" required />
                  <Field name="name" label="Nome do produto" required />
                  <Field
                    name="cycle"
                    label="Ciclo padrão (s/injeção)"
                    type="number"
                    step="any"
                    min="0.001"
                    required
                  />
                  <Field
                    name="cavities"
                    label="Cavidades de referência"
                    type="number"
                    min="1"
                    required
                  />
                  <Field
                    name="cost"
                    label="Custo unitário (R$)"
                    type="number"
                    step="any"
                    min="0"
                    required
                  />
                </div>
              ) : modal === "action" ? (
                <div className="form-grid">
                  <Field name="title" label="Problema observado" required />
                  <Field name="machine" label="Máquina / processo" />
                  <Field name="owner" label="Responsável" required />
                  <Field name="deadline" label="Prazo" type="date" required />
                  <label className="span-two">
                    Hipótese a verificar
                    <textarea name="hypothesis" />
                  </label>
                </div>
              ) : (
                <>
                  <p className="muted">
                    O apontamento registra contagens. Os destinos PNC são
                    controlados na tela PNC e disposição; os valores anteriores
                    são preservados para referência. O registro de scrap e o
                    registro de paradas são bases independentes, importadas via
                    JSON; este formulário não cria eventos nessas bases.
                  </p>
                  <div className="form-grid">
                    <Field
                      name="date"
                      label="Data operacional"
                      type="date"
                      value={modal.date || "2025-04-01"}
                      required
                    />
                    <Field
                      name="machine"
                      label="Máquina"
                      value={modal.machine || "S01"}
                      required
                    />
                    <label>
                      Turno
                      <select name="shift" defaultValue={modal.shift || "1ºT"}>
                        {["1ºT", "2ºT", "3ºT"].map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Produto
                      <select
                        name="product"
                        defaultValue={modal.product}
                        required
                      >
                        {data.products.map((p) => (
                          <option key={p.code} value={p.code}>
                            {p.code} · {p.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    {[
                      ["planned", "Tempo planejado (min)"],
                      ["stops", "Paradas no recorte (min)"],
                      ["approved", "Aprovadas originais (peças)"],
                      ["scrap", "Scrap original (peças)"],
                      ["pnc", "PNC original (peças)"],
                      ["reworkedApproved", "Aprovadas com retrabalho (peças)"],
                      ["pncGood", "PNC boas sem retrabalho (peças)"],
                      ["pncReworked", "PNC retrabalhadas (peças)"],
                      ["pncDiscarded", "PNC descartadas (peças)"],
                    ].map(([k, l]) => (
                      <Field
                        key={k}
                        name={k}
                        label={l}
                        readOnly={[
                          "pncGood",
                          "pncReworked",
                          "pncDiscarded",
                        ].includes(k)}
                        title={
                          ["pncGood", "pncReworked", "pncDiscarded"].includes(k)
                            ? "Registre os destinos na tela PNC e disposição"
                            : undefined
                        }
                        type="number"
                        min="0"
                        step={["planned", "stops"].includes(k) ? "any" : "1"}
                        value={modal[k] ?? ""}
                      />
                    ))}
                    <label className="check span-two">
                      <input
                        type="checkbox"
                        name="verified"
                        defaultChecked={modal.verified}
                      />
                      Conferi contagens, vazios, referência e primeira passagem.
                    </label>
                  </div>
                </>
              )}
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn"
                  onClick={() => setModal(null)}
                >
                  Cancelar
                </button>
                <button className="btn primary">Salvar</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
