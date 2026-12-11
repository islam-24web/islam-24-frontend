#!/usr/bin/env python3
"""DevSecOps triage: one small, dependency-free filter for every scanner.

Reads a scanner report (gitleaks, semgrep or ZAP JSON), applies the repo's
documented temporary exceptions (.security/exceptions.json), and decides:
  * fast lane  (--mode fast): exit 1 when a finding at/above --fail-on remains.
  * deep lane  (--mode deep): never fails; appends a short Markdown section to
    --out only when something at/above --report-on remains.
Clean runs print one line and write nothing else (no noise, no report).

Single source: ops/devsecops/kit/scripts/devsecops/triage.py in the ops repo.
Copies in app repos are kept identical by ops/devsecops/install.py --check.
"""
import argparse
import datetime as dt
import json
import os
import sys

LEVELS = ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
MAX_EXCEPTION_DAYS = 90
MAX_LINES = 15  # keep reports short


def rank(sev):
    return LEVELS.index(sev) if sev in LEVELS else 0


# ---------------------------------------------------------------- parsers
def parse_gitleaks(data):
    out = []
    for f in data or []:
        out.append({
            "tool": "gitleaks",
            "rule": f.get("RuleID", "secret"),
            "severity": "CRITICAL",
            "path": f.get("File", ""),
            "line": f.get("StartLine", 0),
            "fingerprint": f.get("Fingerprint", ""),
            "message": (f.get("Description") or "secret") + " (commit %s)" % (f.get("Commit", "")[:7]),
        })
    return out


SEMGREP_SEV = {"ERROR": "HIGH", "WARNING": "MEDIUM", "INFO": "LOW"}


def parse_semgrep(data):
    out = []
    for r in (data or {}).get("results", []):
        extra = r.get("extra", {})
        out.append({
            "tool": "semgrep",
            "rule": r.get("check_id", ""),
            "severity": SEMGREP_SEV.get(extra.get("severity", "INFO"), "LOW"),
            "path": r.get("path", ""),
            "line": (r.get("start") or {}).get("line", 0),
            "fingerprint": "%s:%s" % (r.get("check_id", ""), r.get("path", "")),
            "message": " ".join((extra.get("message") or "").split())[:140],
        })
    return out


ZAP_SEV = {"3": "HIGH", "2": "MEDIUM", "1": "LOW", "0": "LOW"}


def parse_zap(data):
    out = []
    for site in (data or {}).get("site", []):
        host = site.get("@host") or site.get("@name", "")
        for a in site.get("alerts", []):
            inst = a.get("instances") or [{}]
            out.append({
                "tool": "zap",
                "rule": "zap-%s" % a.get("pluginid", "?"),
                "severity": ZAP_SEV.get(str(a.get("riskcode", "0")), "LOW"),
                "path": host,
                "line": 0,
                "fingerprint": "zap:%s:%s" % (a.get("pluginid", "?"), host),
                "message": "%s (%s URLs, e.g. %s)" % (a.get("alert", a.get("name", "")), len(inst), inst[0].get("uri", "")),
            })
    return out


PARSERS = {"gitleaks": parse_gitleaks, "semgrep": parse_semgrep, "zap": parse_zap}


# ---------------------------------------------------------------- exceptions
def load_exceptions(path, today):
    """Returns (valid_exceptions, problems). Problems are blocking findings."""
    if not path or not os.path.exists(path):
        return [], []
    try:
        with open(path, encoding="utf-8") as fh:
            items = json.load(fh).get("exceptions", [])
    except (ValueError, OSError) as e:
        return [], [problem(path, "exceptions file unreadable: %s" % e)]
    valid, problems = [], []
    for i, e in enumerate(items):
        tag = e.get("id") or "#%d" % i
        missing = [k for k in ("id", "tool", "reason", "approved_by", "approved_on", "expires") if not e.get(k)]
        if missing or not (e.get("fingerprint") or e.get("rule")):
            problems.append(problem(path, "exception %s incomplete (needs id, tool, rule or fingerprint, reason, approved_by, approved_on, expires)" % tag))
            continue
        try:
            approved = dt.date.fromisoformat(e["approved_on"])
            expires = dt.date.fromisoformat(e["expires"])
        except ValueError:
            problems.append(problem(path, "exception %s has a bad date" % tag))
            continue
        if (expires - approved).days > MAX_EXCEPTION_DAYS:
            problems.append(problem(path, "exception %s longer than %d days" % (tag, MAX_EXCEPTION_DAYS)))
            continue
        if expires < today:
            problems.append(problem(path, "exception %s expired on %s: fix or renew with owner approval" % (tag, e["expires"])))
            continue
        valid.append(e)
    return valid, problems


