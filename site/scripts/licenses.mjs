import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const read = (name) => readFileSync(name, "utf8").trim();
const lock = JSON.parse(read("package-lock.json")).packages;
const parts = [read("LICENSE")];
for (const [dir, meta] of Object.entries(lock)) {
  if (!dir || meta.dev) continue;
  const license = readdirSync(dir).find((f) => /^licen[cs]e/i.test(f));
  if (!license) throw Error("Missing license: " + dir);
  parts.push(
    dir.slice(13) + " " + meta.version + "\n" + read(dir + "/" + license),
  );
}
parts.push(read("font-notice.txt"));
writeFileSync("public/licenses.txt", parts.join("\n\n") + "\n");
