import React from "react";
import { BookOpen } from "lucide-react";
import { n, pct, date } from "../utils/format.mjs";
export function FilterField({ label, children }) {
  return (
    <label>
      <span>{label}</span>
      {children}
    </label>
  );
}
export function Field({ label, value, ...props }) {
  return (
    <label>
      {label}
      <input defaultValue={value} {...props} />
    </label>
  );
}
export function InfoMark() {
  return <BookOpen size={22} />;
}
export function Empty() {
  return <p className="empty">Nenhum registro neste recorte.</p>;
}
export function Kpi({ label, value, unit, detail, icon: Icon, tone }) {
  return (
    <article className={"kpi " + (tone || "")}>
      <div className="kpi-label">
        {label}
        <Icon size={18} />
      </div>
      <div className="kpi-value">
        {value}
        <small>{unit}</small>
      </div>
      <p>{detail}</p>
    </article>
  );
}
export function Panel({ title, subtitle, tag, action, children }) {
  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {tag && <span className="tag">{tag}</span>}
        {action}
      </div>
      {children}
    </section>
  );
}
export function Trend({ rows }) {
  const max = Math.max(...rows.map((r) => r[1]), 1),
    w = 640,
    h = 190;
  const pts = rows.map(
    (r, i) =>
      `${48 + (i * (w - 65)) / Math.max(1, rows.length - 1)},${h - 25 - (r[1] / max) * (h - 50)}`,
  );
  return (
    <div className="trend">
      <svg
        viewBox={`0 0 ${w} ${h + 15}`}
        role="img"
        aria-label="Evolução diária do scrap em peças"
      >
        <defs>
          <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e2a84c" stopOpacity=".24" />
            <stop offset="100%" stopColor="#e2a84c" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line
              x1="48"
              x2={w - 10}
              y1={h - 25 - f * (h - 50)}
              y2={h - 25 - f * (h - 50)}
              stroke="#273346"
              strokeDasharray="3 5"
            />
            <text
              x="39"
              y={h - 21 - f * (h - 50)}
              fill="#8491a6"
              fontSize="12"
              textAnchor="end"
            >
              {n(max * f)}
            </text>
          </g>
        ))}
        {rows.length > 0 && (
          <>
            <polygon
              points={`48,${h - 25} ${pts.join(" ")} ${w - 17},${h - 25}`}
              fill="url(#area)"
            />
            <polyline
              points={pts.join(" ")}
              fill="none"
              stroke="#e2a84c"
              strokeWidth="2.5"
            />
            {rows.map(
              (r, i) =>
                i % Math.ceil(rows.length / 6) === 0 && (
                  <text
                    key={r[0]}
                    x={48 + (i * (w - 65)) / Math.max(1, rows.length - 1)}
                    y={h + 3}
                    fill="#8491a6"
                    fontSize="12"
                    textAnchor="middle"
                  >
                    {r[0].slice(-2)}/04
                  </text>
                ),
            )}
          </>
        )}
      </svg>
      {!rows.length && <Empty />}
    </div>
  );
}
export function DataTable({ rows, type, page, setPage, edit }) {
  const cols =
    type === "scraps"
      ? [
          ["id", "ID"],
          ["date", "Data"],
          ["machine", "Máquina"],
          ["shift", "Turno"],
          ["name", "Produto"],
          ["reason", "Defeito"],
          ["quantity", "Peças"],
          ["cost", "R$/peça"],
          ["source", "Origem"],
        ]
      : type === "events"
        ? [
            ["id", "ID"],
            ["date", "Data"],
            ["machine", "Máquina"],
            ["shift", "Turno"],
            ["code", "Código"],
            ["reason", "Motivo"],
            ["minutes", "Minutos"],
            ["source", "Origem"],
          ]
        : type === "audit"
          ? [
              ["id", "ID"],
              ["date", "Data"],
              ["machine", "Máquina"],
              ["shift", "Turno"],
              ["status", "Conferência"],
              ["pncTraceability", "PNC / rastreabilidade"],
              ["oee", "OEE"],
            ]
          : [
              ["id", "ID"],
              ["date", "Data"],
              ["machine", "Máquina"],
              ["shift", "Turno"],
              ["name", "Produto"],
              ["approved", "Aprovadas"],
              ["scrap", "Scrap"],
              ["pnc", "PNC"],
              ["source", "Origem"],
            ];
  const pages = Math.max(1, Math.ceil(rows.length / 15));
  const current = Math.min(page, pages - 1);
  return (
    <>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {cols.map(([k, l]) => (
                <th key={k}>{l}</th>
              ))}
              {edit && <th>Editar</th>}
            </tr>
          </thead>
          <tbody>
            {rows.slice(current * 15, current * 15 + 15).map((r, i) => (
              <tr key={r.id + "-" + i}>
                {cols.map(([k]) => (
                  <td
                    key={k}
                    className={
                      k === "source" ? "source-cell" : k === "id" ? "mono" : ""
                    }
                  >
                    {r[k] === null || r[k] === undefined ? (
                      <span className="missing">N/D</span>
                    ) : k === "date" ? (
                      date(r[k])
                    ) : k === "oee" ? (
                      pct(r[k])
                    ) : typeof r[k] === "number" ? (
                      n(r[k], k === "cost" ? 2 : 0)
                    ) : (
                      r[k]
                    )}
                  </td>
                ))}
                {edit && (
                  <td>
                    <button className="text-btn" onClick={() => edit(r)}>
                      Editar
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <Empty />}
      </div>
      <div className="pagination">
        <span>
          {n(rows.length)} registros · página {current + 1} de {pages}
        </span>
        <div>
          <button
            className="btn"
            disabled={current === 0}
            onClick={() => setPage(current - 1)}
          >
            Anterior
          </button>
          <button
            className="btn"
            disabled={current >= pages - 1}
            onClick={() => setPage(current + 1)}
          >
            Próxima
          </button>
        </div>
      </div>
    </>
  );
}
