import React, { useState } from "react";
import { Download, Search, FlaskConical } from "lucide-react";
import { Panel } from "./ui.jsx";
import {
  DEMO_LOT,
  DEMO_MEASUREMENTS,
  measurementResult,
  openWeightDemo,
  decideWeightDemo,
  confirmWeightDemo,
  validateWeightDemo,
  weightEvidence,
} from "../domain/pnc-demo.mjs";
import { pncSummary } from "../domain/pnc.mjs";
const KEY = "pulso-pnc-weight-demo-v1";
function saveFile(data) {
  const u = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = u;
  a.download = "Pulso_SIM-PESO-001_Evidencias.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}
export default function PncDemo() {
  const [c, setC] = useState(() => {
      try {
        const x = JSON.parse(localStorage.getItem(KEY));
        return x ? validateWeightDemo(x) : null;
      } catch {
        return null;
      }
    }),
    [message, setMessage] = useState(""),
    [query, setQuery] = useState(""),
    [found, setFound] = useState(false),
    [reset, setReset] = useState(false);
  const s = c && pncSummary(c),
    stage = !c ? 0 : !c.batches.length ? 1 : s.pending ? 2 : 3;
  function update(next) {
    setC(next);
    setFound(false);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      setMessage("Etapa registrada neste navegador.");
    } catch {
      setMessage(
        "Não foi possível salvar neste navegador. Exporte o dossiê antes de sair.",
      );
    }
  }
  function submit(e) {
    e.preventDefault();
    const p = Object.fromEntries(new FormData(e.currentTarget));
    try {
      update(stage === 1 ? decideWeightDemo(c, p) : confirmWeightDemo(c, p));
    } catch (err) {
      setMessage(err.message);
    }
  }
  return (
    <div className="weight-demo">
      <div className="notice warning">
        <FlaskConical size={26} />
        <div>
          <b>Demonstração interativa · nenhum lote real</b>
          <span>
            Um sublote, cinco peças medidas, três momentos: inspeção, decisão e
            consulta. Ambiente separado das bases e do dashboard. Pessoas e
            evidências são fictícias.
          </span>
        </div>
      </div>
      <div className="demo-progress" aria-label="Progresso da demonstração">
        {[
          "Registrar inspeção",
          "Julgar o PNC",
          "Confirmar descarte",
          "Consultar histórico",
        ].map((x, i) => (
          <div
            key={x}
            className={stage === i ? "current" : stage > i ? "done" : ""}
          >
            <b>{i + 1}</b>
            <span>{x}</span>
            <small>
              {stage > i
                ? "Registrado"
                : stage === i
                  ? "Etapa atual"
                  : "Pendente"}
            </small>
          </div>
        ))}
      </div>
      <Panel
        title="O peso saiu da especificação. Quem decide?"
        subtitle="Caso SIM-PESO-001 · tampa injetada fictícia · SIM-INJ-01"
      >
        <div className="demo-body">
          <div className="demo-spec">
            <div>
              <span>Especificação didática</span>
              <strong>19,5 a 20,5 g</strong>
              <p>SIM-DES-01 · revisão A · limites inclusivos</p>
            </div>
            <div>
              <span>Escopo inspecionado</span>
              <strong>5 de 5 peças</strong>
              <p>
                100% do sublote segregado. Não é amostragem do lote de produção.
              </p>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <caption>
                SIM-MED-001 · valores simulados, não medições de uma fábrica
              </caption>
              <thead>
                <tr>
                  <th>Peça</th>
                  <th>Peso (g)</th>
                  <th>Resultado</th>
                </tr>
              </thead>
              <tbody>
                {DEMO_MEASUREMENTS.map((m) => (
                  <tr key={m.piece}>
                    <td>{m.piece}</td>
                    <td>
                      {m.value.toLocaleString("pt-BR", {
                        minimumFractionDigits: 1,
                      })}
                    </td>
                    <td>
                      <span className="tag">{measurementResult(m.value)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted">
            Balança SIM-BAL-01 fictícia. Comparação didática direta; incerteza e
            regra de decisão metrológica industrial não avaliadas. Uma indicação
            fora dos limites segrega; não autoriza descarte automático.
          </p>
          <button className="btn" onClick={() => saveFile(weightEvidence(c))}>
            <Download size={16} />
            Baixar evidências e dossiê
          </button>
        </div>
      </Panel>
      <Panel
        title={
          [
            "1 · Registrar a inspeção",
            "2 · Registrar julgamento humano",
            "3 · Confirmar execução do descarte",
            "4 · Recuperar a decisão pelo lote",
          ][stage]
        }
        subtitle="O motor existente do Pulso controla as transições e o saldo; a decisão é registrada separadamente."
      >
        <div className="demo-body">
          {stage === 0 ? (
            <>
              <p>
                As cinco peças fora dos limites serão registradas como PNC e
                segregadas em SIM-QUARENTENA-01. Responsável: Inspeção —
                personagem simulado. Evidência: SIM-MED-001.
              </p>
              <button
                className="btn primary"
                onClick={() => update(openWeightDemo())}
              >
                Registrar inspeção e segregar 5 peças
              </button>
            </>
          ) : stage < 3 ? (
            <form onSubmit={submit} className="demo-form">
              <p>
                {stage === 1
                  ? "Neste caso, o procedimento fictício SIM-DISP-01 rev.A prevê descarte após julgamento das cinco peças acima do peso. Não é uma regra geral para peças injetadas. Julgar não confirma a execução."
                  : "A decisão foi registrada. As cinco peças continuam pendentes até a confirmação do descarte. Sem liberação para produção neste caminho."}
              </p>
              <label>
                Responsável informado (personagem simulado)
                <input
                  key={"actor" + stage}
                  name="actor"
                  required
                  defaultValue={
                    stage === 1
                      ? "QE — personagem simulado"
                      : "Produção — personagem simulado"
                  }
                />
              </label>
              <label>
                Justificativa / resultado
                <textarea
                  key={stage}
                  name="reason"
                  required
                  defaultValue={
                    stage === 1
                      ? "Cinco pesos acima de 20,5 g; descarte conforme procedimento fictício SIM-DISP-01 rev.A."
                      : "Descarte das cinco peças confirmado neste cenário; sem retorno ao fluxo produtivo."
                  }
                />
              </label>
              <label>
                Referência da evidência
                <input
                  key={"e" + stage}
                  name="evidence"
                  required
                  defaultValue={
                    stage === 1
                      ? "SIM-MED-001 + SIM-DISP-01 rev.A"
                      : "SIM-DESC-001 — registro fictício de descarte"
                  }
                />
              </label>
              <button className="btn primary" type="submit">
                {stage === 1
                  ? "Registrar decisão de descarte"
                  : "Confirmar descarte das 5 peças"}
              </button>
            </form>
          ) : (
            <p>
              Descarte confirmado para as cinco peças. Agora procure{" "}
              <b>{DEMO_LOT}</b> abaixo: a consulta deve recuperar a inspeção,
              quem julgou, o critério, a justificativa e a confirmação de
              descarte.
            </p>
          )}
          {s && (
            <div className="demo-balance">
              <span>
                PNC original: <b>{s.quantity}</b>
              </span>
              <span>
                Descarte confirmado: <b>{s.discarded}</b>
              </span>
              <span>
                Pendente: <b>{s.pending}</b>
              </span>
              <span>
                {s.closed
                  ? "Encerramento registrado"
                  : "Encerramento bloqueado"}
              </span>
            </div>
          )}
          <p className="demo-message" role="status">
            {message}
          </p>
        </div>
      </Panel>
      <Panel
        title="Consulta por lote"
        subtitle="Teste de aceite: recuperar a cadeia de evidências e o responsável informado pela decisão."
      >
        <div className="demo-body">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setFound(!!c && query.trim().toUpperCase() === DEMO_LOT);
              setMessage(
                c && query.trim().toUpperCase() === DEMO_LOT
                  ? "Dossiê localizado."
                  : "Nenhum dossiê deste lote na demonstração. Use SIM-PESO-001 após registrar a inspeção.",
              );
            }}
            className="demo-search"
          >
            <label>
              Lote
              <input
                aria-label="Lote da demonstração"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setFound(false);
                }}
                placeholder="SIM-PESO-001"
                required
              />
            </label>
            <button className="btn" type="submit">
              <Search size={16} />
              Consultar lote
            </button>
          </form>
          {found && c && (
            <div data-testid="demo-dossier">
              <h3>
                {c.id} · {c.lot}
              </h3>
              <p>
                {c.requirement}
                <br />
                Segregação: {c.location}
              </p>
              {c.batches.length > 0 && (
                <div className="demo-decision">
                  <b>Quem julgou: {c.batches[0].decision.actor}</b>
                  <p>Critério: {c.batches[0].decision.criteria}</p>
                  <p>Resultado: {c.batches[0].decision.result}</p>
                  <p>Justificativa: {c.batches[0].decision.reason}</p>
                  <p>Evidência: {c.batches[0].decision.evidence}</p>
                </div>
              )}
              <ol className="pnc-timeline">
                {c.history.map((h) => (
                  <li key={h.id}>
                    <b>
                      {h.action} · {h.quantity} peças
                    </b>
                    <span>
                      {h.actor} ·{" "}
                      {new Date(h.at).toLocaleString("pt-BR", {
                        timeZone: "America/Manaus",
                      })}{" "}
                      (Manaus)
                    </span>
                    <p>{h.reason}</p>
                    <small>Referência: {h.evidence}</small>
                  </li>
                ))}
              </ol>
              <p>
                {s.closed
                  ? "Aceite concluído: inspeção, julgamento e execução consultáveis pelo lote."
                  : "Dossiê localizado, com etapas ainda pendentes."}
              </p>
            </div>
          )}
          <p className="muted">
            Histórico salvo apenas neste navegador e exportável em JSON. Sem
            autenticação de responsáveis, anexo real, assinatura, sincronização
            entre dispositivos ou garantia de imutabilidade. Este caso isolado
            não altera OEE nem comprova uso industrial.
          </p>
          {!reset ? (
            <button className="text-btn" onClick={() => setReset(true)}>
              Reiniciar somente esta demonstração
            </button>
          ) : (
            <div className="head-actions">
              <span>
                Apagar o progresso deste caso simulado? As bases atuais serão
                preservadas.
              </span>
              <button
                className="btn"
                onClick={() => {
                  update(null);
                  setReset(false);
                  setQuery("");
                }}
              >
                Confirmar reinício
              </button>
              <button className="btn" onClick={() => setReset(false)}>
                Cancelar
              </button>
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}
