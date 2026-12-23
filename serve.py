"""Serve BioBalance and publish design.json from the editor."""

import argparse
import hmac
import json
import os
from pathlib import Path
from tempfile import NamedTemporaryFile
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
DESIGN = ROOT / "design.json"
MAX_BYTES = 8 * 1024 * 1024
ASSETS = {"all-pages-neumorphism.css", "index.html", "style.css", "app.js", "blueprint.js", "microbiome.webp",
          "neumorphism-preview.css", "designer.css", "designer.js", "portrait.js", "portrait-data.js", "portrait-art.js", "portrait.css", "design.json",
          "microbiome-evidence.js", "microbiome-rules.js", "questionnaire.css", "questionnaire-knowledge.js", "questionnaire-rules.js", "questionnaire-ui.js",
          "microbe-workspace.js", "microbe-workspace.css", "session.js", "qr.js", "fingerprint.js", "archive.js", "archive.css", "print.css",
          "vendor/qrcode-generator.js", "vendor/html-to-image.js", "vendor/pdf-lib.js",
          "toy-recognition.js", "kiosk-print.js", "toy-recognition.css", "models/toy_best.onnx", "models/toy-classes.json",
          "vendor/ort/ort.webgpu.min.mjs", "vendor/ort/ort-wasm-simd-threaded.asyncify.mjs",
          "vendor/ort/ort-wasm-simd-threaded.asyncify.wasm"}


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def send_json(self, payload):
        body = json.dumps(payload, ensure_ascii=False).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == "/api/design":
            self.send_json({"version": 1, "design": json.loads(DESIGN.read_text()),
                            "publishEnabled": bool(os.environ.get("BIOBALANCE_EDITOR_KEY"))
                            or self.server.server_address[0] == "127.0.0.1"})
        elif path == "/" or path[1:] in ASSETS:
            super().do_GET()
        else:
            self.send_error(404)

    def do_HEAD(self):
        if urlsplit(self.path).path in {"/", *("/" + asset for asset in ASSETS)}:
            super().do_HEAD()
        else:
            self.send_error(404)

    def do_PUT(self):
        if self.path != "/api/design":
            self.send_error(404)
            return
        host = self.headers.get("Host", "")
        origin = self.headers.get("Origin", "")
        if origin not in {"http://" + host, "https://" + host}:
            self.send_error(403)
            return
        publish_key = os.environ.get("BIOBALANCE_EDITOR_KEY")
        if publish_key:
            supplied = self.headers.get("Authorization", "").encode()
            if not hmac.compare_digest(supplied, ("Bearer " + publish_key).encode()):
                self.send_error(401)
                return
        elif self.server.server_address[0] != "127.0.0.1" or urlsplit("//" + host).hostname not in {"localhost", "127.0.0.1"}:
            self.send_error(403, "Set BIOBALANCE_EDITOR_KEY to enable shared publishing")
            return
        if self.headers.get_content_type() != "application/json":
            self.send_error(415)
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= MAX_BYTES:
                self.send_error(413)
                return
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict) or len(data) > 1000 or any(not isinstance(value, dict) for value in data.values()):
                raise ValueError("Invalid design")
        except (ValueError, RecursionError):
            self.send_error(400)
            return
        with NamedTemporaryFile(mode="w", encoding="utf-8", dir=ROOT, delete=False) as temp:
            temporary_path = Path(temp.name)
            try:
                json.dump(data, temp, ensure_ascii=False, indent=2, allow_nan=False)
                temp.close()
                temporary_path.replace(DESIGN)
            finally:
                temporary_path.unlink(missing_ok=True)
        self.send_json({"saved": True})


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", default=3002, type=int)
    parser.add_argument("--bind", default="127.0.0.1")
    options = parser.parse_args()
    with ThreadingHTTPServer((options.bind, options.port), Handler) as server:
        server.serve_forever()
