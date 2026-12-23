#!/usr/bin/env python3
"""Draw the plates for the Pacific Islands Forum and the South Pacific Defence Ministers' Meeting (/countries/forum/pif,
/countries/forum/spdmm): one a grouping, one a meeting.

The model and the key handling are generate-ned-kelly-art.py's (fal-ai/flux-2-pro, 1920x1080); the style line is written
to sit beside the earlier forum plates (a painted teal night, a full moon, amber lanterns), which are softer than the
ink of the later ones. Each meeting's plate is its place as it stood in Drake's age, the `place` in
src/data/forum-meetings.json; a meeting held in the pandemic is drawn empty, with no people, houses or vessels. The kept
seeds become public/art/<name>.webp by hand, so nothing here touches public/. FLUX signs its paintings and runs greyer
than the earlier plates, so each kept one is cropped to 1680x945 (top edge, centred; the invented signature is in what
goes), sized 1024x576 and cooled towards teal everywhere but the lanterns and the moon.

Kept on 23 December 2026: masaq-group-pif 4, masaq-group-spdmm 1, meet-pif-2022 3, -2023 2, -2024 1, -2025 1, -2026 2,
meet-spdmm-2022 4, -2023 4, -2024 4, -2025 1, -2026 4. Seeds 1 and 2 were drawn before the last wording of STYLE and
QUIET, so running them again gives a near relation and not the same plate.

Usage:
  python3 scripts/generate-forum-art.py [--seeds 1,2] [--out DIR] [plate ...]
"""
from __future__ import annotations

import importlib.util
from pathlib import Path

_spec = importlib.util.spec_from_file_location("ned_kelly_art", Path(__file__).with_name("generate-ned-kelly-art.py"))
assert _spec and _spec.loader
art = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(art)

STYLE = (
    "Cinematic painted night scene, fine detailed digital oil painting, deep teal and blue-black palette, a large bright "
    "full moon in a softly clouded sky, moonlight glittering on dark water, heavy silhouettes in the foreground, wide "
    "landscape composition, the year 1575, full bleed, no border, no text, no lettering, no signature, no electric light, "
    "no modern buildings, no modern boats, no roads"
)
EMPTY = (
    "Untouched wilderness with nobody there, thin mist, muted cold colour throughout, moonlight the only light in the "
    "whole picture: no fire, no lamp, no orange, no house, no boat, no people."
)
QUIET = "The only warm colour is a few small amber lights. No people in view."

PLATES: dict[str, str] = {
    "masaq-group-pif": (
        "A wide coral lagoon at night with seven Polynesian and Micronesian voyaging canoes, each two slim plain wooden "
        "hulls lashed side by side under a small deck with one tall triangular crab-claw sail of woven pandanus, gathered "
        "in a loose circle on the still water around one floating amber lantern, high volcanic islands and low palm "
        "atolls along the horizon. " + QUIET
    ),
    "masaq-group-spdmm": (
        "A sheltered South Pacific anchorage at night seen from a dark headland where one watch-fire burns, three "
        "different vessels at anchor side by side below: a European three-masted galleon, a Pacific double-hulled "
        "voyaging canoe with a claw-shaped woven sail, and a small outrigger canoe; steep forested islands behind. " + QUIET
    ),
    "meet-pif-2022": (
        "A wide reef-sheltered harbour in Fiji seen from its muddy mangrove shore, a long low rainforest peninsula on one "
        "side and across the still water a line of rugged dark peaks, one of them a blunt upright column of rock. " + EMPTY
    ),
    "meet-pif-2023": (
        "A small high island of jagged green volcanic needles and razor ridges rising behind a narrow shore of coconut "
        "palms, a pale shallow lagoon and a white line of surf on the encircling reef, a few steep-thatched houses glowing "
        "amber among the trees, one double-hulled Polynesian canoe drawn up on the sand. " + QUIET
    ),
    "meet-pif-2024": (
        "A low, flat coral island in Tonga, a long beach under coconut palms and broad old trees, oval thatched houses with "
        "rounded roof ends lit amber from within, a large double-hulled voyaging canoe with a platform and a claw-shaped "
        "sail moored in the calm lagoon, the reef beyond. " + QUIET
    ),
    "meet-pif-2025": (
        "The north coast of Guadalcanal: a narrow coastal plain with a river mouth and coconut palms, steep grassy "
        "foothills and dark cloud-covered mountains behind, leaf-thatched houses with amber light on the shore, slender "
        "high-prowed plank canoes on the beach, and two small Spanish sailing ships at anchor far offshore. " + QUIET
    ),
    "meet-pif-2026": (
        "Hundreds of small steep mushroom-shaped limestone islets, undercut at the waterline and capped with dense "
        "jungle, scattered over a glassy lagoon in Palau, a tall steep-gabled wooden meeting house on a stone platform "
        "lit amber by its landing place, one slim outrigger canoe beside it. " + QUIET
    ),
    "meet-spdmm-2022": (
        "A low coral coast in Tonga: flat terraces of grey limestone along the sea with tall white plumes of spray bursting "
        "up through holes in the rock, wind-bent pandanus and coconut palms, open ocean to the horizon. " + EMPTY
    ),
    "meet-spdmm-2023": (
        "A deep sheltered bay in New Caledonia, its rocky points crowded with Cook pines, very tall and very narrow, "
        "straight dark columns with short branches all the way down like feathers or ship masts, dry hills behind, a calm "
        "lagoon, two tall steep conical thatched round houses each with a carved wooden spire at the peak and amber light "
        "at the low door, a simple outrigger canoe on the beach. " + QUIET
    ),
    "meet-spdmm-2024": (
        "The Waitemata harbour in Aotearoa New Zealand, calm water with a low, wide, symmetrical dark volcanic island on "
        "the horizon, in the middle distance a grassy volcanic cone cut into level terraces with timber palisades and low "
        "gabled reed houses showing small amber lights, one long low Maori waka of plain dark timber hauled up on the "
        "sand with a tall flat upright carved sternpost, silver tree ferns and pohutukawa in the foreground. " + QUIET
    ),
    "meet-spdmm-2025": (
        "A broad open bay on the Pacific coast of Chile below steep bare hills cut by ravines, sand dunes and a small "
        "river mouth with palms, a handful of low adobe and thatch storehouses and one tiny chapel with amber light, one "
        "small English galleon lying at anchor in the bay. " + QUIET
    ),
    "meet-spdmm-2026": (
        "A river mouth in western Fiji winding through mangroves and flat grassland to a calm bay, a long uneven natural "
        "range of rocky mountains behind, a village of Fijian bure houses on raised earth mounds, rectangular with very "
        "tall steep thatched roofs and amber light at the doors, a simple outrigger canoe moored in the stream. " + QUIET
    ),
}

if __name__ == "__main__":
    art.PLATES = PLATES
    art.STYLE = STYLE
    art.main()
