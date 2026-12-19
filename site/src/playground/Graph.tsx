import {
  useId,
  useRef,
  useState,
  useLayoutEffect,
  type ReactNode,
} from "react";
type Tick = [number, string];
type Axes = {
  x: (v: number) => number;
  y: (v: number) => number;
  path: (fn: (x: number) => number) => string;
  width: number;
  height: number;
};
export const teal = "var(--teal)",
  ink = "var(--ink)",
  sub = "var(--sub)",
  copper = "var(--copper, #b75728)";
export function Graph({
  label,
  xrange,
  yrange,
  xticks,
  yticks,
  height = 218,
  children,
}: {
  label: string;
  xrange: [number, number];
  yrange: [number, number];
  xticks: Tick[];
  yticks: Tick[];
  height?: number;
  children: (axes: Axes) => ReactNode;
}) {
  const node = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(560);
  useLayoutEffect(() => {
    const el = node.current!;
    const resize = new ResizeObserver(([entry]) =>
      setWidth(Math.max(200, Math.floor(entry.contentRect.width))),
    );
    resize.observe(el);
    return () => resize.disconnect();
  }, []);
  const x = (v: number) =>
    38 + ((width - 55) * (v - xrange[0])) / (xrange[1] - xrange[0]);
  const y = (v: number) =>
    10 + ((height - 36) * (yrange[1] - v)) / (yrange[1] - yrange[0]);
  const path = (fn: (x: number) => number) => {
    const count = 4 * Math.ceil(Math.max(120, width / 4));
    let d = "";
    for (let i = 0; i <= count; i++) {
      const v = xrange[0] + ((xrange[1] - xrange[0]) * i) / count;
      d += (i ? "L" : "M") + x(v).toFixed(2) + " " + y(fn(v)).toFixed(2);
    }
    return d;
  };
  return (
    <svg
      ref={node}
      width="100%"
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      style={{ display: "block", overflow: "hidden" }}
    >
      <g
        fontSize="12"
        fill={sub}
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {xticks.map(([v, t]) => (
          <g key={v}>
            <path
              d={`M${x(v)} 10V${height - 26}`}
              stroke="var(--line)"
              strokeDasharray="3 4"
            />
            <text x={x(v)} y={height - 6} textAnchor="middle">
              {t}
            </text>
          </g>
        ))}
        {yticks.map(([v, t]) => (
          <g key={v}>
            <path
              d={`M38 ${y(v)}H${width - 17}`}
              stroke={v === 0 ? sub : "var(--line)"}
              opacity={v === 0 ? 0.65 : 1}
            />
            <text x={30} y={y(v) + 4} textAnchor="end">
              {t}
            </text>
          </g>
        ))}
      </g>
      {children({ x, y, path, width, height })}
    </svg>
  );
}
export function Trace({
  d,
  color = teal,
  dashed = false,
}: {
  d: string;
  color?: string;
  dashed?: boolean;
}) {
  return (
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={dashed ? 1.8 : 2.35}
      strokeDasharray={dashed ? "6 4" : undefined}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  );
}
export function SignedArea({
  d,
  left,
  right,
  zero,
  height,
}: {
  d: string;
  left: number;
  right: number;
  zero: number;
  height: number;
}) {
  const id = useId().replace(/:/g, "");
  return (
    <g>
      {[teal, copper].map((color, i) => (
        <g key={color}>
          <clipPath id={id + i}>
            <rect
              width={right + 1}
              y={i ? zero : 0}
              height={i ? height - zero : zero}
            />
          </clipPath>
          <path
            d={d + "L" + right + " " + zero + "H" + left + "Z"}
            fill={color}
            opacity={0.25}
            clipPath={"url(#" + id + i + ")"}
          />
        </g>
      ))}
      <Trace d={d} color={ink} />
    </g>
  );
}
export function Arrow({
  x,
  y,
  color,
  label,
}: {
  x: number;
  y: number;
  color: string;
  label: string;
}) {
  const len = Math.hypot(x, y);
  if (len < 0.1) return null;
  return (
    <g fill={color}>
      <g transform={`rotate(${(Math.atan2(y, x) * 180) / Math.PI})`}>
        <line x2={len} stroke={color} strokeWidth="2.4" />
        <path
          transform={`translate(${len} 0) scale(${Math.min(1, len / 11)})`}
          d="M0 0L-10 -4V4Z"
        />
      </g>
      <text
        x={x + (x >= 0 ? 9 : -9)}
        textAnchor={x >= 0 ? "start" : "end"}
        y={y + 5}
        fontSize="15"
        fontStyle="italic"
      >
        {label}
      </text>
    </g>
  );
}
