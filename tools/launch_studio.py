#!/usr/bin/env python3
"""
MCBuild 3D Studio Launcher (Cross-Platform Python Standard Library Edition).

Replaces OS-specific .bat scripts so the entire MCBuild repository and skill
bundle stays 100% pure cross-platform source/HTML without batch files.
"""

from __future__ import annotations

import argparse
import http.server
import json
import mimetypes
import shutil
import socket
import subprocess
import sys
import urllib.parse
import webbrowser
from pathlib import Path


def detect_kind(path: Path) -> str | None:
    lower = path.name.lower()
    if lower.endswith(".mcassembly.json"):
        return "assembly"
    if lower.endswith(".json"):
        return "json"
    if lower.endswith(".litematic"):
        return "litematic"
    if lower.endswith(".schem"):
        return "schem"
    if lower.endswith(".nbt"):
        return "nbt"
    return None


def safe_resolve_under(base_dir: Path, rel_path: str) -> Path:
    base_resolved = base_dir.resolve()
    target = (base_resolved / rel_path).resolve()
    if target != base_resolved and base_resolved not in target.parents:
        raise PermissionError(f"Path escapes build folder: {rel_path}")
    return target


def ensure_dist_built(root: Path) -> Path:
    dist_dir = root / "dist"
    if (dist_dir / "index.html").is_file() and (dist_dir / "mcmeta" / "blocks.json").is_file():
        return dist_dir

    npm_cmd = shutil.which("npm")
    if not npm_cmd:
        raise RuntimeError(
            "Missing built dist/ assets and 'npm' was not found. Run 'npm install && npm run build:skill' first."
        )
    if not (root / "node_modules").exists():
        print("First-time setup: running npm install...")
        subprocess.run([npm_cmd, "install"], cwd=str(root), check=True)
    print("Building MCBuild 3D Studio assets...")
    subprocess.run([npm_cmd, "run", "build:skill"], cwd=str(root), check=True)
    return dist_dir


def pick_free_port(start_port: int) -> int:
    for offset in range(48):
        candidate = start_port + offset
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            try:
                sock.bind(("127.0.0.1", candidate))
                return candidate
            except OSError:
                continue
    raise RuntimeError(f"No free local TCP ports found near {start_port}")


def make_handler(dist_dir: Path, build_file: Path | None, build_kind: str | None):
    dist_resolved = dist_dir.resolve()

    class StudioHandler(http.server.BaseHTTPRequestHandler):
        def log_message(self, format: str, *args) -> None:  # noqa: A003
            return

        def send_bytes(self, code: int, content_type: str, data: bytes) -> None:
            self.send_response(code)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self) -> None:  # noqa: N802
            parsed = urllib.parse.urlparse(self.path)
            path_only = parsed.path
            params = urllib.parse.parse_qs(parsed.query)

            if path_only == "/__mcbuild_autoload_meta":
                payload = json.dumps(
                    {
                        "hasFile": build_file is not None,
                        "filename": build_file.name if build_file else None,
                        "kind": build_kind,
                    }
                ).encode("utf-8")
                self.send_bytes(200, "application/json; charset=utf-8", payload)
                return

            if path_only == "/__mcbuild_autoload_file":
                if not build_file or not build_file.is_file():
                    self.send_bytes(404, "text/plain; charset=utf-8", b"No autoload file configured")
                    return
                ctype = (
                    "application/json; charset=utf-8"
                    if build_kind in ("json", "assembly")
                    else "application/octet-stream"
                )
                self.send_bytes(200, ctype, build_file.read_bytes())
                return

            if path_only in ("/__mcbuild_assembly_module", "/__mcbuild_area_file"):
                rel = (params.get("path") or [""])[0]
                if not build_file or not rel:
                    self.send_bytes(404, "text/plain; charset=utf-8", b"Not Found")
                    return
                if path_only == "/__mcbuild_assembly_module" and build_kind != "assembly":
                    self.send_bytes(404, "text/plain; charset=utf-8", b"Not Found")
                    return
                if path_only == "/__mcbuild_area_file" and build_kind != "json":
                    self.send_bytes(404, "text/plain; charset=utf-8", b"Not Found")
                    return
                try:
                    target = safe_resolve_under(build_file.parent, rel)
                except PermissionError as exc:
                    self.send_bytes(403, "text/plain; charset=utf-8", str(exc).encode("utf-8"))
                    return
                if not target.is_file():
                    self.send_bytes(404, "text/plain; charset=utf-8", b"Linked file not found")
                    return
                self.send_bytes(200, "application/json; charset=utf-8", target.read_bytes())
                return

            rel_path = urllib.parse.unquote(path_only).lstrip("/") or "index.html"
            candidate = (dist_resolved / rel_path).resolve()
            if candidate != dist_resolved and dist_resolved not in candidate.parents:
                self.send_bytes(403, "text/plain; charset=utf-8", b"Forbidden")
                return

            if not candidate.is_file():
                if not candidate.suffix:
                    candidate = dist_resolved / "index.html"
                else:
                    self.send_bytes(404, "text/plain; charset=utf-8", b"Not Found")
                    return

            guessed, _ = mimetypes.guess_type(str(candidate))
            ctype = guessed or "application/octet-stream"
            if ctype.startswith("text/") or ctype in ("application/javascript", "application/json"):
                ctype = f"{ctype}; charset=utf-8"
            self.send_bytes(200, ctype, candidate.read_bytes())

    return StudioHandler


def main() -> int:
    parser = argparse.ArgumentParser(description="Launch MCBuild 3D Studio in your browser.")
    parser.add_argument(
        "build_file",
        nargs="?",
        help="Optional .mcbuild.json, .mcassembly.json, .litematic, .schem, or .nbt file",
    )
    parser.add_argument("--port", type=int, default=4173, help="Starting local HTTP port")
    parser.add_argument("--no-open", action="store_true", help="Do not auto-open browser window")
    args = parser.parse_args()

    script_dir = Path(__file__).resolve().parent
    # Supports both installed skill folder (<skill>/launch_studio.py + <skill>/dist)
    # and repo tools folder (<repo>/tools/launch_studio.py + <repo>/dist).
    if (script_dir / "dist").exists():
        root = script_dir
    elif (script_dir.parent / "package.json").is_file() or (script_dir.parent / "dist").exists():
        root = script_dir.parent
    else:
        root = script_dir
    dist_dir = ensure_dist_built(root)

    build_file: Path | None = None
    build_kind: str | None = None
    if args.build_file:
        build_file = Path(args.build_file).resolve()
        if not build_file.is_file():
            print(f"Error: Build file not found: {build_file}", file=sys.stderr)
            return 1
        build_kind = detect_kind(build_file)
        if not build_kind:
            print(f"Error: Unsupported file extension: {build_file.name}", file=sys.stderr)
            return 1

    port = pick_free_port(max(1024, args.port))
    server = http.server.ThreadingHTTPServer(
        ("127.0.0.1", port), make_handler(dist_dir, build_file, build_kind)
    )
    url = f"http://127.0.0.1:{port}/" + ("?autoload=1" if build_file else "")
    print(f"MCBuild 3D Studio running at {url}")
    if build_file:
        print(f"Loaded build: {build_file}")
    print("Press Ctrl+C to stop.")

    if not args.no_open:
        webbrowser.open(url)

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down MCBuild 3D Studio...")
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
