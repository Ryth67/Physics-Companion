// Optional host bridge. No React, account, storage or API dependencies.
export const experiment = {
  id: "rutherford",
  lesson: (t: (cn: string, en: string) => string) => ({
    name: t("卢瑟福散射与背散射能谱分析","Rutherford Scattering & Rutherford Backscattering Spectrometry"),
    standalone: true as const,
  }),
};

export function mountLab(container: HTMLElement, source: URL) {
  const frame = document.createElement("iframe");
  frame.title = "Atomic Lab · 原子物理交互实验室";
  frame.allowFullscreen = true;
  frame.src = source.href;
  frame.style.cssText = "width:100%;height:100%;border:none;display:block";
  container.append(frame);
  return () => frame.remove();
}
