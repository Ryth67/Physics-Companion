"""Local convenience launcher for the built static site, with no application backend."""
import functools
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

dist = Path(__file__).resolve().parents[1] / "dist"
if not (dist / "index.html").is_file():
    raise SystemExit("Missing site/dist. Run npm ci and npm run build in site first.")
url = "http://127.0.0.1:5198/"
handler = functools.partial(SimpleHTTPRequestHandler, directory=str(dist))
try:
    server = ThreadingHTTPServer(("127.0.0.1", 5198), handler)
except OSError:
    raise SystemExit("Preview port 5198 is unavailable. Check existing preview windows.")
with server:
    print(url, "Press Ctrl+C to stop.", flush=True)
    if os.environ.get("SITE_NO_BROWSER") != "1":
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
