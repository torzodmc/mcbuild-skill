#!/usr/bin/env python3
"""Stitch a master .mcassembly.json (or single .mcbuild.json) and all referenced
module / area JSON files into one self-contained clickable offline view_<slug>.html.

Zero external dependencies (Python 3.8+ standard library only).
Works across local machines, Antigravity, Gemini, ChatGPT, and Claude sandboxes.

Usage:
  python stitch_to_html.py
  python stitch_to_html.py grand_citadel.mcassembly.json
  python stitch_to_html.py path/to/master.mcassembly.json -o view_citadel.html
  python stitch_to_html.py master.mcassembly.json --template ./standalone-template.html
"""

from __future__ import annotations

import argparse
import html
import json
import os
from pathlib import Path
import re
import sys
import urllib.error
import urllib.request

TEMPLATE_MARKER = "/*__MCBUILD_EMBEDDED_BUILD_JSON__*/null"
GITHUB_RAW_TEMPLATE_URL = (
    "https://raw.githubusercontent.com/torzodmc/mcbuild-skill/main/tools/standalone-template.html"
)
GITHUB_RAW_SCRIPT_URL = (
    "https://raw.githubusercontent.com/torzodmc/mcbuild-skill/main/tools/stitch_to_html.py"
)


def clean_json_text(raw: str) -> str:
    """Strip UTF-8 BOM and accidental wrapping markdown ```json fences."""
    trimmed = raw.lstrip("\ufeff").strip()
    fence = re.match(r"^```(?:json)?\s*\r?\n([\s\S]*?)\r?\n```\s*$", trimmed, re.IGNORECASE)
    if fence:
        return fence.group(1).strip()
    if not trimmed.startswith("{"):
        inner = re.search(r"```(?:json)?\s*\r?\n(\{[\s\S]*?\})\s*\r?\n```", trimmed, re.IGNORECASE)
        if inner:
            return inner.group(1).strip()
    return trimmed


def load_json_file(path: Path) -> tuple[str, dict]:
    text = clean_json_text(path.read_text(encoding="utf-8"))
    data = json.loads(text)
    if not isinstance(data, dict):
        raise ValueError(f"Expected a JSON object in {path}")
    return json.dumps(data, ensure_ascii=False), data


def safe_slug(name: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9_-]+", "_", name.strip().lower()).strip("_")
    return slug or "build"


def resolve_referenced_file(master_dir: Path, declared_path: str) -> Path | None:
    """Resolve a module/area JSON path resiliently across nested or flattened AI sandboxes."""
    norm = declared_path.replace("\\", "/").strip()
    while norm.startswith("./"):
        norm = norm[2:]
    basename = Path(norm).name

    # 1. Exact declared relative path next to master JSON
    cand = (master_dir / norm).resolve()
    if cand.is_file():
        return cand

    # 2. Common subfolders (handles AI writing "gatehouse.mcbuild.json" vs "modules/gatehouse.mcbuild.json")
    for sub in ("modules", "areas", ""):
        c2 = (master_dir / sub / basename).resolve() if sub else (master_dir / basename).resolve()
        if c2.is_file():
            return c2

    # 3. Shallow recursive search under master_dir by filename (max depth 3)
    skip_dirs = {".git", "node_modules", "__pycache__", "dist"}
    for root, dirs, files in os.walk(master_dir):
        rel_parts = Path(root).relative_to(master_dir).parts
        if len(rel_parts) >= 3:
            dirs[:] = []
            continue
        dirs[:] = [d for d in dirs if d not in skip_dirs]
        if basename in files:
            return Path(root) / basename

    return None


def discover_master_file(search_dir: Path) -> Path:
    assemblies = sorted(search_dir.glob("*.mcassembly.json"))
    if assemblies:
        return assemblies[0]
    nested_assemblies = sorted(search_dir.glob("*/*.mcassembly.json"))
    if nested_assemblies:
        return nested_assemblies[0]
    blueprints = sorted(search_dir.glob("*.mcbuild.json"))
    if len(blueprints) == 1:
        return blueprints[0]
    if len(blueprints) > 1:
        raise FileNotFoundError(
            f"Found multiple .mcbuild.json files in {search_dir} and no .mcassembly.json. "
            "Pass the master file path explicitly."
        )
    raise FileNotFoundError(
        f"No .mcassembly.json or .mcbuild.json found in {search_dir}. "
        "Pass the master file path explicitly."
    )