def problem(path, msg):
    return {"tool": "exceptions", "rule": "exception-policy", "severity": "HIGH",
            "path": path, "line": 0, "fingerprint": "", "message": msg}


def covered(f, exceptions):
    for e in exceptions:
        if e["tool"] != f["tool"]:
            continue
        if e.get("fingerprint") and e["fingerprint"] == f["fingerprint"]:
            return True
        if e.get("rule") and e["rule"] == f["rule"] and f["path"].startswith(e.get("path", "")):
            return True
    return False


# ---------------------------------------------------------------- output
def md_table(title, findings, public):
    lines = ["### %s: %d finding(s)" % (title, len(findings)), "",
             "| Sev | Rule | Where | Note |", "|---|---|---|---|"]
    for f in findings[:MAX_LINES]:
        where = f["path"] + (":%s" % f["line"] if f["line"] else "")
        note = "" if public else f["message"].replace("|", "/")
        lines.append("| %s | `%s` | `%s` | %s |" % (f["severity"], f["rule"], where, note))
    if len(findings) > MAX_LINES:
        lines.append("| | … %d more | | |" % (len(findings) - MAX_LINES))
    lines.append("")
    return "\n".join(lines)


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--tool", required=True, choices=sorted(PARSERS))
    ap.add_argument("--report", required=True, help="scanner JSON output")
    ap.add_argument("--exceptions", default=".security/exceptions.json")
    ap.add_argument("--mode", choices=["fast", "deep"], default="fast")
    ap.add_argument("--fail-on", default="HIGH")
    ap.add_argument("--report-on", default="HIGH")
    ap.add_argument("--title", default=None)
    ap.add_argument("--out", default=None, help="deep mode: Markdown file to append to")
    ap.add_argument("--public", action="store_true", help="omit messages (public repo logs)")
    ap.add_argument("--today", default=None, help=argparse.SUPPRESS)
    a = ap.parse_args(argv)

    today = dt.date.fromisoformat(a.today) if a.today else dt.date.today()
    title = a.title or a.tool
    if not os.path.exists(a.report) or os.path.getsize(a.report) == 0:
        # Scanner did not produce a report (outage, crash). Do not block delivery
        # on a tool failure, but make it visible.
        print("::warning title=devsecops %s::no scanner report (%s); scan did not run" % (title, a.report))
        data = None
    else:
        with open(a.report, encoding="utf-8") as fh:
            data = json.load(fh)
    if a.tool == "semgrep" and data and data.get("errors"):
        # Rule or parse errors must not pass silently as "clean"; they are logged, not blocking.
        print("devsecops %s: %d scanner error(s), see log" % (title, len(data["errors"])))

    findings = PARSERS[a.tool](data)
    exceptions, problems = load_exceptions(a.exceptions, today)
    open_ = [f for f in findings if not covered(f, exceptions)] + problems
    threshold = a.fail_on if a.mode == "fast" else a.report_on
    shown = sorted([f for f in open_ if rank(f["severity"]) >= rank(threshold)],
                   key=lambda f: -rank(f["severity"]))

    if not shown:
        print("devsecops %s: clean (%d raw, %d excepted, threshold %s)" % (
            title, len(findings), len(findings) - len([f for f in findings if not covered(f, exceptions)]), threshold))
        return 0

    report = md_table(title, shown, a.public)
    if a.mode == "fast":
        for f in shown[:10]:
            msg = f["rule"] if a.public else "%s: %s" % (f["rule"], f["message"])
            loc = "file=%s,line=%s," % (f["path"], f["line"] or 1) if f["path"] and f["tool"] != "zap" else ""
            print("::error %stitle=devsecops %s::%s" % (loc, f["tool"], msg))
        summary = os.environ.get("GITHUB_STEP_SUMMARY")
        if summary:
            with open(summary, "a", encoding="utf-8") as fh:
                fh.write(report + "\nFix it, or add a dated owner-approved exception in `.security/exceptions.json` (see ops/devsecops/README.md).\n")
        print(report)
        return 1
    if a.out:
        with open(a.out, "a", encoding="utf-8") as fh:
            fh.write(report + "\n")
    print(report)
    return 0


if __name__ == "__main__":
    sys.exit(main())
