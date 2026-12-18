import { createContext, useContext, useRef, useEffect, useState } from "react";
import katex from "katex";
export type T = (cn: string, en: string) => string;
export const Locale = createContext<T>((_, en) => en);
export const useT = () => useContext(Locale);
export function Formula({ tex }: { tex: string }) {
  return (
    <span
      className="formula"
      dangerouslySetInnerHTML={{
        __html: katex.renderToString(tex, {
          throwOnError: false,
          displayMode: true,
          trust: false,
        }),
      }}
    />
  );
}
export function useMotion() {
  const [playing, set] = useState(
    () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    function change() {
      set(!media.matches);
    }
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  return [playing, set] as const;
}
// Time advances only while visible. A paused resize or parameter change still draws once.
export function useScene(
  draw: (
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    time: number,
  ) => void,
  playing: boolean,
) {
  const ref = useRef<HTMLCanvasElement>(null),
    time = useRef(0);
  useEffect(() => {
    const el = ref.current!,
      ctx = el.getContext("2d")!;
    let visible = false,
      id = 0,
      last = 0;
    function frame(now: number) {
      if (!visible || document.hidden) return;
      if (last && playing) time.current += (now - last) / 1000;
      last = now;
      const w = el.clientWidth,
        h = el.clientHeight,
        d = Math.min(devicePixelRatio, w < 520 ? 1.45 : 1.8);
      if (w && h) {
        if (el.width !== Math.round(w * d) || el.height !== Math.round(h * d)) {
          el.width = Math.round(w * d);
          el.height = Math.round(h * d);
        }
        ctx.setTransform(d, 0, 0, d, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.save();
        draw(ctx, w, h, time.current);
        ctx.restore();
      }
      if (playing) id = requestAnimationFrame(frame);
    }
    function schedule() {
      cancelAnimationFrame(id);
      last = 0;
      id = requestAnimationFrame(frame);
    }
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      schedule();
    });
    const ro = new ResizeObserver(schedule);
    const mo = new MutationObserver(schedule);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    io.observe(el);
    ro.observe(el);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      io.disconnect();
      ro.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", schedule);
      cancelAnimationFrame(id);
    };
  }, [draw, playing]);
  return { ref, time };
}
