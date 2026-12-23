#!/usr/bin/env python3
"""Draw the Museum's five country-wing plates (/library/museum, Museum.tsx) in the house style.

The recipe, the style line and the key handling are generate-ned-kelly-art.py's (fal-ai/flux-2-pro, text only,
1920x1080, several seeds a plate); only the scenes are here. Each plate is a setting, never a likeness of an exhibit:
the objects are their lenders', and what a living community asked not to be shown is not drawn. The kept seeds become
public/art/sleeper-service-wing-<key>.webp by hand, sized like the other wing plates (1024x576), so nothing here
touches public/.

Usage:
  python3 scripts/generate-museum-wing-art.py [--seeds 1,2,3] [--out DIR] [plate ...]
"""
from __future__ import annotations

import importlib.util
from pathlib import Path

_spec = importlib.util.spec_from_file_location("ned_kelly_art", Path(__file__).with_name("generate-ned-kelly-art.py"))
assert _spec and _spec.loader
art = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(art)

PLATES: dict[str, str] = {
    "south-africa": (
        "A long vaulted museum gallery at night, its tall open arch looking out on a flat-topped mountain above a "
        "dark bay with one moored square-rigged trading ship. In the gallery, tall shelves of bound ledgers and tied "
        "bundles of papers, an empty wooden witness stand, and one oil lantern on a reading table. No people."
    ),
    "united-kingdom": (
        "A long vaulted museum gallery at night, its tall open arch looking out on a misty river with a stone bridge, "
        "chimneys and the masts of moored ships. In the gallery, a naturalist's desk with a brass microscope and "
        "pinned beetles, a glass prism splitting a thin beam of lantern light, and a hand-cranked wooden film camera "
        "on a tripod. No people."
    ),
    "ireland": (
        "A long vaulted museum gallery at night, its tall open arch looking out on a green headland with dry-stone "
        "walls, a small thatched cottage with one lit window and a dark Atlantic sea. In the gallery, a barrel-vaulted "
        "row of old oak bookshelves, a closed ancient book on a stone plinth, a wooden harp, and a low stool beside a "
        "turf fire that lights the room. No people."
    ),
    "china": (
        "A long timber gallery of a Chinese scholar's archive at night with red lacquer columns and an upturned tiled "
        "eave, its open side looking out on a dark harbour with one Chinese junk whose tall fan-shaped sails are "
        "ribbed with horizontal bamboo battens like folded wings. In the gallery, lattice shelves stacked with rolled "
        "scrolls and cloth-bound book boxes, two blank standing stone tablets, a low table with an ink stone and "
        "brushes, and one hanging paper lantern. No people, no bells, no European ship."
    ),
    "united-states": (
        "A long vaulted museum gallery at night, its tall open arch looking out on an old harbour of wooden wharves "
        "with gabled brick warehouses and one square-rigged ship. In the gallery, a large globe on a brass stand with "
        "a thin glowing line around it, a surveyor's level on a tripod, and a hand-cranked film projector on a table "
        "throwing one warm beam. No people."
    ),
}

if __name__ == "__main__":
    art.PLATES = PLATES
    art.main()
