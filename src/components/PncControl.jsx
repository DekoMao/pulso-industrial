import React, { useState, useRef } from "react";
import {
  Plus,
  Download,
  Upload,
  Search,
  AlertTriangle,
  ClipboardCheck,
  Clock,
  Layers,
  X,
} from "lucide-react";
import { Panel, Field } from "./ui.jsx";
import { n, date } from "../utils/format.mjs";
import {
  STAGES,
  localDate,
  createPncCase,
  decidePnc,
  movePnc,
  pncSummary,
  caseStage,
  aging,
  validatePncImport,
} from "../domain/pnc.mjs";
const batchLabel = {
  rework: "Aguardando retrabalho",
  inspection: "Aguardando reinspeção",
  failed: "Reinspeção reprovada",
  release: "Aguardando liberação",
  discard: "Aguardando descarte",
  released: "Liberada",
  discarded: "Descarte confirmado",
};
const kindLabel = {
  good: "Confirmada conforme, sem retrabalho",
  rework: "Retrabalho",
  scrap: "Descarte",
};
function exportPnc(cases) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify({ schemaVersion: 1, cases }, null, 2)], {
      type: "application/json",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "PulsoIndustrial_Dossies_PNC.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function PncControl({ records, cases, onChange, notify }) {
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("Todos"),
    [mode, setMode] = useState("list"),
    [selected, setSelected] = useState(cases[0]?.id || null),
    [modal, setModal] = useState(null),
    [recordId, setRecordId] = useState(""),
    [page, setPage] = useState(0);
  const file = useRef();
  const c = cases.find((x) => x.id === selected),
    record = c && records.find((r) => r.id === c.recordId),
    s = c && pncSummary(c);
  const available = records.filter(
    (r) => r.pnc > 0 && !cases.some((c) => c.recordId === r.id),
  );
  const visible = cases.filter(
    (c) =>
      (filter === "Todos" ||
        (filter === "Abertos"
          ? !pncSummary(c).closed
          : filter === "Encerrados"
            ? pncSummary(c).closed
            : aging(c).late > 0)) &&
      [c.id, c.recordId, c.lot, c.defect, c.owner]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const totals = cases.reduce(
    (a, c) => {
      const s = pncSummary(c);
      a.pending += s.pending;
      a.closed += s.closed ? 1 : 0;
      a.late += aging(c).late > 0 ? 1 : 0;
      return a;
    },
    { pending: 0, closed: 0, late: 0 },
  );
  function apply(updated) {
    onChange(cases.map((x) => (x.id === updated.id ? updated : x)));
    setModal(null);
    notify("Movimentação registrada neste navegador.");
  }
  function submit(e) {
    e.preventDefault();
    const p = Object.fromEntries(new FormData(e.target));
    try {
      if (modal?.type === "create") {
        const r = records.find((r) => r.id === p.recordId);
        if (cases.some((c) => c.recordId === p.recordId))
          throw Error("O apontamento já possui dossiê.");
        const x = createPncCase(r, p);
        onChange([...cases, x]);
        setSelected(x.id);
        setModal(null);
        notify(
          "Segregação registrada; julgamento e destinos permanecem pendentes.",
        );
      } else if (modal?.type === "decide")
        apply(decidePnc(c, { ...p, quantity: Number(p.quantity) }));
      else apply(movePnc(c, modal.batchId, modal.action, p));
    } catch (err) {
      notify(err.message);
    }
  }
  async function importPnc(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      if (f.size > 8e6) throw Error("Limite do arquivo PNC: 8 MB.");
      const imported = validatePncImport(JSON.parse(await f.text()));
      const ids = new Set(cases.map((c) => c.id)),
        linked = new Set(cases.map((c) => c.recordId));
      for (const c of imported) {
        if (ids.has(c.id) || linked.has(c.recordId))
          throw Error(
            "Importação contém dossiê já registrado. A mesclagem não sobrescreve decisões existentes.",
          );
        if (!records.some((r) => r.id === c.recordId))
          throw Error("Há dossiê sem apontamento na base atual.");
      }
      onChange([...cases, ...imported]);
      notify(
        "Dossiês importados. Confira vínculo e evidências; identidades não foram autenticadas.",
      );
    } catch (err) {
      notify("Importação PNC recusada: " + err.message);
    }
    e.target.value = "";
  }
  return (
    <>
      <div className="notice warning">
        <AlertTriangle size={22} />
        <div>
          <b>Decisão humana, com resultado e referência de evidência</b>
          <span>
            O sistema verifica transições e quantidades. Responsáveis são
            informados manualmente, sem autenticação ou assinatura. Histórico
            local editável, sem garantia de imutabilidade. Esta tela tem filtros
            próprios.
          </span>
        </div>
      </div>
      <div className="pnc-kpis">
        {[
          ["Dossiês registrados", cases.length],
          ["Peças sem encerramento", totals.pending],
          ["Dossiês encerrados", totals.closed],
          ["Prazos vencidos", totals.late],
        ].map(([l, v]) => (
          <div className="kpi" key={l}>
            <span>{l}</span>
            <strong>{n(v)}</strong>
          </div>
        ))}
      </div>
      {available.length > 0 && (
        <div className="notice warning">
          <AlertTriangle size={20} />
          <div>
            <b>{available.length} apontamentos com PNC ainda sem dossiê</b>
            <span>
              Os destinos numéricos anteriores são preservados, mas não
              comprovam julgamento. Esses recortes ficam fora do OEE até o
              registro técnico.
            </span>
          </div>
        </div>
      )}
      <div className="toolbar">
        <div className="head-actions">
          <button
            className="btn primary"
            onClick={() => {
              setRecordId(available[0]?.id || "");
              setModal({ type: "create" });
            }}
          >
            <Plus size={16} />
            Registrar PNC
          </button>
          <button className="btn" onClick={() => exportPnc(cases)}>
            <Download size={16} />
            Exportar dossiês
          </button>
          <button className="btn" onClick={() => file.current.click()}>
            <Upload size={16} />
            Importar dossiês
          </button>
          <input
            hidden
            ref={file}
            type="file"
            accept=".json,application/json"
            onChange={importPnc}
          />
        </div>
        <div className="segmented">
          <button
            className={mode === "list" ? "selected" : ""}
            onClick={() => setMode("list")}
          >
            Lista
          </button>
          <button
            className={mode === "board" ? "selected" : ""}
            onClick={() => setMode("board")}
          >
            Por etapa
          </button>
        </div>
      </div>
      <div className="pnc-filters">
        <label className="search">
          <Search size={16} />
          <input
            aria-label="Pesquisar PNC"
            placeholder="Lote, defeito ou responsável"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
          />
        </label>
        <select
          aria-label="Filtrar situação PNC"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(0);
          }}
        >
          {["Todos", "Abertos", "Encerrados", "Atrasados"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      {mode === "list" ? (
        <Panel
          title="Dossiês de PNC"
          subtitle="Rastreabilidade por apontamento e lote · datas em dias corridos, referência Manaus"
        >
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {[
                    "Dossiê / lote",
                    "Apontamento",
                    "Etapa atual",
                    "Pendentes",
                    "Responsável",
                    "Prazo",
                  ].map((l) => (
                    <th key={l}>{l}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.slice(page * 12, page * 12 + 12).map((x) => (
                  <tr key={x.id}>
                    <td>
                      <button
                        className="text-btn"
                        onClick={() => setSelected(x.id)}
                      >
                        {x.id}
                      </button>
                      <small className="pnc-block">
                        {x.lot}
                        {x.simulated ? " · SIMULADO" : ""}
                      </small>
                    </td>
                    <td>{x.recordId}</td>
                    <td>{STAGES[caseStage(x)]}</td>
                    <td>{n(pncSummary(x).pending)}</td>
                    <td>{x.owner}</td>
                    <td>
                      {date(x.dueDate)}
                      {aging(x).late > 0 && (
                        <span className="pnc-danger">
                          {aging(x).late} dias vencidos
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {visible.length === 0 && (
              <p className="empty">Nenhum dossiê neste filtro.</p>
            )}
          </div>
          <div className="pagination">
            <span>{visible.length} dossiês</span>
            <div>
              <button
                className="btn"
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
              >
                Anterior
              </button>
              <button
                className="btn"
                disabled={(page + 1) * 12 >= visible.length}
                onClick={() => setPage(page + 1)}
              >
                Próxima
              </button>
            </div>
          </div>
        </Panel>
      ) : (
        <div className="pnc-board">
          {Object.entries(STAGES).map(([stage, label]) => {
            const list = visible.filter((c) => caseStage(c) === stage);
            return (
              <section key={stage}>
                <h3>
                  {label}
                  <small>{list.length}</small>
                </h3>
                {list.slice(0, 8).map((c) => (
                  <button
                    className="pnc-card"
                    key={c.id}
                    onClick={() => setSelected(c.id)}
                  >
                    <b>{c.id}</b>
                    <span>{c.lot}</span>
                    <span>{n(pncSummary(c).pending)} peças pendentes</span>
                  </button>
                ))}
                {list.length > 8 && (
                  <p className="muted">
                    Mais {list.length - 8} dossiês. Use a lista ou a pesquisa.
                  </p>
                )}
              </section>
            );
          })}
        </div>
      )}
      {c && (
        <Panel
          title={"Dossiê " + c.id}
          subtitle={
            c.simulated
              ? "EXEMPLO SIMULADO · personagens e evidências fictícios"
              : "Registro manual local · julgamento realizado pelo responsável informado"
          }
          action={
            <button
              className="icon-btn"
              aria-label="Fechar detalhe PNC"
              onClick={() => setSelected(null)}
            >
              <X size={17} />
            </button>
          }
        >
          <div className="pnc-detail">
            <div className="pnc-definition">
              <p>
                <b>Lote</b>
                {c.lot}
              </p>
              <p>
                <b>Produto / apontamento</b>
                {record?.name || "Apontamento ausente na base"} · {c.recordId}
              </p>
              <p>
                <b>Motivo da segregação</b>
                {c.defect}
              </p>
              <p>
                <b>Requisito / revisão</b>
                {c.requirement}
              </p>
              <p>
                <b>Local de segregação</b>
                {c.location}
              </p>
              <p>
                <b>Responsável / idade</b>
                {c.owner} · {aging(c).days ?? "N/D"} dias corridos
              </p>
            </div>
            <div className="pnc-balance">
              {[
                ["PNC original", c.quantity],
                ["Sem decisão", s.unassigned],
                ["Conformes sem retrabalho liberadas", s.good],
                ["Retrabalhadas e liberadas", s.reworked],
                ["Descarte confirmado", s.discarded],
                ["Sem encerramento", s.pending],
              ].map(([l, v]) => (
                <p key={l}>
                  <span>{l}</span>
                  <b>{n(v)} peças</b>
                </p>
              ))}
            </div>
            {record &&
              c.recordSnapshot !==
                JSON.stringify([
                  record.id,
                  record.date,
                  record.machine,
                  record.shift,
                  record.product,
                  record.approved,
                  record.scrap,
                  record.pnc,
                ]) && (
                <p className="pnc-danger">
                  O apontamento mudou após a abertura. A integração com OEE está
                  bloqueada; confira o vínculo antes de usar o resultado.
                </p>
              )}
            {s.unassigned > 0 && (
              <button
                className="btn primary"
                onClick={() => setModal({ type: "decide" })}
              >
                Registrar decisão para {n(s.unassigned)} peças
              </button>
            )}
            <p className="muted">
              Parcela = grupo distinto de peças. Execute a sequência sem contar
              a mesma peça novamente. Liberação e descarte exigem confirmação
              própria.
            </p>
            <div className="pnc-batches">
              {c.batches.map((b) => (
                <article key={b.id}>
                  <div className="action-top">
                    <h3>
                      {n(b.quantity)} peças · {kindLabel[b.kind]}
                    </h3>
                    <span className="tag">{batchLabel[b.stage]}</span>
                  </div>
                  <p>
                    Critério: {b.decision.criteria}
                    <br />
                    Avaliação: {b.decision.result}
                    <br />
                    Evidência: {b.decision.evidence}
                  </p>
                  <div className="head-actions">
                    {b.stage === "rework" && (
                      <StepButton
                        label="Registrar execução"
                        action="execute"
                        b={b}
                        setModal={setModal}
                      />
                    )}{" "}
                    {b.stage === "inspection" && (
                      <StepButton
                        label="Registrar reinspeção"
                        action="inspect"
                        b={b}
                        setModal={setModal}
                      />
                    )}{" "}
                    {b.stage === "release" && (
                      <StepButton
                        label="Registrar liberação"
                        action="release"
                        b={b}
                        setModal={setModal}
                      />
                    )}{" "}
                    {b.stage === "discard" && (
                      <StepButton
                        label="Confirmar descarte"
                        action="discard"
                        b={b}
                        setModal={setModal}
                      />
                    )}{" "}
                    {b.stage === "failed" && (
                      <>
                        <StepButton
                          label="Decidir novo retrabalho"
                          action="repeat"
                          b={b}
                          setModal={setModal}
                        />
                        <StepButton
                          label="Decidir descarte"
                          action="rejectToScrap"
                          b={b}
                          setModal={setModal}
                        />
                      </>
                    )}
                  </div>
                  {b.hadRework && (
                    <small className="pnc-block">
                      Passou por retrabalho: não integra as boas de primeira
                      passagem, mesmo depois de liberada.
                    </small>
                  )}
                </article>
              ))}
            </div>
            <h3>Histórico de movimentações</h3>
            <p className="muted">
              Registro local de quem foi informado, quando, quantidade,
              justificativa e referência. Não é uma trilha inviolável nem valida
              a autenticidade da evidência.
            </p>
            <ol className="pnc-timeline">
              {c.history.map((h) => (
                <li key={h.id}>
                  <b>
                    {h.action} · {n(h.quantity)} peças
                  </b>
                  <span>
                    {h.actor} ·{" "}
                    {new Intl.DateTimeFormat("pt-BR", {
                      timeZone: "America/Manaus",
                      dateStyle: "short",
                      timeStyle: "short",
                    }).format(new Date(h.at))}
                  </span>
                  <p>{h.reason}</p>
                  <small>Referência: {h.evidence}</small>
                </li>
              ))}
            </ol>
          </div>
        </Panel>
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
            aria-label="Movimentação PNC"
          >
            <div className="panel-head">
              <h2>
                {modal.type === "create"
                  ? "Registrar segregação de PNC"
                  : modal.type === "decide"
                    ? "Registrar julgamento e disposição"
                    : "Registrar " +
                      {
                        execute: "execução do retrabalho",
                        inspect: "reinspeção",
                        release: "liberação",
                        discard: "confirmação de descarte",
                        repeat: "novo retrabalho",
                        rejectToScrap: "decisão de descarte",
                      }[modal.action]}
              </h2>
              <button
                className="icon-btn"
                aria-label="Fechar formulário PNC"
                onClick={() => setModal(null)}
              >
                <X size={18} />
              </button>
            </div>
            {modal.type === "create" && !available.length ? (
              <div className="pnc-detail">
                <p>
                  Não há apontamento com PNC original positivo sem dossiê.
                  Registre a quantidade em Novo apontamento ou consulte um
                  dossiê existente.
                </p>
                <button className="btn" onClick={() => setModal(null)}>
                  Voltar
                </button>
              </div>
            ) : (
              <form onSubmit={submit}>
                <div className="form-grid">
                  {modal.type === "create" && (
                    <>
                      <label className="span-two">
                        Apontamento de origem
                        <select
                          name="recordId"
                          required
                          value={recordId}
                          onChange={(e) => setRecordId(e.target.value)}
                        >
                          {available.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.id} · {r.machine} · {r.pnc} peças PNC ·{" "}
                              {r.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <Field
                        name="lot"
                        label="Identificação do lote"
                        required
                      />
                      <Field
                        name="location"
                        label="Local de segregação"
                        required
                      />
                      <Field
                        name="defect"
                        label="Defeito / motivo da segregação"
                        required
                      />
                      <Field
                        name="requirement"
                        label="Requisito, documento e revisão"
                        required
                      />
                      <Field
                        name="owner"
                        label="Responsável pelo dossiê"
                        required
                      />
                      <Field
                        name="openDate"
                        label="Data da abertura"
                        type="date"
                        value={localDate()}
                        required
                      />
                      <Field
                        name="dueDate"
                        label="Prazo para decisão"
                        type="date"
                        value={localDate()}
                        required
                      />
                    </>
                  )}
                  {modal.type === "decide" && (
                    <>
                      <Field
                        name="quantity"
                        label="Quantidade desta parcela (peças)"
                        type="number"
                        min="1"
                        max={s.unassigned}
                        step="1"
                        required
                      />
                      <label>
                        Disposição
                        <select name="kind" required>
                          <option value="rework">Retrabalho</option>
                          <option value="good">
                            Conforme sem retrabalho, avaliação confirma
                          </option>
                          <option value="scrap">Descarte</option>
                        </select>
                      </label>
                      <Field
                        name="criteria"
                        label="Critério de aceitação da avaliação"
                        value={c.requirement}
                        required
                      />
                      <Field
                        name="result"
                        label="Resultado observado / medição"
                        required
                      />
                    </>
                  )}
                  {modal.action === "inspect" && (
                    <>
                      <Field
                        name="criteria"
                        label="Critério e revisão usados na reinspeção"
                        required
                      />
                      <label>
                        Resultado da reinspeção
                        <select name="result" required>
                          <option value="approved">Aprovada</option>
                          <option value="rejected">Reprovada</option>
                        </select>
                      </label>
                    </>
                  )}
                  <Field
                    name="actor"
                    label="Responsável por esta movimentação"
                    required
                  />
                  <Field
                    name="evidence"
                    label="Referência da evidência (documento / registro)"
                    required
                  />
                  <label className="span-two">
                    Justificativa / resultado detalhado
                    <textarea name="reason" required />
                  </label>
                  <p className="muted span-two">
                    Registre a referência e o resultado real conferido. Não há
                    upload de anexos ou autenticação do nome nesta versão. O
                    sistema não decide conformidade automaticamente.
                  </p>
                </div>
                <div className="modal-actions">
                  <button
                    className="btn"
                    type="button"
                    onClick={() => setModal(null)}
                  >
                    Cancelar
                  </button>
                  <button className="btn primary" type="submit">
                    Registrar movimentação
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </>
  );
}
function StepButton({ label, action, b, setModal }) {
  return (
    <button
      className="btn"
      onClick={() => setModal({ type: "move", action, batchId: b.id })}
    >
      {label}
    </button>
  );
}
