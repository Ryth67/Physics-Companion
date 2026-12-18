import { useEffect, useLayoutEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Menu, X, Moon, Sun, ArrowUpRight } from "lucide-react";
import "@fontsource/source-serif-4/latin-400.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "katex/dist/katex.min.css";
import "./styles/site.css";
import { Locale, type T } from "./ui";
import rc from "./content/release.json";
import Home from "./pages/Home";
import { Docs, About, Releases } from "./pages/Information";
import Lab from "./playground/Lab";
const page = location.pathname.split("/").pop() || "index.html";
function get(key: string) {
  try {
    return localStorage.getItem("pc-site-" + key);
  } catch {
    return null;
  }
}
function save(key: string, value: string) {
  try {
    localStorage.setItem("pc-site-" + key, value);
  } catch {}
}
const system = matchMedia("(prefers-color-scheme:dark)");
function App() {
  const [cn, setCn] = useState(
    (get("lang") || navigator.language).startsWith("zh"),
  );
  const [dark, setDark] = useState(
    get("theme") ? get("theme") === "dark" : system.matches,
  );
  const [open, toggle] = useState(false);
  const [hash, update] = useState(location.hash);
  const t: T = (c, e) => (cn ? c : e);
  const links = [
    ["./", t("概览", "Overview")],
    ["./#features", t("功能", "Features")],
    ["playground.html", t("实验室", "Playground")],
    ["docs.html", t("文档", "Docs")],
    ["about.html", t("项目理念", "About")],
    [rc.repo, "GitHub"],
  ];
  const active =
    page === "index.html"
      ? hash === "#features"
        ? 1
        : 0
      : links.findIndex(([url]) => url === page);
  useEffect(() => {
    function change() {
      if (!get("theme")) setDark(system.matches);
    }
    function fragment() {
      update(location.hash);
      toggle(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") toggle(false);
    }
    system.addEventListener("change", change);
    window.addEventListener("hashchange", fragment);
    window.addEventListener("keydown", escape);
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
    return () => {
      system.removeEventListener("change", change);
      window.removeEventListener("hashchange", fragment);
      window.removeEventListener("keydown", escape);
    };
  }, []);
  useLayoutEffect(() => {
    document.documentElement.lang = cn ? "zh-CN" : "en";
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [cn, dark]);
  const brand = (
    <a className="brand" href="./">
      <img src={dark ? "./mark-dark.svg" : "./mark.svg"} alt="" />
      Physics Companion
    </a>
  );
  const content =
    page === "docs.html" ? (
      <Docs />
    ) : page === "about.html" ? (
      <About />
    ) : page === "playground.html" ? (
      <Lab />
    ) : page === "releases.html" ? (
      <Releases />
    ) : (
      <Home />
    );
  return (
    <Locale.Provider value={t}>
      <a href="#main" className="skip">
        {t("跳到内容", "Skip to content")}
      </a>
      <header>
        <div className="wrap bar">
          {brand}
          <nav className={open ? "open" : ""}>
            {links.map(([url, label], i) => (
              <a
                key={url}
                href={url}
                onClick={() => toggle(false)}
                aria-current={active === i ? "page" : undefined}
              >
                {label}
                {url === rc.repo && <ArrowUpRight size={14} />}
              </a>
            ))}
          </nav>
          <div className="utilities">
            <button
              className="language"
              aria-label={t("Switch to English", "切换到中文")}
              onClick={() => {
                setCn(!cn);
                save("lang", cn ? "en" : "zh");
              }}
            >
              <span className={cn ? "active" : ""}>中</span> /{" "}
              <span className={cn ? "" : "active"}>EN</span>
            </button>
            <button
              className="icon"
              aria-label={
                dark
                  ? t("浅色主题", "Light theme")
                  : t("深色主题", "Dark theme")
              }
              onClick={() => {
                setDark(!dark);
                save("theme", dark ? "light" : "dark");
              }}
            >
              {dark ? <Moon /> : <Sun />}
            </button>
            <button
              className="icon burger"
              aria-label={t("菜单", "Menu")}
              aria-expanded={open}
              onClick={() => toggle(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main id="main">{content}</main>
      <footer>
        <div className="wrap foot">
          {brand}
          <a href="about.html">{t("项目理念", "About")}</a>
          <a href="about.html#architecture">{t("技术架构", "Architecture")}</a>
          <a href="releases.html">{t("版本更新", "Releases")}</a>
          <a href="docs.html#faq">{t("常见问题", "FAQ")}</a>
          <a href={rc.repo}>GitHub ↗</a>
          <a href="./licenses.txt">MIT · {t("许可声明", "Licenses")}</a>
        </div>
      </footer>
    </Locale.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
