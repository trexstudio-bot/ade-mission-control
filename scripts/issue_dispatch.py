#!/usr/bin/env python3
"""Safe GitHub Issue intake & Draft PR helper for ADE Mission Control (Route A).

Python 3.9+ standard library only + `gh` CLI.
- Read-only `list` & `plan` subcommands for pulling GitHub Issues into `/run-workflow`
- Strips Antigravity control-plane env vars before spawning child processes
- Safe-by-default `open-pr` (defaults to `--draft`, fail-closed on git errors,
  blocks protected branches, validates --base/--repo against option injection, and blocks
  sensitive files in working tree (-uall, BOTH rename sides), branch diff (--no-renames),
  AND full branch commit history against base with core.quotepath=false)
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any

PROTECTED_BRANCHES = {"main", "master", "production", "prod", "release", "HEAD"}

BRANCH_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._/-]{0,79}$")
REPO_RE = re.compile(r"^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$")

STRIPPED_ENV_KEYS = {
    "ANTIGRAVITY_CSRF_TOKEN",
    "ANTIGRAVITY_LS_ADDRESS",
    "ANTIGRAVITY_PROJECT_ID",
    "ANTIGRAVITY_CONVERSATION_ID",
    "ANTIGRAVITY_ROOT_CONVERSATION_ID",
    "ANTIGRAVITY_TRAJECTORY_ID",
    "ANTIGRAVITY_AGENTAPI_EXE",
    "ADE_HTTP_TOKEN",
    "ADE_WEBHOOK_URL",
    "ADE_TELEGRAM_CHAT_ID",
}

SENSITIVE_RE = re.compile(
    r"(?:^|/)(?:\.env(?:\.(?!example$|sample$|template$|schema$|dist$).+)?|id_(?:rsa|ed25519|ecdsa|dsa)|[^/]*\.(?:pem|key|p12|pfx|jks|keystore|ppk)|(?:wg[0-9]*|wireguard[^/]*|vpn[-_][^/]+)\.conf|credentials\.json|[^/]*service[-_]?account[^/]*\.json|[^/]*client_secret[^/]*\.json|token\.json|\.(?:npmrc|pypirc|netrc|git-credentials|htpasswd)|secrets?\.(?:json|ya?ml|toml))$",
    re.IGNORECASE,
)


def sanitized_env() -> dict[str, str]:
    return {k: v for k, v in os.environ.items() if k not in STRIPPED_ENV_KEYS}


def run_cmd(cmd: list[str], cwd: Path, timeout: int = 30) -> tuple[int, str, str]:
    proc = subprocess.run(cmd, cwd=str(cwd), env=sanitized_env(), capture_output=True, text=True, timeout=timeout)
    return proc.returncode, proc.stdout, proc.stderr


def is_valid_branch(name: str) -> bool:
    if not name or not BRANCH_RE.match(name):
        return False
    if ".." in name or "@{" in name or "//" in name:
        return False
    if name.startswith("-") or name.endswith("/") or name.endswith(".") or name.endswith(".lock"):
        return False
    return True


def is_valid_repo(name: str | None) -> bool:
    if name is None:
        return True
    return bool(REPO_RE.match(name)) and ".." not in name


def detect_base_branch(cwd: Path) -> str:
    rc, out, _ = run_cmd(["git", "symbolic-ref", "--short", "refs/remotes/origin/HEAD"], cwd=cwd)
    if rc == 0 and out.strip():
        return out.strip().removeprefix("origin/")
    for cand in ("main", "master"):
        rc, _, _ = run_cmd(["git", "rev-parse", "--verify", f"refs/heads/{cand}"], cwd=cwd)
        if rc == 0:
            return cand
    return "main"


def resolve_base_ref(cwd: Path, target_base: str) -> str | None:
    for ref in (target_base, f"origin/{target_base}"):
        rc, _, _ = run_cmd(["git", "rev-parse", "--verify", "--quiet", ref], cwd=cwd)
        if rc == 0:
            return ref
    return None


def cmd_list(cwd: Path, repo: str | None, state: str, limit: int, as_json: bool) -> int:
    if not is_valid_repo(repo):
        payload = {"ok": False, "error": f"非法 repo 參數：{repo}", "issues": []}
        print(json.dumps(payload, ensure_ascii=False) if as_json else payload["error"])
        return 2
    if not shutil.which("gh"):
        payload = {"ok": False, "error": "gh CLI not found in PATH", "issues": []}
        print(json.dumps(payload, ensure_ascii=False) if as_json else payload["error"])
        return 1

    safe_limit = max(1, min(int(limit), 100))
    cmd = [
        "gh",
        "issue",
        "list",
        f"--state={state}",
        f"--limit={safe_limit}",
        "--json",
        "number,title,state,labels,url,updatedAt,body",
    ]
    if repo:
        cmd.append(f"--repo={repo}")

    rc, out, err = run_cmd(cmd, cwd=cwd)
    if rc != 0:
        msg = (err or out).strip() or f"gh issue list failed (exit {rc})"
        payload = {"ok": False, "error": msg, "issues": []}
        print(json.dumps(payload, ensure_ascii=False) if as_json else f"[ERROR] {msg}")
        return 1

    try:
        issues = json.loads(out or "[]")
    except json.JSONDecodeError as exc:
        payload = {"ok": False, "error": f"Invalid JSON from gh: {exc}", "issues": []}
        print(json.dumps(payload, ensure_ascii=False) if as_json else payload["error"])
        return 1

    if as_json:
        print(json.dumps({"ok": True, "count": len(issues), "issues": issues}, ensure_ascii=False, indent=2))
        return 0

    if not issues:
        print("目前冇符合條件嘅 GitHub Issues。")
        return 0
    for it in issues:
        labels = ", ".join(lb.get("name", "") for lb in (it.get("labels") or []) if isinstance(lb, dict))
        tag = f" [{labels}]" if labels else ""
        print(f"#{it['number']} {it['title']}{tag} — {it.get('url', '')}")
    return 0


def cmd_plan(cwd: Path, repo: str | None, numbers: list[int]) -> int:
    if not is_valid_repo(repo):
        print(json.dumps({"ok": False, "error": f"非法 repo 參數：{repo}"}, ensure_ascii=False))
        return 2
    if not shutil.which("gh"):
        print(json.dumps({"ok": False, "error": "gh CLI not found"}, ensure_ascii=False))
        return 1
    pack: list[dict[str, Any]] = []
    for num in numbers[:30]:
        cmd = ["gh", "issue", "view", str(num), "--json", "number,title,body,labels,url,state"]
        if repo:
            cmd.append(f"--repo={repo}")
        rc, out, err = run_cmd(cmd, cwd=cwd)
        if rc != 0:
            pack.append({"number": num, "error": (err or out).strip()})
        else:
            try:
                pack.append(json.loads(out))
            except json.JSONDecodeError as exc:
                pack.append({"number": num, "error": f"Invalid JSON: {exc}"})
    print(json.dumps({"ok": True, "tasks": pack}, ensure_ascii=False, indent=2))
    return 0


def cmd_open_pr(cwd: Path, title: str, body: str, base: str | None, ready: bool) -> int:
    if not shutil.which("gh") or not shutil.which("git"):
        print("[ERROR] git or gh CLI missing.", file=sys.stderr)
        return 1

    rc, cur_branch, err = run_cmd(["git", "rev-parse", "--abbrev-ref", "HEAD"], cwd=cwd)
    if rc != 0 or not cur_branch.strip():
        print(f"[BLOCKED] 無法確認目前 Git 分支（Fail-Closed）：{(err or '').strip()}", file=sys.stderr)
        return 2
    if cur_branch.strip() in PROTECTED_BRANCHES:
        print(f"[BLOCKED] 禁止直接從受保護分支 `{cur_branch.strip()}` 建立 PR。", file=sys.stderr)
        return 2

    target_base = base if base is not None else detect_base_branch(cwd)
    if not is_valid_branch(target_base):
        print(f"[BLOCKED] 非法基底分支名稱：`{target_base}`", file=sys.stderr)
        return 2

    resolved_base = resolve_base_ref(cwd, target_base)
    if not resolved_base:
        print(f"[BLOCKED] 無法解析基底分支 `{target_base}`（Fail-Closed，拒絕略過敏感檔檢查）。", file=sys.stderr)
        return 2

    # Safety check 1: working tree status (core.quotepath=false + -uall, inspect BOTH old & new on rename)
    candidates: list[str] = []
    rc, status_out, err = run_cmd(
        ["git", "-c", "core.quotepath=false", "status", "--porcelain", "-uall"], cwd=cwd
    )
    if rc != 0:
        print(f"[BLOCKED] git status 檢查失敗（Fail-Closed）：{(err or '').strip()}", file=sys.stderr)
        return 2
    for line in status_out.splitlines():
        if len(line) < 4:
            continue
        rel = line[3:].strip()
        if " -> " in rel:
            for part in rel.split(" -> "):
                cleaned = part.strip().strip('"')
                if cleaned:
                    candidates.append(cleaned)
        else:
            cleaned = rel.strip('"')
            if cleaned:
                candidates.append(cleaned)

    # Safety check 2: committed branch diff against base (--no-renames + core.quotepath=false)
    rc, committed_out, err = run_cmd(
        ["git", "-c", "core.quotepath=false", "diff", "--no-renames", "--name-only", f"{resolved_base}...HEAD", "--"],
        cwd=cwd,
    )
    if rc != 0:
        print(f"[BLOCKED] git diff 敏感檔掃描失敗（Fail-Closed）：{(err or '').strip()}", file=sys.stderr)
        return 2
    for line in committed_out.splitlines():
        rel = line.strip().strip('"')
        if rel:
            candidates.append(rel)

    # Safety check 3: full branch commit history (catches commit-then-delete secret leaks)
    rc, hist_out, err = run_cmd(
        ["git", "-c", "core.quotepath=false", "log", "--no-renames", "--format=", "--name-only", f"{resolved_base}..HEAD", "--"],
        cwd=cwd,
    )
    if rc != 0:
        print(f"[BLOCKED] git log 敏感檔掃描失敗（Fail-Closed）：{(err or '').strip()}", file=sys.stderr)
        return 2
    for line in hist_out.splitlines():
        rel = line.strip().strip('"')
        if rel:
            candidates.append(rel)

    for rel in candidates:
        if SENSITIVE_RE.search(rel.replace("\\", "/")):
            print(f"[BLOCKED] 偵測到敏感檔案 `{rel}`，拒絕建立 PR。", file=sys.stderr)
            return 2

    cmd = ["gh", "pr", "create", f"--title={title}", f"--body={body}"]
    cmd.append("--draft")
    if base:
        cmd.append(f"--base={target_base}")

    rc, out, err = run_cmd(cmd, cwd=cwd, timeout=60)
    if rc != 0:
        print(f"[ERROR] {(err or out).strip()}", file=sys.stderr)
        return rc
    print(out.strip())
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="ADE Mission Control GitHub Issue & Draft PR helper.")
    parser.add_argument("--cwd", default=".", help="Target repository directory.")
    parser.add_argument("--repo", default=None, help="Optional owner/repo override.")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_list = sub.add_parser("list", help="List GitHub issues.")
    p_list.add_argument("--state", default="open", choices=["open", "closed", "all"])
    p_list.add_argument("--limit", type=int, default=20)
    p_list.add_argument("--json", action="store_true")

    p_plan = sub.add_parser("plan", help="Fetch selected issues as a structured /run-workflow task pack.")
    p_plan.add_argument("--issues", required=True, help="Comma-separated issue numbers (e.g. 1,2,3).")

    p_pr = sub.add_parser("open-pr", help="Safely create a Draft-Only PR after verification.")
    p_pr.add_argument("--title", required=True)
    p_pr.add_argument("--body", required=True)
    p_pr.add_argument("--base", default=None)

    args = parser.parse_args()
    cwd = Path(args.cwd).resolve()

    if args.cmd == "list":
        return cmd_list(cwd, args.repo, args.state, args.limit, args.json)
    if args.cmd == "plan":
        nums = [int(x.strip()) for x in args.issues.split(",") if x.strip().isdigit()]
        return cmd_plan(cwd, args.repo, nums)
    return cmd_open_pr(cwd, args.title, args.body, args.base, False)


if __name__ == "__main__":
    raise SystemExit(main())
