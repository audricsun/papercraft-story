#!/usr/bin/env python3
"""Simple static CI checks for the papercraft-stories game.

Builds the runtime site into a temp directory with scripts/build-site.sh, then
verifies file layout, JS syntax, local asset references, audio sample manifest
and GitHub Pages size limits.
"""
from __future__ import annotations

import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FAILURES: list[str] = []
CHECKS = 0


def check(cond: bool, msg: str) -> None:
    global CHECKS
    CHECKS += 1
    if not cond:
        FAILURES.append(msg)
        print(f"FAIL: {msg}")
    else:
        print(f"ok: {msg}")


def local_target(ref: str, base: Path) -> Path | None:
    """Resolve a local relative URL to a filesystem path, or None for external/special URLs."""
    ref = ref.strip()
    if not ref or ref.startswith(("#", "data:", "blob:", "mailto:", "javascript:", "//")):
        return None
    if re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*:", ref):
        return None
    ref = ref.split("#", 1)[0].split("?", 1)[0]
    if not ref:
        return None
    return (base / ref).resolve()


def check_references(site: Path) -> None:
    html_ref = re.compile(r"""(?:src|href|data-src)\s*=\s*["']([^"']+)["']""")
    import_ref = re.compile(r"""(?:from\s*|import\s*)["']([^"']+)["']""")
    dynamic_import = re.compile(r"""import\s*\(\s*["']([^"']+)["']\s*\)""")
    string_asset = re.compile(
        r"""["'](\.{1,2}/[^"'\s)]+?\.(?:js|mjs|css|html|png|webp|gif|jpg|jpeg|svg|mp3|json))(?:\?[^"']*)?["']"""
    )

    for html in sorted(site.glob("*.html")):
        text = html.read_text(encoding="utf-8", errors="replace")
        for ref in html_ref.findall(text):
            target = local_target(ref, html.parent)
            if target is not None:
                check(target.exists(), f"{html.name}: reference exists: {ref}")
        # importmap entries such as "three": "./vendor/three.module.js"
        for key, ref in re.findall(r'"([^"]+)"\s*:\s*"(\./[^"]*)"', text):
            target = local_target(ref, html.parent)
            if target is not None and not ref.endswith("/"):
                check(target.exists(), f"{html.name}: importmap {key} -> {ref}")

    for js in sorted([*site.glob("*.js"), *site.glob("src/*.js"), *site.glob("lib/*.js")]):
        rel = js.relative_to(site)
        text = js.read_text(encoding="utf-8", errors="replace")
        for ref in import_ref.findall(text) + dynamic_import.findall(text):
            if ref.startswith((".", "/")):
                target = local_target(ref, js.parent)
                if target is not None:
                    check(target.exists(), f"{rel}: import exists: {ref}")
        for ref in string_asset.findall(text):
            target = local_target(ref, js.parent)
            if target is not None and not target.is_dir():
                check(target.exists(), f"{rel}: asset exists: {ref}")


def collect_audio_manifest(audio_js: Path) -> set[str]:
    text = audio_js.read_text(encoding="utf-8")
    block = re.search(r"const SAMPLE_NOTES = \{(.*?)\n\};", text, re.S)
    if not block:
        return set()
    expected: set[str] = set()
    for inst, body in re.findall(r"(\w+)\s*:\s*\{([^}]*)\}", block.group(1)):
        for note in re.findall(r"([A-G][s#]?-?\d+)\s*:", body):
            expected.add(f"audio/samples/{inst}/{note}.mp3")
    return expected


def main() -> int:
    node = shutil.which("node")
    check(node is not None, "node is available for syntax checks")

    with tempfile.TemporaryDirectory(prefix="papercraft-site-") as td:
        site = Path(td) / "_site"
        build = subprocess.run(
            ["bash", str(ROOT / "scripts/build-site.sh"), str(site)],
            cwd=ROOT, text=True, capture_output=True,
        )
        check(build.returncode == 0, f"build-site.sh succeeds ({build.stdout.strip() or build.stderr.strip()})")
        if build.returncode != 0:
            return 1

        required = [
            "index.html", "abyss.html", "scene.js", "scene-abyss.js", "harness.js", ".nojekyll",
            "src/art.js", "src/audio.js", "src/dungeon-art.js", "src/hero.js",
            "lib/paperkit-2d.js", "lib/paperkit-3d.js", "lib/paper-life.js",
            "vendor/three.module.js", "vendor/three.core.js",
            "cards/wuyin-forest/output/holographic_card.html",
            "cards/wuyin-forest/output/holographic_card.webp",
        ]
        for rel in required:
            check((site / rel).is_file(), f"staged runtime file present: {rel}")

        excluded = [
            "frames", "docs", "README.md", ".github",
            "cards/wuyin-forest/01_raw_layers",
            "cards/wuyin-forest/02_matted",
            "cards/wuyin-forest/03_processed",
        ]
        for rel in excluded:
            check(not (site / rel).exists(), f"non-runtime path excluded: {rel}")

        expected_audio = collect_audio_manifest(site / "src/audio.js")
        actual_audio = {str(p.relative_to(site)) for p in (site / "audio/samples").glob("*/*.mp3")}
        check(bool(expected_audio), f"audio manifest parsed ({len(expected_audio)} samples)")
        check(expected_audio == actual_audio,
              f"audio samples match manifest (expected {len(expected_audio)}, staged {len(actual_audio)})")
        check((site / "audio/SAMPLES-LICENSE.md").is_file(), "audio license kept with runtime site")

        check_references(site)

        if node:
            js_files = sorted(site.rglob("*.js"))
            bad = []
            for js in js_files:
                res = subprocess.run([node, "--check", str(js)], text=True, capture_output=True)
                if res.returncode != 0:
                    bad.append(f"{js.relative_to(site)}: {res.stderr.strip().splitlines()[-1] if res.stderr.strip() else 'syntax error'}")
            check(not bad, f"node --check passed for {len(js_files)} JS files" + (f" ({'; '.join(bad[:3])})" if bad else ""))

        card = (site / "cards/wuyin-forest/output/holographic_card.html").read_text(encoding="utf-8", errors="replace")
        check("<canvas" in card and "webgl2" in card.lower(), "holographic card HTML contains WebGL2 canvas")
        check("data:image/webp;base64," in card, "holographic card HTML is self-contained")

        files = [p for p in site.rglob("*") if p.is_file()]
        total = sum(p.stat().st_size for p in files)
        largest = max(files, key=lambda p: p.stat().st_size)
        check(largest.stat().st_size < 100 * 1024 * 1024,
              f"largest staged file < 100 MB ({largest.relative_to(site)}: {largest.stat().st_size / 1048576:.2f} MB)")
        check(total < 1024 * 1024 * 1024, f"staged site < 1 GB ({total / 1048576:.2f} MB, {len(files)} files)")

    print()
    if FAILURES:
        print(f"{len(FAILURES)} of {CHECKS} checks failed")
        return 1
    print(f"All {CHECKS} checks passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
