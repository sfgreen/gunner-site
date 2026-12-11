#!/usr/bin/env python3
"""Compute true <lastmod> dates for the sitemap from git history.

Google ignores lastmod site-wide once it catches fake dates, so every date here is
the committer date (America/Chicago) of the newest commit that touched a file the
page actually renders: its own source plus the data it reads. Shared chrome (nav,
footer, styles, analytics) is deliberately NOT a source: a footer tweak is not a
content change to every page. Never stamp a page with today or the build time.

Vercel builds from a shallow clone, so git cannot run at build or request time.
Run this locally after content changes, commit data/sitemap_lastmod.json with them:

    python3 -I scripts/update_sitemap_lastmod.py          # rewrite the JSON
    python3 -I scripts/update_sitemap_lastmod.py --check  # fail if the JSON is stale

Pathway pages (/pathways, /pathways/<slug>) are not handled here: their lastmod
comes from each article's own `updated` field (lib/pathways/data sitemapPathways).
"""

import json
import os
import re
import subprocess
import sys
from datetime import datetime
from zoneinfo import ZoneInfo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "sitemap_lastmod.json")

# The two readiness.ts constants the research pages actually render; the rest of that file
# (norm table, percentile math) does not appear on them, so a norm update must not date them.
CAL_RANGE = ("lib/readiness.ts", r"^export const CAL\b", r"^};")
OFFSETS_RANGE = ("lib/readiness.ts", r"^export const FORM_OFFSETS", r"^};")
CHOICES_RANGE = ("lib/readiness.ts", r"^export const FORM_CHOICES", r"^\];")

READINESS = ["lib/readiness.ts", "lib/score_index.v1.json", "lib/scoreIndex.ts"]
WARDS_LIB = ["lib/wards"]
FREE120 = ["public/free120"]


def research(slug, figs=(), extra=()):
    return [f"pages/research/{slug}.tsx", *[f"public/research/{f}" for f in figs], *extra]


# Static sitemap paths -> the files each one renders. Directories count recursively.
STATIC = {
    "/": ["pages/index.tsx", *WARDS_LIB, "components/WardsPage.tsx"],
    "/readiness": ["pages/readiness.tsx", *READINESS, "lib/form_outcomes.json"],
    "/wards": ["pages/wards/index.tsx", *WARDS_LIB, "components/WardsPage.tsx"],
    "/wards/abg-interpretation": ["pages/wards/abg-interpretation.tsx", *WARDS_LIB],
    "/wards/soap-note": ["pages/wards/soap-note.tsx", *WARDS_LIB],
    "/step-2-score-predictor": ["pages/step-2-score-predictor.tsx", "lib/forms.ts",
                                "lib/specialty_benchmarks.json", *READINESS],
    "/guides": ["pages/guides/index.tsx", "lib/guides/index.ts", "lib/guides/types.ts"],
    "/research": ["pages/research/index.tsx", "lib/research.ts"],
    "/research/nbme-to-step-2": research("nbme-to-step-2", [
        "fig1_scatter.svg", "fig2_climb_by_band.svg", "fig3_form_offsets.svg",
        "fig4_error_hist.svg", "fig5_recency_weight.svg", "fig6_out_of_sample.svg"], [CAL_RANGE, OFFSETS_RANGE]),
    "/data/nbme-step2": ["pages/data/nbme-step2.tsx", "public/data", "lib/forms.ts", "lib/score_index.v1.json"],
    "/research/free-120-to-step-2": research("free-120-to-step-2", [
        "f120_fig1_scatter.svg", "f120_fig2_bands.svg", "f120_fig3_timing.svg"]),
    "/research/dedicated-calendar": research("dedicated-calendar", [
        "cal_fig1_schedule.svg", "cal_fig2_howmany.svg"]),
    "/research/which-nbme-is-most-predictive": research("which-nbme-is-most-predictive", [
        "wn_fig1_spread.svg", "wn_fig2_same_week.svg", "wn_fig3_by_form.svg", "wn_fig4_vs_best.svg"],
        ["lib/which_nbme_calc.json", "lib/forms.ts", OFFSETS_RANGE, CHOICES_RANGE]),
    "/research/model-misses-app-users": research("model-misses-app-users", [
        "mm_fig1_headline.svg", "mm_fig2_by_forms.svg", "mm_fig3_truncation.svg"]),
    "/research/step-2-ck-time-per-question": research("step-2-ck-time-per-question", [
        "speed_fig1_deciles.svg", "speed_fig2_within.svg", "speed_fig3_types.svg"]),
    "/research/most-missed-step-2-ck-topics": research("most-missed-step-2-ck-topics", [
        "missed_fig1_same.svg", "missed_fig2_topics.svg"]),
    "/step-2-score-by-specialty": ["pages/step-2-score-by-specialty.tsx", "lib/specialty_benchmarks.json",
                                   "lib/readiness.ts"],
    "/step-2-ck-percentiles": ["pages/step-2-ck-percentiles.tsx", "lib/readiness.ts"],
    "/step-2-score-explained": ["pages/step-2-score-explained.tsx", "lib/readiness.ts"],
    "/shelf-percentiles": ["pages/shelf-percentiles/index.tsx", "components/shelf/ShelfCalc.tsx", "lib/shelf"],
    "/step-2-ck-emergency-medicine": ["pages/step-2-ck-emergency-medicine.tsx"],
    "/readiness/methodology": ["pages/readiness/methodology.tsx", "lib/readiness.ts"],
    "/free120": FREE120,
    "/free120step2021": ["public/free120step2021"],
    "/free120step2019": ["public/free120step2019"],
    "/chiefs": ["pages/chiefs/index.tsx", "lib/chiefs.ts"],
    "/support": ["pages/support.tsx"],
    "/privacy": ["pages/privacy.tsx"],
    "/terms": ["pages/terms.tsx"],
}


