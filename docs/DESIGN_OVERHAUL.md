# VirtualCellAtHome — Design Overhaul (Architecture & Plan)

Owner: Antigravity · Started 2026-12-03 · Public identity: @advancedsuperintelligence

> **Resume rule:** If work stops mid-way, read the *Progress Log* at the bottom first. Every phase is
> independently deployable and backward compatible, so the site is never left broken.

## 1. Diagnosis (current state)

| Area | Problem |
|---|---|
| Visual identity | Generic "dark dashboard": every surface is the same translucent navy card with a cyan/emerald border. Nothing feels premium or scientific. |
| Typography | Space Grotesk + Inter + JetBrains Mono, but no hierarchy: headings, buttons, and labels all compete. Body copy runs too wide. |
| Color | 5 accent colors used decoratively on nearly every element, so color no longer *means* anything. Tier colors (fast / full / wet-lab) collide with UI chrome. |
| Header | Amber disclaimer banner + 10 flat nav links + arena switcher wrap onto 2–3 lines on laptops and phones. |
| Homepage | 11 stacked sections, 5 equal-weight hero buttons, stats buried below the fold, three overlapping "how to contribute" blocks. |
| Footer | One run-on line of links. |
| Efficiency | Fine (single inline stylesheet, no framework). Must stay that way. |

## 2. Design direction: "Bioluminescent Lab Notebook"

A calm, deep-ink canvas where **light means data**. Chrome recedes; evidence glows.

- **Canvas:** near-black ink with a faint blueprint dot-grid and one soft aurora. No noise of competing gradients.
- **Surfaces:** 3 elevation levels with a 1px top highlight (glass edge) instead of colored borders everywhere.
- **Typography:**
  - Display: **Fraunces** (optical serif) for page titles and section heads — editorial, *Nature*-like authority.
  - UI/body: **Inter** with tabular numerals.
  - Data: **JetBrains Mono** for IDs, receipts, numbers only.
  - Readable measure: lead copy capped at ~68ch.
- **Semantic color (reserved meanings):**
  - `--tier-fast` amber = Tier 1 Speedrun · `--tier-full` emerald = Tier 2 full decoder · `--tier-wet` sky = Tier 3 measured
  - `--up` mint / `--down` coral for gene direction
  - `--accent` (aqua→emerald gradient) for primary actions only
- **Motion:** 150–200 ms ease-out hover lifts; respects `prefers-reduced-motion`.
- **Accessibility:** visible `:focus-visible` rings, ≥4.5:1 text contrast, 40px touch targets on mobile.

## 3. Architecture (how it is implemented efficiently)

1. **Single source of truth stays `BASE_CSS`** in `worker/src/ui.ts` (inline, zero extra requests).
2. **Token layer first** (`:root` custom properties). Every existing class name is preserved, so all
   ~15 pages and the hundreds of inline `var(--cyan)` / `var(--emerald)` references re-skin automatically.
3. **Component layer** rewritten in place: `.hero`, `.card`, `.btn*`, `.badge*`, chips, tables, inputs,
   tabs, callouts, `.tier-card`, footer.
4. **Shell (`renderPage`)** rebuilt: slim sticky header, grouped navigation with a CSS-only "More" menu,
   mobile drawer via `<details>` (no JS), compact research-only notice, structured footer sitemap.
5. **Fonts:** one Google Fonts request (Fraunces 600/700, Inter 400–700, JetBrains Mono 400–600) with `display=swap`.
6. Inline per-page styles are left intact (they now inherit the new tokens); only the homepage gets a layout rewrite.

## 4. Information architecture (Phase 2)

Primary nav is organized by **user intent**, not by feature list:

| Group | Pages |
|---|---|
| **Explore** | Co-op Map · Cell Studio · Atlas |
| **Results** | Findings · PDAC panel · di-omics benchmark · Coverage · Genes |
| **Learn** | Guide |
| **Act (CTA)** | Contribute GPU (primary) · Request a run |
| *More menu* | Coverage · Genes · Bounties · PDAC · di-omics · Feedback · API (llms.txt / OpenAPI) |

### Homepage reorder

1. **Hero** — one sentence of purpose, 2 actions (Explore the map / Contribute a GPU), live stat strip directly under it.
2. **Live campaigns** — progress of current breadth campaigns (social proof + urgency).
3. **How it works** — the 3 evidence tiers as one clear visual legend (merges the two duplicate tier sections).
4. **Explore** — tiles linking to Map, Studio, Atlas, Findings.
5. **Contribute** — one consolidated block (agent prompt + 1-command worker + share), replacing three.
6. **Latest predictions** table.
7. **Wet-lab reference matrix** (kept, lower).

## 5. Phases & acceptance

| Phase | Deliverable | Acceptance |
|---|---|---|
| 1 | Token + component CSS overhaul | All pages render, 19/19 tests pass, 0 console errors, screenshots desktop + mobile |
| 2 | New shell (header / nav / footer) | Nav fits one line ≥1100px, mobile menu works without JS, active state correct |
| 3 | Homepage IA reorder | Above-the-fold shows purpose + 2 CTAs + live stats |
| 4 | Cross-page polish pass | Map, Studio, Atlas, Guide, Run spot-checked; fix any contrast regressions |

## Progress Log

- 2026-12-03 13:30 PT — Plan written. Codex GPU refill (#8–#10 PDAC-DOSE-COMPARISON-004) staged first so the 4090 does not idle (commit 19096ab).
- 2026-12-03 13:33 PT — **Phases 1–3 deployed** (Version 54355342): new token + component system in `BASE_CSS`, new shell (slim notice, grouped nav + "More" menu, CSS-only mobile menu, 4-column footer), homepage reordered (hero + stat strip → live campaigns → tier legend → explore tiles → finding → consolidated contribute → frontier campaigns → latest → wet-lab matrix). 19/19 tests pass.
- NEXT: visual QA (desktop 1280 + mobile 390) on /, /map, /studio, /atlas, /guide, /run; fix regressions (Phase 4).
- 2026-12-03 13:40 PT — Visual QA (8 pages × 2 viewports): 0 console errors, 0 failed requests; header single-line at 1280, mobile menu, footer all PASS. Defects found: duplicate select arrows, mobile table overflow (/, /contribute), clipped placeholders, Atlas select wrap, inconsistent number formatting.
- 2026-12-03 13:45 PT — **Phase 4 fixes deployed** (Version e34d796b): native dark select arrows via `color-scheme: dark`, mobile tables scroll in place + `overflow-x: clip` page guard, input ellipsis, single-line selects, en-US number formatting. Also shipped Codex Studio request: evidence-tier toggle drives canvas/inspector/CSV, full-receipt version picker, searchable/sortable all-gene table (verified PLEC rank 1, Δ +0.3088, 397 genes, receipt 32b4764e).
- REMAINING IDEAS (optional, not started): page-specific hero tightening on /map and /atlas; convert remaining inline bright borders in map.ts/studio.ts to tokens; light-mode variant.
