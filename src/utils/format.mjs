export const n = (x, d = 0) =>
  x === null || x === undefined
    ? "N/D"
    : new Intl.NumberFormat("pt-BR", {
        maximumFractionDigits: d,
        minimumFractionDigits: d,
      }).format(x);
export const pct = (x) =>
  x === null || x === undefined ? "N/D" : n(x * 100, 2) + "%";
export const money = (x) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    x,
  );
export const date = (x) => x?.split("-").reverse().join("/");
export const sum = (a, k) => a.reduce((s, x) => s + (Number(x[k]) || 0), 0);
export const group = (a, k, q) =>
  Object.entries(
    a.reduce(
      (o, r) => ((o[r[k]] = (o[r[k]] || 0) + (r[q] || 0)), o),
      Object.create(null),
    ),
  ).sort((a, b) => b[1] - a[1]);
