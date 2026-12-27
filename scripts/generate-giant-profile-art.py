#!/usr/bin/env python3
"""Draw the four Giant Profile plates for Ned Kelly 100M's Shoulders of Giants page
(/factory/models/ned-kelly/giants, NedKellyGiants.tsx) in the house Drake / Risso / Banks style.

The recipe, the style line, the Culture orbital ring (`WORLD`) and the key handling are
generate-ned-kelly-art.py's (fal-ai/flux-2-pro, text only, 1920x1080, several seeds a plate).
In keeping with the site's house rule for living people, each plate depicts an allegorical
age-of-sail master of the researcher's craft rather than a personal likeness. The kept seeds
become public/art/giant-<id>.webp by hand (1600x900 WebP), so nothing here touches public/.
Kept on 27 December 2026: giant-songlin-yang 12, giant-luca-soldaini 10, giant-loubna-ben-allal 6,
giant-nathan-lambert 1.

Usage:
  python3 scripts/generate-giant-profile-art.py [--seeds 1,2,3] [--out DIR] [plate ...]
"""
from __future__ import annotations

import importlib.util
from pathlib import Path

_spec = importlib.util.spec_from_file_location("ned_kelly_art", Path(__file__).with_name("generate-ned-kelly-art.py"))
assert _spec and _spec.loader
art = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(art)

WORLD = art.WORLD

PLATES: dict[str, str] = {
    "giant-songlin-yang": (
        "Inside a dark timber shipwright's drafting loft at night, an East Asian woman master naval architect of the "
        "age of sail with her dark hair tied back, wearing a dark tailored period wool coat with rolled linen sleeves, "
        "leans in dramatic three-quarter profile over a long oak drafting table lit by one hanging brass oil lantern, "
        "holding brass dividers over geometric hull blueprints with no writing. On the table rests a long wooden "
        "ship-hull cutaway model built in a strict repeating rhythm of four dark curved timber ribs then one tall "
        "brass-framed lookout rib, beside an interlocking brass clockwork sluice-gate mechanism and a small smooth "
        "egg-shaped silver drone with no propellers, no wings and no rotors resting silently on the table's corner. "
        "Through tall arched loft windows behind her, a sleek wooden sailing sloop stands on the slipway above a dark "
        "teal harbour. " + WORLD
    ),
    "giant-luca-soldaini": (
        "Inside a vaulted Renaissance harbour archive and maritime scriptorium at night, a slender androgynous Italian "
        "master archivist of the age of sail wearing a deep dark hooded wool cloak, face clean-shaven and half-hidden "
        "in deep noir shadow in profile, stands beside a long oak sorting table lit by one hanging brass oil lantern, "
        "balancing a tall brass apothecary scale holding brass bowls of glowing golden sand and tied vellum scrolls "
        "beside a brass reading lens and open codices of pure geometric diagrams with no writing. Behind the table "
        "rise six tall dark oak bookshelf bays stacked with bound folios and sea charts. Through the tall stone "
        "colonnade archway on the far side, merchant sailing ships lie moored on dark teal harbour water, and a small "
        "smooth egg-shaped silver drone with no propellers, no wings and no rotors hovers quietly above the stone "
        "balustrade. " + WORLD
    ),
    "giant-loubna-ben-allal": (
        "Inside a stone-vaulted coastal observatory workshop at night with a wide open stone archway looking out over "
        "a broad expanse of dark teal sea and starry night sky, a North African woman master horologist and scholar of "
        "the age of sail, hair pinned back, in a dark tailored wool bodice and work apron, leans in sharp three-quarter "
        "profile over an oak workbench lit by one warm brass candle lantern. On the bench, a glass-and-brass alchemical "
        "alembic and nested bronze sieves distil coarse dark sand drop by drop into a tiny crystal phial of glowing "
        "liquid gold, beside an open pocket brass astrolabe with a twin sun-and-moon dial, slim leather primers with "
        "no writing, and a small smooth egg-shaped silver drone with no propellers, no wings, no legs and no rotors "
        "resting on the corner of the bench. Out through the wide stone archway, a small nimble sailing caravel skims "
        "past an immense dark galleon on the horizon. " + WORLD
    ),
    "giant-nathan-lambert": (
        "On a stone harbour bastion and nocturnal proving chamber overlooking a dark sea channel at night, a bearded "
        "master navigator and assay-master of the age of sail in a heavy dark sea-coat stands in three-quarter profile "
        "beside an oak proving table lit by one brass storm lantern, sighting with a brass sextant over an open "
        "leather treatise of pure geometric charts with no writing. Arranged in a crisp row across the table and stone "
        "parapet sit ten brass verification instruments: balance scales, a plumb bob, calipers, a sandglass, a compass, "
        "a brass key, a sounding lead, a sextant, a tuning fork and a small brass bell. Through the wide stone archway "
        "beyond, a small sailing sloop threads cleanly between ten lit golden harbour beacons reflected in dark teal "
        "water, while a small smooth egg-shaped silver drone with no propellers, no wings and no rotors rests on the "
        "stone parapet. " + WORLD
    ),
}

if __name__ == "__main__":
    art.PLATES = PLATES
    art.main()
