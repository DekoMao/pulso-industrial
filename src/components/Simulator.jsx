import React, { useState } from "react";
import { RotateCcw, AlertTriangle } from "lucide-react";
import { calculate } from "../domain/engine.mjs";
import { n, pct } from "../utils/format.mjs";
import { Panel } from "./ui.jsx";
export default function Simulator() {
  const initial = {
    planned: 240,
    stops: 30,
    cycle: 24,
    cavities: 2,
    approved: 950,
    scrap: 40,
    pnc: 10,
    reworkedApproved: 0,
    pncGood: 0,
    pncReworked: 10,
    pncDiscarded: 0,
  };
  const [v, setV] = useState(initial);
  const x = calculate(
    { ...v, verified: true },
    { cycle: v.cycle, cavities: v.cavities },
  );
  return (
    <div className="sim-grid">
      <Panel
        title="Laboratório de cenários"
        subtitle="SIMULAÇÃO · altere uma premissa e acompanhe a consequência"
        action={
          <button
            className="icon-btn"
            title="Restaurar exemplo"
            aria-label="Restaurar exemplo"
            onClick={() => setV(initial)}
          >
            <RotateCcw size={18} />
          </button>
        }
      >
        <div className="form-grid">
          {[
            ["planned", "Tempo planejado (min)"],
            ["stops", "Paradas (min)"],
            ["cycle", "Ciclo padrão (s/injeção)"],
            ["cavities", "Cavidades"],
            ["approved", "Aprovadas originais (peças)"],
            ["scrap", "Scrap original (peças)"],
            ["pnc", "PNC original (peças)"],
            ["reworkedApproved", "Aprovadas retrabalhadas (peças)"],
            ["pncGood", "PNC boas sem retrabalho (peças)"],
            ["pncReworked", "PNC retrabalhadas (peças)"],
            ["pncDiscarded", "PNC descartadas (peças)"],
          ].map(([k, l]) => (
            <label key={k}>
              {l}
              <input
                type="number"
                min="0"
                step={["cycle", "planned", "stops"].includes(k) ? "any" : "1"}
                value={v[k] ?? ""}
                onChange={(e) =>
                  setV({
                    ...v,
                    [k]: e.target.value === "" ? null : Number(e.target.value),
                  })
                }
              />
            </label>
          ))}
        </div>
      </Panel>
      <div>
        <section className="sim-result">
          <span className="eyebrow">RESULTADO DO CENÁRIO</span>
          <h2>{x.valid ? pct(x.oee) : "N/D"}</h2>
          <p>
            {x.valid
              ? "OEE simulado · sem ganho industrial atribuído"
              : "Cenário bloqueado para conferência"}
          </p>
          <div className="sim-metrics">
            {[
              ["Disponibilidade", x.d],
              ["Desempenho", x.p],
              ["Qualidade", x.q],
            ].map(([l, n]) => (
              <div key={l}>
                <span>{l}</span>
                <b>{pct(n)}</b>
              </div>
            ))}
          </div>
        </section>
        {x.errors.length > 0 && (
          <div className="notice warning">
            <AlertTriangle size={20} />
            <div>
              <b>Revise as premissas</b>
              {x.errors.map((e) => (
                <span key={e}>{e}</span>
              ))}
            </div>
          </div>
        )}
        <Panel
          title="Balanço de peças e tempo"
          subtitle="Destinos PNC não são novas peças"
        >
          <div className="balance">
            {[
              ["Peças distintas", n(x.total)],
              ["Boas na primeira passagem", n(x.good)],
              ["PNC pendentes", n(x.pending)],
              ["Operação", n(x.operation, 1) + " min"],
              ["Tempo ideal total", n(x.idealTotal, 2) + " min"],
              ["Tempo ideal bom", n(x.idealGood, 2) + " min"],
            ].map(([l, v]) => (
              <p key={l}>
                <span>{l}</span>
                <b>{v}</b>
              </p>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
