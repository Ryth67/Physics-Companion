from pathlib import Path
import json

root = Path(__file__).resolve().parents[1]
frontend = root / "frontend"
lock = json.loads((frontend / "package-lock.json").read_text(encoding="utf-8"))
sections = ["Physics Companion · Third-party notices",
            "The original spring-demo exercise is distributed under the project MIT license.",
            "The browser build uses the following packages and assets. Native Node canvas "
            "packages used by tests are not shipped. Python and Windows OCR components "
            "are installed separately, not bundled."]

for folder, item in lock["packages"].items():
    if not folder or item.get("dev") or folder.startswith("node_modules/@napi-rs/"):
        continue
    package = frontend / folder
    name = item["name"] if "name" in item else folder.split("node_modules/")[-1]
    license_file = next(p for p in package.iterdir() if p.name.lower().startswith(("licence", "license")))
    sections.extend([f"{name} {item['version']} · {item['license']}", license_file.read_text(encoding="utf-8").strip()])

pdf = frontend / "node_modules/pdfjs-dist"
for name in ("cmaps/LICENSE", "standard_fonts/LICENSE_FOXIT", "standard_fonts/LICENSE_LIBERATION"):
    sections.extend([f"pdfjs-dist/{name}", (pdf / name).read_text(encoding="utf-8").strip()])
sections.extend(["KaTeX fonts · SIL Open Font License 1.1",
                 "Copyright (c) 2009-2010 Design Science, Inc.\nCopyright (c) 2014-2018 Khan Academy",
                 sections[-1][sections[-1].index("SIL OPEN FONT LICENSE Version 1.1"):]])
text = "\n\n".join(sections)
(root / "THIRD_PARTY_NOTICES.txt").write_text("\n".join(line.rstrip() for line in text.splitlines())+"\n", encoding="utf-8", newline="\n")