def find_or_download_template(explicit_template: str | None, script_dir: Path) -> tuple[str, str]:
    candidates: list[Path] = []
    if explicit_template:
        p = Path(explicit_template).expanduser().resolve()
        if not p.is_file():
            raise FileNotFoundError(f"Template file not found: {p}")
        return p.read_text(encoding="utf-8"), str(p)

    candidates.extend(
        [
            script_dir / "standalone-template.html",
            script_dir.parent / "tools" / "standalone-template.html",
            script_dir.parent / "dist" / "standalone-template.html",
            Path.cwd() / "standalone-template.html",
            Path.home() / ".mcbuild" / "standalone-template.html",
        ]
    )
    for c in candidates:
        if c.is_file():
            return c.read_text(encoding="utf-8"), str(c)

    # Attempt downloading the self-contained viewer template from GitHub
    print(f"Downloading viewer template from:\n  {GITHUB_RAW_TEMPLATE_URL}")
    req = urllib.request.Request(
        GITHUB_RAW_TEMPLATE_URL,
        headers={"User-Agent": "mcbuild-stitch-to-html/1.0"},
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            text = resp.read().decode("utf-8")
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        raise RuntimeError(
            "Could not find standalone-template.html locally and downloading from GitHub failed.\n"
            f"Reason: {exc}\n"
            "If this environment blocks internet access, download or upload:\n"
            f"  {GITHUB_RAW_TEMPLATE_URL}\n"
            "next to stitch_to_html.py (or pass --template <path>) and re-run."
        ) from exc

    if TEMPLATE_MARKER not in text:
        raise RuntimeError(
            "Downloaded standalone-template.html is missing the embedded build marker."
        )

    # Best-effort local cache so repeated runs stay offline
    for cache_path in (script_dir / "standalone-template.html", Path.home() / ".mcbuild" / "standalone-template.html"):
        try:
            cache_path.parent.mkdir(parents=True, exist_ok=True)
            cache_path.write_text(text, encoding="utf-8")
            break
        except OSError:
            continue

    return text, GITHUB_RAW_TEMPLATE_URL


def collect_assembly_bundle(master_path: Path) -> tuple[dict, list[str], list[str]]:
    master_dir = master_path.parent.resolve()
    master_text, master_obj = load_json_file(master_path)
    linked: dict[str, object] = {}
    warnings: list[str] = []
    missing: list[str] = []

    is_assembly = (
        master_path.name.lower().endswith(".mcassembly.json")
        or ("modules" in master_obj and "placements" in master_obj)
    )

    if is_assembly:
        modules = master_obj.get("modules")
        if not isinstance(modules, dict):
            raise ValueError(f"Master assembly {master_path.name} is missing a 'modules' object.")
        for mod_id, mod_def in modules.items():
            if not isinstance(mod_def, dict) or not isinstance(mod_def.get("file"), str):
                missing.append(f"module '{mod_id}': missing 'file' string")
                continue
            declared = mod_def["file"].replace("\\", "/").strip()
            found = resolve_referenced_file(master_dir, declared)
            if not found:
                missing.append(f"module '{mod_id}' -> {declared}")
                continue
            if found.resolve() != (master_dir / declared).resolve():
                warnings.append(f"Resolved '{declared}' via fallback -> {found}")
            _, mod_obj = load_json_file(found)
            linked[declared] = mod_obj
            linked[declared.lstrip("./")] = mod_obj

            # Also bundle optional areaFiles referenced by this module
            area_files = mod_obj.get("areaFiles")
            if isinstance(area_files, dict):
                for zone_name, area_rel in area_files.items():
                    if not isinstance(area_rel, str):
                        continue
                    norm_area = area_rel.replace("\\", "/").strip()
                    area_found = resolve_referenced_file(found.parent, norm_area) or resolve_referenced_file(master_dir, norm_area)
                    if not area_found:
                        missing.append(f"areaFile '{zone_name}' (in {mod_id}) -> {norm_area}")
                        continue
                    _, area_obj = load_json_file(area_found)
                    linked[norm_area] = area_obj
                    linked[norm_area.lstrip("./")] = area_obj
                    # Ensure module areaFiles key resolves whether relative to module dir or root
                    mod_rel = f"{Path(declared).parent.as_posix()}/{norm_area}".lstrip("./")
                    if not mod_rel.startswith("."):
                        linked[mod_rel] = area_obj

        payload = {
            "filename": master_path.name,
            "kind": "assembly",
            "content": master_text,
            "linkedFiles": linked,
        }
    else:
        area_files = master_obj.get("areaFiles")
        if isinstance(area_files, dict):
            for zone_name, area_rel in area_files.items():
                if not isinstance(area_rel, str):
                    continue
                norm_area = area_rel.replace("\\", "/").strip()
                area_found = resolve_referenced_file(master_dir, norm_area)
                if not area_found:
                    missing.append(f"areaFile '{zone_name}' -> {norm_area}")
                    continue
                _, area_obj = load_json_file(area_found)
                linked[norm_area] = area_obj
                linked[norm_area.lstrip("./")] = area_obj
        payload = {
            "filename": master_path.name,
            "kind": "json",
            "content": master_text,
            "linkedFiles": linked,
        }

    return payload, missing, warnings


def build_html(template_html: str, payload: dict) -> str:
    if TEMPLATE_MARKER not in template_html:
        raise ValueError("Template HTML is missing /*__MCBUILD_EMBEDDED_BUILD_JSON__*/null marker.")
    payload_json = (
        json.dumps(payload, ensure_ascii=False)
        .replace("<", "\\u003c")
        .replace("\u2028", "\\u2028")
        .replace("\u2029", "\\u2029")
    )
    meta_name = ""
    try:
        meta_obj = json.loads(payload["content"]).get("meta", {})
        if isinstance(meta_obj, dict):
            meta_name = str(meta_obj.get("name") or "")
    except Exception:
        pass
    title = html.escape(meta_name or payload["filename"])
    out_html = template_html.replace(TEMPLATE_MARKER, payload_json, 1)
    out_html = out_html.replace(
        "<title>MCBuild 3D Studio</title>",
        f"<title>MCBuild 3D Studio - {title}</title>",
        1,
    )
    return out_html


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Stitch master .mcassembly.json + module JSONs into one standalone offline view_<slug>.html."
    )
    parser.add_argument(
        "master",
        nargs="?",
        help="Path to master .mcassembly.json (or single .mcbuild.json). Auto-discovers in --dir if omitted.",
    )
    parser.add_argument(
        "--dir",
        default=".",
        help="Directory to search when master path is omitted (default: current directory).",
    )
    parser.add_argument(
        "-o",
        "--out",
        help="Output HTML file path (default: <master-dir>/view_<slug>.html).",
    )
    parser.add_argument(
        "--template",
        help="Optional local path to standalone-template.html (skips auto-search/download).",
    )
    parser.add_argument(
        "--allow-missing",
        action="store_true",
        help="Write HTML even if some referenced module/area files are missing.",
    )
    args = parser.parse_args()

    script_dir = Path(__file__).resolve().parent
    search_dir = Path(args.dir).expanduser().resolve()
    master_path = Path(args.master).expanduser().resolve() if args.master else discover_master_file(search_dir)

    if not master_path.is_file():
        print(f"ERROR: Master file not found: {master_path}", file=sys.stderr)
        return 1

    payload, missing, warnings = collect_assembly_bundle(master_path)
    for w in warnings:
        print(f"NOTE: {w}")
    if missing:
        print("MISSING referenced files:", file=sys.stderr)
        for m in missing:
            print(f"  - {m}", file=sys.stderr)
        if not args.allow_missing:
            print("Fix the missing files above (or pass --allow-missing) and re-run.", file=sys.stderr)
            return 1

    template_html, template_src = find_or_download_template(args.template, script_dir)
    out_html = build_html(template_html, payload)

    stem = master_path.name
    for suf in (".mcassembly.json", ".mcbuild.json", ".json"):
        if stem.lower().endswith(suf):
            stem = stem[: -len(suf)]
            break
    out_path = (
        Path(args.out).expanduser().resolve()
        if args.out
        else master_path.parent / f"view_{safe_slug(stem)}.html"
    )
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(out_html, encoding="utf-8")

    linked_count = len(payload.get("linkedFiles", {}))
    print(f"Master:   {master_path}")
    print(f"Kind:     {payload['kind']} ({linked_count} linked key(s))")
    print(f"Template: {template_src}")
    print(f"Output:   {out_path} ({round(len(out_html.encode('utf-8')) / 1024)} KB)")
    print("Open the HTML file directly in any browser (works offline with Shaders + Walk + Export).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
