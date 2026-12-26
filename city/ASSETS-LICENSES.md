# KOLLAB City — assets and licenses

| Asset | Where it comes from | License |
|---|---|---|
| All 3D models (gate, wall, hanok roofs, shops, fountain, characters, stalls, trees) | Built in code from basic shapes (`src/common.js`, `src/gate.js`, `src/village.js`) | Our own work |
| Textures (bricks, pavers, cobbles, stripes, signs, lattice) | Drawn in code on a canvas at load time | Our own work |
| KOLLAB logos | `brand/logos/` in this branch (copied to `public/brand/`) | KOLLAB brand files |
| three.js 0.187.0 | npm | MIT |
| Instrument Serif | Google Fonts | SIL Open Font License 1.1 |
| NanumSquare | Naver hangeul font CDN | SIL Open Font License 1.1 |

No photos, no third-party 3D models and no Chloe face or photo are used. Shop names, products and prices are sample data and are labelled "Sample" on screen.

## SKINCARE shop 3D model (`public/models/shops/skincare.glb`)
Made for KOLLAB on Dec 18 2026 with Higgsfield on KOLLAB's own account: concept image (Nano Banana) turned into a 3D model (Meshy v7 image-to-3D). Generated output owned by the account holder under Higgsfield's terms; no third-party asset inside. Optimized with glTF-Transform (meshopt, WebP 2048).

## POP-UP shop 3D interior (`public/models/shops/popup.glb`)
Made for KOLLAB on Dec 23 2026 the same way (Higgsfield, Nano Banana concept and interior edit, Meshy v7 image-to-3D). Only the inside and the floor are the model; the glass house, frame, roof, curtains and sign are drawn in code (`src/seongsu/popup.js`). The "hince" sign is a placeholder for the pop-up brand; confirm use with the brand before going live. Optimized with glTF-Transform (meshopt, WebP 2048).

## Plaza fountain (`src/seongsu/fountain.js`)
Built in code; uses the self-made stone textures in `public/tex`. No third-party asset.

## Plant library (`public/models/flora/`: trees, flowers, flower pictures)
Made by us with `tools/flora/` (0 credits). Tree shapes are grown with EZ-Tree 1.1.0 by Daniel Greenheck (MIT, https://github.com/dgreenheck/ez-tree), whose package also supplies the leaf pictures (ash, aspen, pine) and the bark photos: oak and willow from Poly Haven, pine and birch from TextureCan (CC0, https://texturecan.com/terms). Cherry blossom sprays, all flowers and all petals are modelled and painted in our own code. No third-party 3D model inside.

## Photoreal Seongsu and Euljiro (`public/models/shops/<shop>.glb`, `-m.glb` for phones; Dec 24 2026)
22 shop buildings, the steel peony, the street lamp, the bench and the ferry were made for KOLLAB with Higgsfield on KOLLAB's own account: concept image (Nano Banana), then Meshy v7 image-to-3D. Generated output owned by the account holder under Higgsfield's terms; no third-party asset inside. The name boards on the models are blank; names and logos are added in code. Fitted and lightened with `tools/shops/build.mjs` (glTF-Transform, meshopt, WebP).

## KOLLAB type tower (`src/village/type-tower.js`)
Blocks, letters and base are built in code. The iron and red metal surfaces (`public/tex/type_*`) are Higgsfield images from the same account. Letter outlines: DejaVu Serif Bold (free licence, https://dejavu-fonts.github.io/License.html).

## Ticket kiosk and lawn (`src/village/photo-props.js`, `public/tex/grass_c.jpg`)
Drawn by us in code. No third-party asset.

## Village music (`public/music/`, player in `src/music.js`)
Seongsu and Jeju play the same song, Island Breeze. The first Seongsu song, Blossom Walk, is no longer in the site.
Instrumental songs made for KOLLAB on Dec 26 2026 with Higgsfield (ElevenLabs Music v2.5) on KOLLAB's own account. No artist, song or lyric was named in the prompts. Trimmed, evened out in volume and saved smaller with ffmpeg.
Terms checked Dec 26 2026: Higgsfield (section 4.4) claims no ownership of outputs and does not restrict commercial use, but the provider's rules also apply. ElevenLabs Music Terms (https://elevenlabs.io/music-terms, sections 4.7, 4.8) leave out "Studio Games": a monetized game or interactive experience that has passed $500,000 in revenue, or whose maker earned $1,000,000 or more from games in a year. If KOLLAB City counts as one and gets there, there are 60 days to move to a plan that allows it, or change the music.

## Secret Gate, daytime Namsan look (`public/tex/gate_namsan.webp`, `gate_cherry.webp`, `gate_azalea.webp`)
Sky with Namsan and N Seoul Tower, cherry blossom clusters and azalea bushes: Higgsfield images made on KOLLAB's own account on Dec 26 2026, cut out and resized by us. Letters (traced from the KOLLAB logo), red door, hanok wall, stone and people are built in code (`src/gate.js`, `src/gate/`).
On upright phones the gate is a boarding pass built in code (`src/gate/ticket.js`); `public/brand/kollab-white.png` is the KOLLAB logo in white.
