import { readFileSync, writeFileSync } from "node:fs";
const read = (p) => readFileSync("dist/" + p, "utf8");
const html = read("index.html")
  .replace(
    /<script [^>]*src="\.\/([^"]+)"[^>]*><\/script>/,
    (_, p) =>
      '<script type="module">' +
      read(p).replaceAll("</script", "<\\/script") +
      "</script>",
  )
  .replace(
    /<link [^>]*href="\.\/([^"]+\.css)"[^>]*>/,
    (_, p) => "<style>" + read(p) + "</style>",
  );
if (html.includes("./assets/")) throw Error("External asset");
writeFileSync("Atomic-Lab.html", html);
