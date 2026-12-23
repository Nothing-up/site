#!/usr/bin/env python3
"""Writes src/data/discoveries.json, the data behind /library/discoveries/* (23 December 2026).

The pages used to read /api/discoveries and its siblings, routes of the earlier backend that the engine does not have.
Their last readings survive in a backup of the store (metasystem.s4_discoveries, built 30 November 2026, and the persona
tables) and in three JSON answers saved from the old server. Nothing rebuilds them, so the site carries a fixed copy.

Results are published by size of model only (Justin, 23 December 2026): every voyage is folded into its size, and no
voyage name, ship name or run id is written. The script stops if one is found in the output.

  python3 scripts/build-discoveries-data.py --dump <store.dump> --saved <folder with heads-qwen3-4b.json,
      card_deck.json and stars_deviation.json>
"""

from __future__ import annotations

import argparse
import itertools
import json
import math
import re
import subprocess
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "src" / "data" / "discoveries.json"
# a ship of legend in the wording of a logic puzzle ("all the ships are fast; the Argo is a ship"), not one of ours
ALLOWED = {"Argo"}
# left out of the 300k against Qwen3 4B chart and the cards table: our readings came out about fifty times the 4B's and are unconfirmed
DOUBTED = {"number_spotter", "premise_marker", "order_word"}
SIZE = re.compile(r"^(\d+)([km])$")


def table(dump: str, schema: str, name: str) -> list[dict]:
    """The rows of one table of the dump, as pg_restore writes them (COPY's text format)."""
    sql = subprocess.run(
        ["pg_restore", "--data-only", "-n", schema, "-t", name, "-f", "-", dump], check=True, capture_output=True, text=True
    ).stdout.split("\n")
    at = next(i for i, line in enumerate(sql) if line.startswith("COPY "))
    cols = sql[at][sql[at].index("(") + 1 : sql[at].index(")")].split(", ")
    plain = {"n": "\n", "t": "\t", "r": "\r", "\\": "\\"}
    rows = []
    for line in itertools.takewhile(lambda x: x != "\\.", sql[at + 1 :]):
        cells = [None if c == "\\N" else re.sub(r"\\(.)", lambda m: plain.get(m[1], m[1]), c) for c in line.split("\t")]
        rows.append(dict(zip(cols, cells)))
    return rows


def total(preset: str | None) -> int | None:
    m = SIZE.match(preset or "")
    return int(m[1]) * {"k": 1_000, "m": 1_000_000}[m[2]] if m else None


def order(preset: str) -> tuple:
    return (total(preset.split("-")[0]) or 0, preset)


def first(ships: list[dict], key: str) -> int | None:
    return min((x[key] for x in ships if x.get(key) is not None), default=None)


def count(ships: list[dict], key: str) -> int:
    return sum(x.get(key) is not None for x in ships)


def top(ships: list[dict], key: str) -> float | None:
    v = max((x[key] for x in ships if x.get(key) is not None), default=None)
    return None if v is None else round(v, 4)


def by_size(ships: list[dict], fold) -> list[dict]:
    sizes = sorted({x["preset"] for x in ships if x.get("preset")}, key=order)
    rows = [{"preset": p, **fold([x for x in ships if x.get("preset") == p])} for p in sizes]
    return [{k: v for k, v in r.items() if v is not None} for r in rows]


def star_sizes(ships: list[dict]) -> dict:
    # lit by two heads together and never by one
    pair_only = [x for x in ships if x.get("steps_to_lit") is None]
    return {
        "read": len(ships), "best": top(ships, "best"),
        "lit": count(ships, "steps_to_lit"), "first_lit": first(ships, "steps_to_lit"),
        "shared": count(ships, "shared_steps_to_lit"), "first_shared": first(ships, "shared_steps_to_lit"),
        "first_shared_only": first(pair_only, "shared_steps_to_lit"),
    }


def trick_sizes(ships: list[dict]) -> dict:
    return {
        "read": len(ships), "best": top(ships, "best"), "share": top(ships, "best_share"), "floor": top(ships, "floor"),
        "performed": count(ships, "performed_at"), "first_performed": first(ships, "performed_at"),
    }


def trait_sizes(ships: list[dict]) -> dict:
    return {
        "read": len(ships), "best": top(ships, "best"),
        "found": count(ships, "found_at"), "first_found": first(ships, "found_at"),
        "learned": count(ships, "learned_at"), "first_learned": first(ships, "learned_at"),
    }


