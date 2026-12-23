#!/usr/bin/env python3
"""Draw the Library's wing plates (/library, LibraryHome.tsx) in the house style.

The recipe, the style line and the key handling are generate-ned-kelly-art.py's (fal-ai/flux-2-pro, text only,
1920x1080, several seeds a plate); only the scenes are here. English and Character reuse plates drawn earlier
(public/art/wing-australian.webp, and wing-character.webp cropped inside its ragged white edge). The kept seeds become
public/art/library-wing-<key>.webp by hand, cropped to 16:9 and sized 1024x576, so nothing here touches public/.
Kept on 23 December 2026: knowledge 3, skills 1, conversation 3, irish 2.

Usage:
  python3 scripts/generate-library-wing-art.py [--seeds 1,2,3] [--out DIR] [plate ...]
"""
from __future__ import annotations

import importlib.util
from pathlib import Path

_spec = importlib.util.spec_from_file_location("ned_kelly_art", Path(__file__).with_name("generate-ned-kelly-art.py"))
assert _spec and _spec.loader
art = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(art)

PLATES: dict[str, str] = {
    "knowledge": (
        "Wide view inside a round stone observatory library at night: tall curved bookshelves, a great brass orrery "
        "in the centre with its planets lit by one oil lantern, a globe, a cabinet of shells, fossils and pressed "
        "plants, a woman on a rolling ladder reaching for a book. Through the open dome slit, a deep teal starry sky."
    ),
    "skills": (
        "A shipwright's workshop at night seen from the end of a long workbench: brass dividers and a set square on a "
        "chalk-drawn geometric figure, an abacus, a half-built clockwork automaton hand with its gears laid out in "
        "order, neat rows of hand tools on the wall. A craftsperson in a leather apron bends over the bench, lit by "
        "one hanging oil lantern. Through a wide doorway, a ship's bare ribs stand on the slip under a teal night sky."
    ),
    "conversation": (
        "Two people deep in friendly conversation across a small table on the wide timber verandah of an Australian "
        "country house at night, one leaning in and gesturing with an open hand, the other listening with a smile, a "
        "teapot and two cups between them, one oil lantern on the table lighting both faces. Beyond the rail, gum "
        "trees and a still dark harbour with one moored sailing ship under a teal starry sky."
    ),
    "irish": (
        "A stone scriptorium on a cliff of the Atlantic coast of Ireland at night: on a sloping oak desk a large "
        "manuscript page of pure interlaced knotwork ornament and spirals, no writing, quills and small pots of "
        "pigment, one oil lantern. Through the open arch, a tall round tower with a conical cap, dry-stone walls "
        "running to the cliff edge and a small currach on the dark teal sea."
    ),
}

if __name__ == "__main__":
    art.PLATES = PLATES
    art.main()
