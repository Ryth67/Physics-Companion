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
  between: (
    first: (x: number) => number,
    second: (x: number) => number,
  ) => string;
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
  const path = (fn: (x: number) => number, reverse = false) => {
    const count = 4 * Math.ceil(Math.max(120, width / 4));
    let d = "";
    for (let i = 0; i <= count; i++) {
      const v =
        xrange[0] +
        ((xrange[1] - xrange[0]) * (reverse ? count - i : i)) / count;
      d +=
        (i || reverse ? "L" : "M") +
        x(v).toFixed(2) +
        " " +
        y(fn(v)).toFixed(2);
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
        fontSize={width < 430 ? 12 : 14}
        fill={sub}
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {xticks.map(([v, t]) => (
          <g key={v}>
            <path
              d={`M${x(v)} 10V${height - 26}`}
              stroke={v === 0 ? sub : "var(--line)"}
              strokeDasharray={v === 0 ? undefined : "3 4"}
              strokeOpacity={v === 0 ? 0.65 : 1}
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
      {children({
        x,
        y,
        path,
        width,
        height,
        between: (a, b) => path(a) + path(b, true) + "Z",
      })}
    </svg>
  );
}
export function Trace({
  d,
  color = teal,
  dashed = false,
  dotted = false,
}: {
  d: string;
  color?: string;
  dashed?: boolean;
  dotted?: boolean;
}) {
  return (
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={dashed ? 1.8 : 2.35}
      strokeDasharray={dotted ? "2 5" : dashed ? "7 5" : undefined}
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
