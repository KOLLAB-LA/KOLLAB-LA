# Proposed architecture (a starting point, not decided)

## Pieces

| Piece | Proposal | Why |
|---|---|---|
| 3D client | Start from `prototype/city-3d` (three.js), pinned versions, built with Vite | Already walks, has booths and stores; runs in mobile browsers |
| Real-time server | Colyseus (Node.js) on Colyseus Cloud; alternative: Cloudflare Workers + Durable Objects | Rooms, state sync and WebSockets out of the box; open source, so the code stays KOLLAB's and can be self-hosted later |
| Rooms ("channels") | 50–100 visitors per room, auto-created; friends can join the same room | Phones cannot draw thousands of avatars; Roblox and ZEPETO work the same way |
| Accounts | Shopify customer accounts as the login, plus a small database for avatar, city, points, stamps, Founders number | Members stay in KOLLAB's own store data, which matters for the exit |
| Shared data | City standings, Founders first-100 numbering, draw entries, coupons — on the server, never trusted from the client | Prevents cheating; one source of truth for everyone |
| Commerce | Product cards link to kollab-la.com product pages and cart (Shopify Storefront API later) | Checkout stays on Shopify |
| Live | TikTok LIVE stays on TikTok; the city shows the schedule and links out | TikTok Shop rules; no video hosting cost |
| Chat | Start with "safe chat" (emotes and preset phrases), add free text later with filtering and a moderator | Strangers and possible minors |
| Hosting of the client | Static files on a CDN (Cloudflare Pages, Netlify or Shopify page that loads them) | Each visitor renders locally; static files scale easily |

## Load target

About 3,000 visitors at the busiest moment (Saturday live). Most load is position updates inside rooms (a few per second per visitor) and a few writes per visitor (check-in, quest done, draw entry).

## Costs (only what was checked on Dec 17, 2026)

- Colyseus Cloud: from $15/month, no CCU limits listed (colyseus.io/pricing). Real cost for 3,000 CCU must be checked in their pricing simulator.
- Cloudflare Durable Objects: Workers Paid plan; requests $0.15 per million after the included amount (developers.cloudflare.com/durable-objects/platform/pricing).
- Recommendation given to Chloe: rent a managed service, do not buy a physical server.

## Phases (proposed dates)

1. **By Jan 30, 2027:** always-open 3D city (no Christmas decor), live visitor count, other visitors' avatars visible in the same room, Saturday live schedule. Smallest server plan.
2. **February:** Shopify login, saved avatar and points, safe chat and emotes, server-side city standings, Founders numbering, draw entries.
3. **Later:** brand booth editor, creator host rooms, ZEPETO world as an acquisition channel, analytics for brand reports (booth visits, product interest, orders, LIVE audience, cities).

## Privacy and safety to plan for

Privacy policy and terms for accounts; age gate (COPPA if under-13s could join); chat moderation; official rules for any draw.


## Update, Dec 17, 2026: Cloudflare chosen

Chloe has set up a Cloudflare account for the server (hi@skoopmarketing.com, workers.dev subdomain `hi-b34`). Build on Cloudflare instead of Colyseus:

- Front end and static 3D assets: Cloudflare Workers with Static Assets (wrangler).
- Gate open/closed status: a Worker endpoint using server time in America/Los_Angeles.
- Real-time rooms (TASK-02): Durable Objects with WebSockets, one object per room of 50–100 visitors.
- Accounts and shop data stay with Shopify (kollab-la.com); connect later.
- Check the account's Workers plan and current Cloudflare pricing before relying on Durable Objects limits, and tell Chloe what it costs before turning on anything paid.

On Dec 17 the account had no Workers, Pages projects or zones yet.
