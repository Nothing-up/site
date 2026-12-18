#!/usr/bin/env python3
"""Draw the five plates for Ned Kelly 100M's spec page (/factory/models/ned-kelly) in the house style.

The house style (/new-here/culture, "How the site wears it"): noir comic ink, heavy black, one light source;
Drake and the merchant ships of the age of sail; the Culture in its first days, seen only as an orbital ring where
a moon would be and a small silver drone. The recipe is the one that held the style on fal (27 November 2026):
fal-ai/flux-2-pro, text only, 1920x1080, a short style line, several seeds a plate to choose from.

The fal key is read from FAL_KEY in the monorepo's packages/api/.env.local (gitignored) and never printed.
Plates are written as png to the scratch folder given (default ./ned-kelly-art); the kept ones become webp in
public/field-notes/ned-kelly-100m/ by hand, so nothing here touches public/.

Usage:
  python3 scripts/generate-ned-kelly-art.py [--seeds 1,2,3] [--out DIR] [plate ...]
"""
from __future__ import annotations

import argparse
import json
import ssl
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

try:
    import certifi

    SSL = ssl.create_default_context(cafile=certifi.where())
except ImportError:
    SSL = ssl.create_default_context()

ENV_LOCAL = Path.home() / "Source" / "monorepo" / "packages" / "api" / ".env.local"
MODEL = "fal-ai/flux-2-pro"

STYLE = (
    "Noir graphic-novel panel in heavy black brush ink, stark chiaroscuro, one single warm light source, "
    "more than half the panel solid black shadow, a palette of lamp amber, old brass and one deep teal night, "
    "bold confident ink linework with hatching, age-of-sail period, full bleed, no border, no frame, "
    "no text, no lettering, no signature, no electric light, no modern objects"
)
WORLD = (
    "Across the starry sky, a thin pale band of light rises from the far horizon on one side, arches high and "
    "descends to the horizon on the other, like a ring seen edge-on from inside it."
)

PLATES: dict[str, str] = {
    "01-hero-pocket-operator": (
        "On a ship captain's chart table lit by one hanging brass oil lantern with a candle flame, a tiny open brass pocket chronometer "
        "projects a small constellation of glowing amber tool symbols into the air above it: a compass, a key, a "
        "quill, a magnifying lens, a set of scales. A weathered hand rests beside it on the chart. Through the "
        "stern window, far off on the dark sea, an immense black galleon as tall as a cliff, its many decks lit, "
        "dwarfs everything. " + WORLD
    ),
    "02-hull-4to1-tower": (
        "Architectural cutaway of a very tall stone lighthouse on a sea cliff at night, its interior revealed "
        "floor by floor in a strict repeating rhythm: four narrow floors of clerks writing in ledgers by "
        "candlelight, then one glass-walled lookout deck with a large brass telescope, then four floors of "
        "clerks, then a lookout, repeating to the top. The beam at the summit is the single light source. " + WORLD
    ),
    "03-four-stage-journey": (
        "A small wooden sailing sloop seen from high above on a dark coastal sea, its wake tracing a long curving "
        "course past four lit landmarks in a row along the shore: a village schoolhouse library, a harbour "
        "drafting hall with tall windows, a hilltop observatory with a brass lens, and a shipwright's workshop "
        "with sparks at its forge. Each landmark brighter than the last. " + WORLD
    ),
    "04-posttrain-workshop": (
        "Overhead view of a ship's carpenter's workbench in a dark hold, lit by one candle lantern: an open "
        "manual of inked schematics, brass tools each tied with a blank tag, a small hourglass, a pair of brass "
        "balance scales, and a pair of thick woollen mittens lying beside a small violin. Deep black shadows "
        "fill the edges of the bench."
    ),
    "05-graduation-voyage": (
        "A small wooden-and-brass sailing sloop gliding out through a stone harbour arch at night, the arch "
        "lined on both sides with nine brass lanterns on iron posts, every one lit gold, their reflections in "
        "black water; beyond the arch the open sea and the first grey line of dawn. A small smooth egg-shaped silver "
        "drone with no propellers, no wings and no rotors, like a polished river stone, rests on the sloop's rail. " + WORLD
    ),
}


def fal_key() -> str:
    for line in ENV_LOCAL.read_text().splitlines():
        if line.startswith("FAL_KEY="):
            return line.split("=", 1)[1].strip().strip('"').strip("'")
    raise SystemExit(f"No FAL_KEY= in {ENV_LOCAL}")


def call(url: str, key: str, payload: dict | None = None) -> dict:
    url = url if url.startswith("http") else f"https://queue.fal.run/{url}"
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode() if payload is not None else None,
        method="POST" if payload is not None else "GET",
        headers={"Authorization": f"Key {key}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=60, context=SSL) as resp:
        return json.loads(resp.read().decode())


def draw(name: str, seed: int, key: str, out: Path, tries: int = 3) -> str:
    prompt = f"{PLATES[name]} {STYLE}"
    payload = {
        "prompt": prompt,
        "image_size": {"width": 1920, "height": 1080},
        "seed": seed,
        "output_format": "png",
        "safety_tolerance": "5",
    }
    for attempt in range(1, tries + 1):
        try:
            started = call(MODEL, key, payload)
            status_url = started.get("status_url") or f"{MODEL}/requests/{started['request_id']}/status"
            response_url = started.get("response_url") or f"{MODEL}/requests/{started['request_id']}"
            for _ in range(90):
                time.sleep(3)
                st = call(status_url, key)
                if st.get("status") == "COMPLETED":
                    images = call(response_url, key).get("images") or []
                    if not images:
                        raise RuntimeError("completed with no image")
                    dest = out / f"{name}-s{seed}.png"
                    with urllib.request.urlopen(images[0]["url"], timeout=120, context=SSL) as r:
                        dest.write_bytes(r.read())
                    return f"{dest.name}: ok"
                if st.get("status") == "FAILED":
                    raise RuntimeError(json.dumps(st)[:200])
            raise RuntimeError("timed out")
        except (urllib.error.HTTPError, RuntimeError) as e:
            msg = e.read().decode()[:200] if isinstance(e, urllib.error.HTTPError) else str(e)
            if attempt == tries:
                return f"{name}-s{seed}: failed: {msg}"
            time.sleep(2)
    return f"{name}-s{seed}: failed"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("plates", nargs="*")
    ap.add_argument("--seeds", default="1,2,3")
    ap.add_argument("--out", default="ned-kelly-art")
    a = ap.parse_args()
    names = a.plates or list(PLATES)
    for n in names:
        if n not in PLATES:
            raise SystemExit(f"unknown plate {n}; choices: {', '.join(PLATES)}")
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    key = fal_key()
    jobs = [(n, int(s)) for n in names for s in a.seeds.split(",")]
    with ThreadPoolExecutor(max_workers=6) as pool:
        for line in pool.map(lambda j: draw(j[0], j[1], key, out), jobs):
            print(line, flush=True)


if __name__ == "__main__":
    main()
