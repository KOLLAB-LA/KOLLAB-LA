# KOLLAB City (working name) — project guide for Claude Code

This repo branch holds the KOLLAB virtual pop-up / metaverse project, handed over from a Claude chat on Dec 17, 2026. Read `docs/BRIEF.md` first, then `docs/DESIGN-DIRECTION.md`, `docs/ARCHITECTURE.md` and `docs/STATUS.md`.

**Current task: `docs/TASK-02-island-home.md`** — SEONGSU, the first 3D village (design locked: pretty pastel flower-filled modern boutique town, reference `docs/design/reference/26-seongsu-pretty-golden-hour.jpg`, day look `25`, golden-hour look `26` in the LA evening; village names are Seoul neighborhoods, shops inside are categories/brands), one avatar, tap-to-walk. The Secret Gate lives only in the 2D department-store site; passing it brings you to Seongsu. Seongsu has NO gate: other villages are reached from a river ferry dock with a signpost. Build it on top of the TASK-01 work (branch `claude/task-01-secret-gate`, the moon gate and Vendor Market Square). Style is decided: 3D game style (see `docs/design/reference/`). No red paper lanterns anywhere.

**Next: `docs/TASK-03-coins-and-waitlist.md`** — KOLLAB coins earned in mini-games and redeemable for real products on Shopify (store credit or discount codes), and a pre-launch waitlist that emails a unique entry code. Report a comparison and the values Chloe must decide before building.

**Then: `docs/TASK-04-hongdae-village.md`** — HONGDAE, the second village (design locked Dec 18, 2026; main reference `docs/design/reference/40-hongdae-stair-star-tunnel-overview.jpg`): terraced music town on a hill, KOLLAB STAGE truss stage with a marquee bulb sign, star light arch tunnel on the one staircase next to the COFFEE slot, ferry from Seongsu. All shop sign text is placeholder and must come from shop data (brand names); the LIVE ON sign is a separate object beside each brand sign, in every village.

## Who you work for

Chloe Chun, CEO of KOLLAB Los Angeles (K-beauty pop-up and retail platform) and SkoopMarketing.

- She writes in Korean. Answer in Korean, business tone (합니다체, e.g. "생깁니다", "기준입니다"), not 해요체.
- She does not code. Explain results and decisions in plain words, step by step. Do not show code unless she asks.
- She likes details, real examples and reference links when you explain options.
- Ask before anything that spends money, signs up for a service, or is hard to undo.

## Hard rules

- Never put the 731 S Broadway address on any KOLLAB material. KOLLAB has left that space.
- Never touch the `main` branch of `KOLLAB-LA/kollab-la`. It is the live Shopify theme for kollab-la.com. This project lives on its own branch (`claude/kollab-city`), which has no shared history with the theme.
- Do not invent numbers (visitors, sales, members, rankings). Sample data must be labelled as sample in the UI.
- Do not use Chloe's own face or photo in generated images or avatars.
- Never send email, post to social media or schedule posts without her explicit approval.
- Prize draws need official rules, a free way to enter and eligibility terms checked by a lawyer before launch. TikTok LIVE giveaways must use TikTok's own Giveaway tool, not a self-run raffle inside a LIVE.

## Brand

- Colors: red `#DC1F26` (sampled from the new logo; the brand kit also lists `#E3001B`), black `#0A0A0A`, white, silver `#D3D3D3`. No beige or cream.
- Type: Instrument Serif for titles (second phrase in italic), NanumSquare for Korean and body. Enkel is the brand body font but no file is available yet.
- Logos: `brand/logos/`. The old horizontal logo with a line through it is outdated. Use only these files.
- Social: Instagram and TikTok `@kollab_la`. Public email: info@kollab-la.com. Site: kollab-la.com (Shopify).

## What is in this branch

- `prototype/city-3d/` — walkable 3D market street (three.js r128 from cdnjs). Your character walks between brand booths; booths open photo stores. Still has Christmas decor (trees, snow) to remove.
- `prototype/rooms-2d/` — the newer six-room festival page: intro (crew, face, name, city), Founders pass, city challenge, quests, lucky spin, prize draw, Brand Hall with three brand stores. All state is in localStorage only.
- `brand/logos/` — current logos.
- `docs/` — brief, architecture plan, status, and reference material (Edition 2 brand partnership deck, Dec 2026 plan).

Run either prototype with any static server, e.g. `python3 -m http.server` inside its folder.