def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf8") as fh:
        return fh.read()


def commit_ts(item):
    """Unix time of the newest commit touching a file, a directory, or a (file, start, end) line range."""
    if isinstance(item, tuple):
        rel, start, end = item
        out = git("log", "-1", "--format=%ct", "-s", f"-L/{start}/,/{end}/:{rel}")
    else:
        rel = item
        out = git("log", "-1", "--format=%ct", "--", rel)
    if not os.path.exists(os.path.join(ROOT, rel)):
        raise SystemExit(f"source missing: {rel}")
    if not out:
        raise SystemExit(f"no git history for {item} (uncommitted, untracked, or range not found)")
    return int(out)


def git(*args):
    return subprocess.run(["git", *args], cwd=ROOT, check=True, capture_output=True, text=True).stdout.strip()


def git_date(files):
    """Newest committer date (America/Chicago, YYYY-MM-DD) over files, and the source that set it."""
    ts, item = max(((commit_ts(f), f) for f in files), key=lambda t: t[0])
    date = datetime.fromtimestamp(ts, ZoneInfo("America/Chicago")).strftime("%Y-%m-%d")
    return date, (item if isinstance(item, str) else f"{item[0]} ({item[1]})")


def sitemap_static_paths():
    return re.findall(r"urlNode\('(/[^']*)'", read("pages/sitemap.xml.tsx"))


def guide_slugs():
    body = read("lib/guides/index.ts").split("export const guides", 1)[1].split("};", 1)[0]
    return [a or b for a, b in re.findall(r"^\s+(?:'([a-z-]+)'|([a-z]+)),?(?::\s*\w+,)?\s*$", body, re.M)]


def shelf_slugs():
    return re.findall(r"^\s+page\('([a-z-]+)'", read("lib/shelf/index.ts"), re.M)


def form_slugs():
    return re.findall(r"^\s+slug: '([^']+)'", read("lib/forms.ts"), re.M)


def compute():
    lastmod, source = {}, {}
    statics = sitemap_static_paths()
    unmapped = [p for p in statics if p not in STATIC]
    if unmapped:
        raise SystemExit(f"sitemap paths with no source mapping in STATIC: {unmapped}")
    for path in statics:
        lastmod[path], source[path] = git_date(STATIC[path])
    for slug in guide_slugs():
        lastmod[f"/guides/{slug}"], source[f"/guides/{slug}"] = git_date(
            [f"lib/guides/{slug}.ts", "lib/guides/clerkship_counts.json", "lib/guides/counts.ts"])
    form_files = ["pages/step-2-score-predictor/[form].tsx", "lib/forms.ts", "lib/score_index.v1.json",
                  "lib/readiness.ts", "lib/form_outcomes.json"]
    for slug in form_slugs():
        lastmod[f"/step-2-score-predictor/{slug}"], source[f"/step-2-score-predictor/{slug}"] = git_date(form_files)
    shelf_files = ["pages/shelf-percentiles/[shelf].tsx", "components/shelf/ShelfCalc.tsx", "lib/shelf",
                   "lib/guides/clerkship_counts.json"]
    for slug in shelf_slugs():
        lastmod[f"/shelf-percentiles/{slug}"], source[f"/shelf-percentiles/{slug}"] = git_date(shelf_files)
    return {"_note": "Generated by scripts/update_sitemap_lastmod.py from git history. Do not edit by hand.",
            "lastmod": dict(sorted(lastmod.items())), "source": dict(sorted(source.items()))}


def main():
    data = compute()
    text = json.dumps(data, indent=2) + "\n"
    if "--check" in sys.argv:
        current = open(OUT, encoding="utf8").read() if os.path.exists(OUT) else ""
        if current != text:
            print("data/sitemap_lastmod.json is stale: run python3 -I scripts/update_sitemap_lastmod.py")
            return 1
        print(f"sitemap_lastmod.json current ({len(data['lastmod'])} entries)")
        return 0
    with open(OUT, "w", encoding="utf8") as fh:
        fh.write(text)
    print(f"wrote {len(data['lastmod'])} entries to data/sitemap_lastmod.json")
    return 0


if __name__ == "__main__":
    sys.exit(main())
