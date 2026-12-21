export const colors = ["#27b7a5", "#e7a854", "#719ff1", "#dd7c83", "#bc8df3"];
export type Series = [string, number[], string?, number[]?];
export const fmt = (n: number, d = 2) =>
  Math.abs(n) >= 1e5 || (Math.abs(n) < 0.01 && n !== 0)
    ? n.toExponential(2)
    : n.toFixed(d);
export function chart(
  id: string,
  x: number[],
  series: Series[],
  unit: string,
  cursor?: number,
  log = false,
  second?: number,
  third?: number,
) {
  const tr = (n: number) => (log ? Math.log10(Math.max(n, 1e-6)) : n);
  const all = series.flatMap((s) => s[1].map(tr)),
    min = log ? Math.min(...all) : Math.min(0, ...all),
    max = Math.max(...all, min + 1e-8);
  const X = (v: number) => 54 + (272 * (v - x[0])) / (x.at(-1)! - x[0] || 1),
    Y = (v: number) => 116 - (101 * (tr(v) - min)) / (max - min);
  const ticks = [0, 0.5, 1]
    .map((t) => {
      const y = 116 - 101 * t,
        u = min + t * (max - min);
      return (
        '<path stroke="currentColor" opacity=".14" d="M54 ' +
        y +
        'H326"/><text x="48" y="' +
        (y + 4) +
        '" text-anchor="end">' +
        fmt(log ? 10 ** u : u, 1) +
        '</text><text text-anchor="middle" x="' +
        (54 + t * 272) +
        '" y="132">' +
        fmt(x[0] + t * (x.at(-1)! - x[0]), 0) +
        "</text>"
      );
    })
    .join("");
  const paths = series
    .map(
      ([_, a, c, err], j) =>
        '<path fill="none" stroke="' +
        (c || colors[j]) +
        '" stroke-width="1.8" d="' +
        a
          .map(
            (v, i) =>
              (i ? "L" : "M") + X(x[i]).toFixed(2) + " " + Y(v).toFixed(2),
          )
          .join("") +
        '"/>' +
        (err
          ? a
              .map(
                (v, i) =>
                  '<path stroke="' +
                  colors[j] +
                  '" d="M' +
                  X(x[i]) +
                  " " +
                  Y(v + err[i]) +
                  "V" +
                  Y(Math.max(0, v - err[i])) +
                  '"/>',
              )
              .join("")
          : ""),
    )
    .join("");
  const bars = [cursor, second, third]
    .map((v, i) =>
      v == null || v < x[0] || v > x.at(-1)!
        ? ""
        : '<line class="bar' +
          i +
          '" x1="' +
          X(v) +
          '" x2="' +
          X(v) +
          '" y1="8" y2="117" stroke="' +
          (i === 2 ? "#25bfb4" : i ? "#c98ae0" : "#eb9955") +
          '" stroke-dasharray="4 2"/>',
    )
    .join("");
  return (
    '<div class="legend">' +
    series
      .map(
        ([s, , c], i) =>
          '<span style="color:' + (c || colors[i]) + '">━ ' + s + "</span>",
      )
      .join("") +
    "<small>" +
    unit +
    '</small></div><svg xmlns="http://www.w3.org/2000/svg" data-plot="' +
    id +
    '" data-lo="' +
    x[0] +
    '" data-hi="' +
    x.at(-1) +
    '" viewBox="0 0 340 141" style="color:#869799;font:11px Arial" fill="currentColor">' +
    ticks +
    paths +
    bars +
    "</svg>"
  );
}
