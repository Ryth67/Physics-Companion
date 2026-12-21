import { useState, useEffect } from "react";
import { Formula, useT } from "../ui";
import { catalog, permalink } from "./catalog";
function current() {
  const id = new URLSearchParams(location.search).get("experiment");
  return catalog.find((item) => item.id === id) ?? catalog[0];
}
export default function Lab() {
  const t = useT();
  const [active, select] = useState(current);
  useEffect(() => {
    const onBack = () => select(current());
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, []);
  const lesson = active.lesson(t);
  const guided = "standalone" in lesson;
  return (
    <div className={guided ? "wrap page lab reading" : "wrap page lab"}>
      {!guided && (
        <>
          <div className="eyebrow">
            {t("免费开放 · 浏览器本地演示", "Free · Browser experiments")}
          </div>
          <h1>{t("物理实验室", "Playground")}</h1>
          <p className="labIntro">
            {t(
              "有些问题，我曾经花了很长时间才理解。我把思考的过程留在这里，供你亲手探索，也让未来的自己能回到最初产生疑惑的地方。",
              "Some questions took me a long time to understand. I’ve kept my thinking here so you can explore it hands-on, and so I can return to the moment I first wondered why.",
            )}
          </p>
        </>
      )}
      <div className="tabs">
        {catalog.map((item, i) => (
          <button
            key={item.id}
            aria-pressed={active === item}
            onClick={() => {
              if (item !== active) {
                history.pushState(null, "", permalink(item.id));
                select(item);
              }
            }}
          >
            <small>{String(i + 1).padStart(2, "0")}</small>
            {item.lesson(t).name}
          </button>
        ))}
        <a href="./atomic-lab/index.html" style={{color:"var(--teal)", whiteSpace:"nowrap"}}>Atomic Lab ↗</a>
      </div>
      {guided ? (
        <active.View />
      ) : (
        <>
          <div className="inquiry">
            <a href={permalink(active.id)}>{lesson.subject} ↗</a>{" "}
            {lesson.question}
          </div>
          <active.View />
          <section className="study" key={active.id}>
            <p>{lesson.intuition}</p>
            <details>
              <summary>{t("模型与推导", "Model and derivation")}</summary>
              <Formula tex={lesson.model} />
              <p>{lesson.conditions}</p>
              <ol>
                {lesson.steps.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ol>
            </details>
            <details>
              <summary>{lesson.check}</summary>
              <p>{lesson.answer}</p>
            </details>
            <p>
              {t("延伸问题", "Explore further")} · {lesson.extension}
            </p>
          </section>
        </>
      )}
    </div>
  );
}
