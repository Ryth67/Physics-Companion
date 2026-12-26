"""Package only the approved local-edition files after running the frontend build."""
import base64
import hashlib
import json
from pathlib import Path
import re
import zipfile

root = Path(__file__).resolve().parents[1]
out = root / "release"
version = json.loads((root / "frontend/package.json").read_text(encoding="utf-8"))["version"]
archive = out / f"Physics-Companion-{version}-windows-x64.zip"
html = out / "Physics-Companion.html"
files = ["launcher.py", "start-ai.cmd", "install-ocr.cmd", ".env.example",
         "LICENSE", "THIRD_PARTY_NOTICES.txt", "SECURITY.md", "CHANGELOG.md",
         "docs/INSTALLATION.md", "docs/KNOWN_ISSUES.md", "docs/USER_GUIDE.md",
         "frontend/dist/index.html", "frontend/src/modelIds.json"]
files += ["backend/" + name for name in (
    "app.py", "physics.py", "providers.py", "verification.py", "math_worker.py", "ocr.py",
    "construction.py", "citation_repair.py", "windows-core.lock", "windows-ocr.lock")]
assets = root / "frontend/dist/assets"
for path in sorted(assets.iterdir()):
    if not re.fullmatch(r"(index-[\w-]+\.(css|js)|KaTeX_[\w-]+\.(woff2?|ttf))", path.name):
        raise ValueError("unexpected asset")
    files.append(path.relative_to(root).as_posix())

template = (root / ".env.example").read_text(encoding="utf-8").strip().splitlines()
if template != ["AI_PROVIDER=deepseek", "DEEPSEEK_API_KEY=", "DEEPSEEK_MODEL=deepseek-flash",
                "DEEPSEEK_BASE_URL=https://api.deepseek.com", "VISION_BASE_URL=", "VISION_MODEL=", "VISION_API_KEY="]:
    raise ValueError("Only the empty official template can be bundled")

demo = base64.b64encode((root / "frontend/src/spring-demo.pdf").read_bytes())
legacy = root / "frontend/src/oscillator.pdf"
old = base64.b64encode(legacy.read_bytes()) if legacy.exists() else None
def checked(path):
    data = path.read_bytes()
    if path.is_symlink() or not path.resolve().is_relative_to(root) or (old and old in data):
        raise ValueError("Unexpected file or legacy sample")
    if path == html or path.suffix == ".js":
        for needle in (demo, b"Cole Bemis", b"Physics Companion contributors", version.encode()):
            if needle not in data:
                raise ValueError("Rebuild the candidate before packaging")
    if re.search(rb"(?<![\w-])sk-[a-zA-Z0-9]{25,}(?![\w-])|-----BEGIN PRIVATE KEY-----", data):
        raise ValueError("Review for potential credentials")
    return data

checked(html)
with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED) as z:
    for name in files:
        data = checked(root / name)
        if name.endswith(".cmd"):
            data = data.replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")
        z.writestr(name, data)
with zipfile.ZipFile(archive) as z:
    if z.testzip() or z.namelist() != files:
        raise ValueError("Archive check failed")
lines = [hashlib.sha256(p.read_bytes()).hexdigest()+"  "+p.name for p in (archive, html)]
(out / "SHA256SUMS.txt").write_text("\n".join(lines)+"\n", encoding="ascii", newline="\n")
print(*lines, sep="\n")
