"""Windows local edition. Run with Python 3.14 (64-bit)."""
import argparse
import hashlib
import json
from pathlib import Path
import socket
import subprocess
import sys
import time
import urllib.request
import webbrowser

ROOT = Path(__file__).resolve().parent
ENV = ROOT / ".venv"
PYTHON = ENV / "Scripts/python.exe"
DIST = ROOT / "frontend/dist"
HOST, PORT = "127.0.0.1", 8765
URL = f"http://{HOST}:{PORT}/"


def run(*args):
    subprocess.run([str(PYTHON), "-I", "-X", "utf8", *args], check=True, cwd=ROOT)


def install(group):
    lock = ROOT / f"backend/windows-{group}.lock"
    digest = hashlib.sha256(lock.read_bytes()).hexdigest()
    marker = ENV / f".physics-{group}"
    if marker.exists() and marker.read_text() == digest:
        return
    print("正在安装本地依赖，需要联网…", group, flush=True)
    run("-m", "pip", "--isolated", "install", "--disable-pip-version-check",
        "--only-binary=:all:", "--require-hashes", "-r", str(lock))
    run("-m", "pip", "check")
    marker.write_text(digest)


def check_port():
    with socket.socket() as sock:
        try:
            sock.bind((HOST, PORT))
        except OSError:
            raise SystemExit("8765 端口不可用。请先检查是否已启动，关闭旧服务后重试。") from None


def serve(browser):
    # Never use a system proxy for loopback readiness checks.
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    proc = subprocess.Popen([str(PYTHON), "-I", "-X", "utf8", "-m", "uvicorn", "backend.app:app",
                             "--app-dir", str(ROOT), "--host", HOST, "--port", str(PORT),
                             "--no-access-log"], cwd=ROOT)
    try:
        for _ in range(120):
            if proc.poll() is not None:
                raise SystemExit("本地服务提前退出，请检查上方提示。")
            try:
                with opener.open(URL + "api/status", timeout=1) as response:
                    status = json.load(response)
                with opener.open(URL, timeout=1) as response:
                    if b'id="root"' not in response.read():
                        raise SystemExit("页面不完整，请重新解压安装包。")
                break
            except OSError:
                time.sleep(.25)
        else:
            raise SystemExit("本地服务未能及时就绪，请检查依赖和防火墙。")
        print("已读取模型配置，联网仍需授权。" if status.get("configured") else
              "离线检索可用。" + status.get("detail", ""), flush=True)
        print(URL, " 保持此窗口开启，按 Ctrl+C 停止。", flush=True)
        if browser:
            webbrowser.open(URL)
        proc.wait()
        if proc.returncode:
            raise SystemExit("服务已停止。")
    finally:
        if proc.poll() is None:
            proc.terminate()
            proc.wait()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--ocr", action="store_true", help="Install optional Windows OCR and exit")
    parser.add_argument("--no-browser", action="store_true")
    parser.add_argument("--install-only", action="store_true")
    args = parser.parse_args()
    if sys.platform != "win32" or sys.version_info[:2] != (3,14) or sys.maxsize < 2**32 or sys.implementation.name != "cpython":
        raise SystemExit("此安装器需要 Windows x64 的 CPython 3.14。也可直接打开单文件离线版。")
    if not (ROOT / "frontend/src/modelIds.json").is_file():
        raise SystemExit("缺少数学模型清单，请完整解压 Windows 包。")
    if not args.ocr and not args.install_only:
        check_port()
        if not (DIST / "index.html").is_file() or not any((DIST / "assets").glob("*.js")):
            raise SystemExit("缺少前端构建。请下载 Windows 本地包，源码用户先在 frontend 运行 npm.cmd ci 和 npm.cmd run build。")
    if not PYTHON.exists():
        print("正在创建独立 Python 环境…", flush=True)
        subprocess.run([sys.executable, "-I", "-X", "utf8", "-m", "venv", str(ENV)], check=True)
    install("core")
    run("-c", "import fastapi, httpx, sympy, dotenv, uvicorn")
    if args.ocr:
        install("ocr")
        run("-c", "from winrt.windows.media.ocr import OcrEngine; print('OCR:', [x.language_tag for x in OcrEngine.available_recognizer_languages])")
        return
    if not (ROOT / ".env").exists():
        template = (ROOT / ".env.example").read_bytes()
        with (ROOT / ".env").open("xb") as stream:
            stream.write(template)
    if not args.install_only:
        serve(not args.no_browser)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
    except subprocess.CalledProcessError:
        raise SystemExit("安装或依赖检查失败。检查网络、Python 版本和磁盘空间。OCR 可跳过，详见 docs/INSTALLATION.md。") from None
    except OSError as error:
        raise SystemExit(f"请检查安装目录权限、可用空间及网络。系统错误 {error.errno}") from None