def keep(d: dict, *keys: str) -> dict:
    return {k: d[k] for k in keys if d.get(k) is not None}


def personas(dump: str) -> dict:
    rows = table(dump, "metasystem", "s4_persona_vectors")
    vectors = {r["trait_key"]: json.loads(r["vector"]) for r in rows}
    norm = {k: math.sqrt(sum(x * x for x in v)) for k, v in vectors.items()}
    return {
        "model": rows[0]["model"], "found": True, "layer": int(rows[0]["layer"]), "width": int(rows[0]["width"]),
        "norms": {r["trait_key"]: round(float(r["norm"]), 4) for r in rows},
        "projection_on_plain": {r["trait_key"]: round(float(r["projection"]), 4) for r in rows},
        "cosine_on_plain": {r["trait_key"]: round(float(r["cosine"]), 4) for r in rows},
        "cosines": {
            f"{a}|{b}": round(sum(x * y for x, y in zip(vectors[a], vectors[b])) / (norm[a] * norm[b]), 4)
            for a, b in itertools.combinations(vectors, 2)
        },
    }


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dump", required=True)
    ap.add_argument("--saved", required=True, type=Path)
    a = ap.parse_args()

    row = table(a.dump, "metasystem", "s4_discoveries")[0]
    p = json.loads(row["payload"])
    saved = {n: json.loads((a.saved / f"{n}.json").read_text()) for n in ("heads-qwen3-4b", "card_deck", "stars_deviation")}
    census = saved["heads-qwen3-4b"]
    chains = p["chain_rungs"]

    measured = {x["preset"] for g in ("stars", "tricks") for s in p[g] for x in s["ships"] if x.get("preset")}
    named = {t.get("target_class") for t in p["known_tricks"]} | {h.get("expected_from") for h in p["known_heads"]}
    sizes = sorted((s for s in measured | named if total(s)), key=order)

    out = {
        "as_of": row["built_at"][:10],
        "sizes": [{"preset": s, "total": total(s)} for s in sizes],
        "stars": [
            {**keep(s, "key", "name", "level", "rests_on", "threshold", "about"), "sizes": by_size(s["ships"], star_sizes)}
            for s in p["stars"]
        ],
        "tricks": [
            {
                **keep(t, "key", "name", "metric", "threshold", "min_score", "cutoff", "viable", "leads_to"),
                "evaluator": bool(t.get("evaluator")),
                "sizes": by_size(t["ships"], trick_sizes),
            }
            for t in p["tricks"]
        ],
        "traits": [{"key": t["key"], "sizes": by_size(t["ships"], trait_sizes)} for t in p["traits"]],
        "known_heads": p["known_heads"],
        "known_tricks": p["known_tricks"],
        "waypoints": p["waypoints"],
        "methods": p["methods"],
        "card_verdicts": p["card_verdicts"],
        # the models a chain was graded on include voyages of ours, so only their number is kept
        "chain_rungs": {**keep(chains, "rungs", "chains", "grades", "reference"), "graded_on": len(chains["graded_on"])},
        "cards": [c for c in saved["card_deck"]["cards"] if c["card"] not in DOUBTED],
        "deviation": [c for c in saved["stars_deviation"]["cards"] if c["card"] not in DOUBTED],
        "census": {
            **keep(census, "found", "model", "n_heads"),
            "clusters": [{**keep(c, "size", "top"), "heads": (c.get("heads") or [])[:6]} for c in census["clusters"][:12]],
        },
        "personas": personas(a.dump),
    }

    text = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    ours = {x.get(k) for g in ("stars", "tricks", "traits") for s in p[g] for x in s["ships"]
            for k in ("name", "ship", "ship_name", "ship_key", "run_id")} - {None, ""}
    leaked = sorted(n for n in ours - ALLOWED if re.search(rf"(?<![\w-]){re.escape(n)}(?![\w-])", text))
    if leaked:
        sys.exit(f"refused: {len(leaked)} voyage names in the output: {leaked[:10]}")
    OUT.write_text(text + "\n", encoding="utf-8")
    print(f"{OUT.name}: {len(text) // 1024} KB, {len(ours)} names checked, none written; sizes {', '.join(sizes)}")


if __name__ == "__main__":
    main()
