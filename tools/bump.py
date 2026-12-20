#!/usr/bin/env python3
"""
StartPage 一键版本递增 + 门禁校验工具（供人工与 AI 维护使用）。

用法：
  python3 tools/bump.py --check                   # 仅校验版本/资源引用/CSS 预算/大括号平衡
  python3 tools/bump.py --patch                   # 递增小版本号（X.Y.Z -> X.Y.(Z+1)）与 build+1 并校验
  python3 tools/bump.py --version 2.43.175 --build 987
"""
import argparse
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent


def read_state():
    manifest = json.loads((ROOT / "manifest.json").read_text("utf-8"))
    html = (ROOT / "index.html").read_text("utf-8")
    m = re.search(r"build\s+(\d+)", html)
    if not m:
        raise RuntimeError("index.html missing build marker")
    return manifest["version"], int(m.group(1))


def bump_files(old_ver, old_build, new_ver, new_build):
    targets = [
        ("manifest.json", f'"version": "{old_ver}"', f'"version": "{new_ver}"'),
        ("boot.js", f"webwallgl.global.min.js?v={old_build}", f"webwallgl.global.min.js?v={new_build}"),
        ("modules/we.js", f"webwallgl.global.min.js?v={old_build}", f"webwallgl.global.min.js?v={new_build}"),
        ("README.md", f"**{old_ver} / build {old_build}**", f"**{new_ver} / build {new_build}**"),
        ("docs/STATUS.md", f"`{old_ver} / build {old_build}`", f"`{new_ver} / build {new_build}`"),
        ("docs/HANDOVER.md", f"`{old_ver} / build {old_build}`", f"`{new_ver} / build {new_build}`"),
    ]
    for rel, src, dst in targets:
        p = ROOT / rel
        txt = p.read_text("utf-8")
        if src not in txt:
            print(f"WARN {rel}: pattern not found ({src})")
            continue
        p.write_text(txt.replace(src, dst), "utf-8")
        print(f"UPDATED {rel}")

    idx = ROOT / "index.html"
    htxt = idx.read_text("utf-8")
    htxt = htxt.replace(f"?v={old_build}", f"?v={new_build}").replace(f"build {old_build}", f"build {new_build}")
    idx.write_text(htxt, "utf-8")
    print("UPDATED index.html")


def run_checks():
    failed = False

    def fail(msg):
        nonlocal failed
        failed = True
        print("FAIL", msg)

    def ok(msg):
        print("OK  ", msg)

    ver, build = read_state()
    build_s = str(build)
    ok(f"version {ver} / build {build_s}")

    html = (ROOT / "index.html").read_text("utf-8")
    for asset in [
        "app.js", "extra.js", "ui-final.css", "ui-glass.css", "glass-real.css",
        "boot-theme.js", "boot.js", "boot-mode.js", "boot-body.js",
    ]:
        m = re.search(re.escape(asset) + r"\?v=(\d+)", html)
        if not m or m.group(1) != build_s:
            fail(f"asset {asset} query mismatch")
    lqs = re.findall(r'(?:href|src)="(?!https?:)([^"]+?)\?v=(\d+)"', html)
    bad = [x for x in lqs if x[1] != build_s]
    if bad:
        fail(f"mismatched local queries: {bad}")
    else:
        ok(f"local asset queries {len(lqs)} v={build_s}")

    for f in ["modules/we.js", "boot.js"]:
        m = re.search(r"webwallgl\.global\.min\.js\?v=(\d+)", (ROOT / f).read_text("utf-8"))
        if not m or m.group(1) != build_s:
            fail(f"webwallgl query mismatch in {f}")
    ok("webwallgl queries synced")

    budget = json.loads((ROOT / "tools/css-budget.json").read_text("utf-8"))
    tot = 0
    for rel, lim in budget["files"].items():
        txt = (ROOT / rel).read_text("utf-8")
        n = len(re.findall(r"!important", txt))
        tot += n
        if n > lim:
            fail(f"css !important {rel}: {n} > {lim}")
        cleaned = re.sub(r"/\*.*?\*/", "", txt, flags=re.S)
        cleaned = re.sub(r'"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'', "", cleaned)
        if cleaned.count("{") != cleaned.count("}"):
            fail(f"unbalanced braces in {rel}")
    if tot > budget["total"]:
        fail(f"total css !important {tot} > {budget['total']}")
    else:
        ok(f"css !important {tot}/{budget['total']} (all files within budget)")

    for marker in ["临时性能诊断", "临时错误捕获", "spErrBox"]:
        for p in [ROOT / "index.html", ROOT / "extra.js", ROOT / "boot-theme.js"] + list((ROOT / "modules").glob("*.js")):
            if marker in p.read_text("utf-8"):
                fail(f"temp marker '{marker}' in {p.relative_to(ROOT)}")
    ok("no temporary diagnostics")

    return not failed


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="Only run checks")
    ap.add_argument("--patch", action="store_true", help="Bump patch version and build +1")
    ap.add_argument("--version", help="Explicit target version X.Y.Z")
    ap.add_argument("--build", type=int, help="Explicit target build number")
    args = ap.parse_args()

    if not args.check:
        old_ver, old_build = read_state()
        if args.patch:
            parts = [int(x) for x in old_ver.split(".")]
            parts[-1] += 1
            new_ver = ".".join(str(x) for x in parts)
            new_build = old_build + 1
        elif args.version and args.build:
            new_ver, new_build = args.version, args.build
        else:
            ap.error("Specify --check, --patch, or both --version and --build")
        bump_files(old_ver, old_build, new_ver, new_build)

    sys.exit(0 if run_checks() else 1)


if __name__ == "__main__":
    main()
