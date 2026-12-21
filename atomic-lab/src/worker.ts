import { fit, foil } from "./core";
self.onmessage = ({ data: d }) =>
  postMessage(
    d.kind === "fit"
      ? fit(d.y, d.c, d.ls, d.enumerate)
      : foil(d.el, d.energy, d.width, d.n, d.seed, d.angle, d.focus),
  );
