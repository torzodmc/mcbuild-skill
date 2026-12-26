#!/usr/bin/env python3
"""Cross-platform installer for MCBuild, MCBuild-Large & MCBuild-Redstone Antigravity skills (zero .bat dependencies)."""

from __future__ import annotations

import os
from pathlib import Path
import subprocess
import sys


def run_npm(args: list[str], cwd: Path) -> int:
    use_shell = os.name == "nt"
    if use_shell:
        cmd = "npm " + " ".join(args)
        proc = subprocess.run(cmd, cwd=str(cwd), shell=True)
    else:
        proc = subprocess.run(["npm", *args], cwd=str(cwd), shell=False)
    return proc.returncode


def main() -> int:
    script_dir = Path(__file__).resolve().parent
    repo_root = script_dir.parent if (script_dir.parent / "package.json").is_file() else script_dir
    print(f"Installing /mcbuild, /mcbuild-large, and /mcbuild-redstone skills from {repo_root}...")

    if not (repo_root / "node_modules").exists():
        print("node_modules not found; running npm install...")
        rc = run_npm(["install"], repo_root)
        if rc != 0:
            print("npm install failed. Ensure Node.js 20+ and npm are installed.", file=sys.stderr)
            return rc

    rc = run_npm(["run", "install:skill"], repo_root)
    if rc != 0:
        print("Skill installation failed.", file=sys.stderr)
        return rc

    print("\nDone! Start a new Antigravity chat and invoke /mcbuild, /mcbuild-large, or /mcbuild-redstone.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
