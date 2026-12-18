# Status at handover (Dec 17, 2026)

## Prototypes in this branch

| Folder | What it is | Tested |
|---|---|---|
| `prototype/city-3d/` | Walkable 3D market street, booths, BA hosts, stage, lucky wheel, brand stamps, photo stores (ongredients, Ciel étoilé, DE:MAF) linked to kollab-la.com products. New logo. Opens on the street. | Desktop and mobile landscape in headless Chromium with three.js r128; walking works; no console errors |
| `prototype/rooms-2d/` | Six photo-backdrop rooms (Lobby, Beauty Room, Brand Hall, KOLLAB Sound, Photo Club, Founders Lounge), intro with avatar builder, city challenge, quests, 6 hidden stars, lucky spin, prize draw, Founders pass. localStorage only (`kollab.saturday.v2`). | Desktop, mobile landscape and portrait; all flows pass; no console errors |

Known gaps:
- `city-3d` still has Christmas trees, snow and wreaths.
- Other people in `city-3d` are simple figures, not real visitors.
- City standings, member number (always 0001), coupons and prize are sample values.
- Text in both prototypes and in the promo video still says "opens on Saturdays" / "Just Saturday". This must change to the always-open idea.

## Published previews (Chloe's claude.ai artifacts, private until she shares them)

- Six-room festival page: https://claude.ai/artifact/7KbVTbLft7CquP557Kfmxz
- 3D Market Street: https://claude.ai/artifact/HHNLYUHoaQseBYBY5V5E1q
- Edition 2 brand partnership deck (Claude Slides): https://claude.ai/artifact/FX9MdwqsmyxJ6U3Nir9ETh — PowerPoint copy in `docs/reference/`

## Other assets

- Promo reel v1 (28 s, vertical) in invideo: https://invideo.io/@chloemarketer/kollab-saturday-promo-reel/notebook/seq-2.1 — awaiting Chloe's review; audio not checked.
- Higgsfield room images and six 5 s room clips exist in Chloe's Higgsfield account.
- Older Shopify-theme version of the plaza: branch `claude/virtual-plaza` (local only at handover; may not be on GitHub).
