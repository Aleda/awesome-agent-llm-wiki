# Graph Polish Implementation Plan (follow-up to 2026-11-26-agent-llm-wiki)

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Fix the user's hands-on feedback on the homepage knowledge graph: clear-glass water droplets that read the same in light and dark, no stutter when zooming, Agent label styled like other topics, any number of topics on the ring, and labels that stay legible and uncluttered from 70 to 2,000+ nodes (Obsidian-style).

**Architecture:** All changes are in `site/src/graph/` (build.ts layout, droplet.ts, render.ts, camera.ts, main.ts) plus tokens.css. Layout stays build-time; rendering stays Canvas 2D with per-theme pre-rendered sprites.

**Spec:** docs/superpowers/specs/2026-11-26-agent-llm-wiki-design.md §8 (plus the user's 2026-11-27 feedback recorded in this plan). Prior plan: docs/superpowers/plans/2026-11-26-agent-llm-wiki.md.

## Global Constraints
- Budgets unchanged: graph JS ≤ 80 KB gzip; graph data ≤ 150 KB gzip at 2,000 nodes; first interactive ≤ 1.5 s; pan/zoom 60 fps.
- Browser bundle must not contain `forceSimulation` or `zod` (check-budgets guards it).
- `prefers-reduced-motion`: no wobble/drift.
- Layout stability: existing nodes stay pinned (fix-wave behaviour); identical content ⇒ byte-identical graph-positions.json.
- All UI text Chinese; label text drawn with textContent-equivalent (canvas fillText of data strings only).

## Task G1: Clear-glass water droplets (user item 1)
Files: site/src/graph/render.ts (droplet body, rim, highlights, glow sprites), droplet.ts (wobble), site/src/styles/tokens.css if theme tokens are needed; tests in site/tests/graph-render.test.ts.
- Look: clear glass droplet — body mostly transparent (centre alpha ~0.12–0.22, edge alpha ~0.45–0.6 so the edge reads), thin bright rim (fresnel-like ring, 1–1.5 px screen), a crisp primary specular highlight upper-left (elliptical, white, alpha ~0.85) plus a small secondary highlight, a faint inner caustic/brighter band at the bottom (light passing through), and a soft coloured contact shadow/glow below. The background (grid/edges) must visibly show through the body.
- Same transparency rules in light and dark; only colours/tokens change (light mode body tinted by type colour at low alpha over a light background; dark mode same alphas). Remove light/dark-specific alpha branches like `glowA = dark ? 0.5 : 0.32` unless they compensate perceived contrast symmetrically — document the choice.
- Wobble: increase amplitude so it is visible but calm: peak radial deformation ≈ 0.08–0.10·r (was 0.045·r), period 3–6 s, plus a gentle vertical "breathing" squash (≤ 3%); drift amplitude ≈ 3 px (was 1.4). Update the droplet tests' bounds accordingly (still bounded, still reduced-motion = static circle and zero drift).
- All gradients/sprites pre-rendered per theme (no per-frame gradient creation, no shadowBlur in the draw path).
- Tests: amplitude bounds; reduced-motion static; sprite cache rebuilt on refreshTheme; no shadowBlur > 0 set during draw.
- Deliverable screenshots: L0 light + dark at 1440×900 into docs/superpowers/visual/ (replace home-L0-*.png).

## Task G2: No re-render stutter on zoom (user item 2)
Files: render.ts, main.ts; tests.
- Root cause: `moving` disables glow sprites during wheel/pan and re-enables ~150 ms later, so every wheel stop pops the glow back. Since glows are sprite drawImage calls, keep them on at all times; drop the `moving`-based glow toggling (keep the `moving` flag only if something else still needs it, else remove it and its plumbing).
- Fix the known L0↔L1 zoom-crossfade frame drops (p5 ≈ 30 fps at 4× CPU, 2,000 nodes): cache per-node label widths per font (already partly done — make it complete), avoid per-frame string building, and gate source dots/edges during the crossfade by screen density (skip drawing nodes whose screen radius < 0.6 px; batch dots into one path per colour).
- Re-run the perf harness `site/scripts/perf-2000.ts` (see docs/superpowers/perf/2026-11-graph-2000.md for method) and update that doc: target p5 ≥ 50 fps at 4× throttle across all segments, median 60; no visible glow pop.

## Task G3: Agent label like other topics (user items 3/4)
Files: render.ts (label drawing for KIND_ROOT), lod.ts if needed; tests.
- Root label below the droplet like topics (name, then "N 份素材"), no stroke/halo artefacts making text blurry on the purple body; same font family/weights as topics (root may be one size larger). Update hit-testing label boxes (labelBoxes) accordingly; e2e label-box test must still pass.

## Task G4: Any number of topics on the ring (user confirm item 1)
Files: build.ts (TOPIC_RING_RADIUS), camera.ts (TOPIC_RING / initialCamera), main.ts; graph-build tests.
- Ring radius derived from topic count so adjacent topic droplets+labels never overlap: r_ring = max(1000, n_topics · (2·maxTopicR + labelGapWorld) / (2π)) with labelGapWorld sized for a ~12-char topic label at L0 scale; export the computed radius in graph.json meta (e.g. `ring` field on GraphData) and use it in initialCamera instead of the constant 1000.
- Adding/removing a topic re-places topics evenly (topics are fixed nodes); concepts follow via the existing pinned-neighbour logic (topics count as "new/moved" so their concept neighbours get the low-alpha pass).
- Tests: 4, 8, 16 topics → no two topic droplets+label boxes overlap at L0 initial camera on 1440×900 and 375×667; initialCamera fits the ring.

## Task G5: Obsidian-style label density control (user confirm item 2)
Files: render.ts (label pass), lod.ts, main.ts (panel safe area to renderer), possibly build.ts (precomputed importance); tests; perf re-run.
- Importance per node computed at build time (e.g. `w` field: root/topics high; concepts by degree + source count; sources by degree) and sent in graph.json (keep data budget).
- Label pass: candidates = visible nodes whose label alpha (from lodAlpha) > 0, sorted by importance desc (hovered/focused node and its neighbours always first); greedily place label boxes, skip any that collide with already-placed boxes or with a reserved rect (the side panel when open, the top bar); cap labels per frame by screen area (e.g. ≤ 1 label per ~9,000 px²). Bigger nodes' labels fade in at lower zoom (per-node fade-in threshold scaled by importance, like Obsidian's request "text fade threshold consider node size").
- Cache: recompute label placement only when camera k changes by > 2% or the visible set / hover / focus / panel changes; pans only translate cached placements.
- Hover/focus: hovered node + neighbours labelled; others dimmed (existing) — labels of non-neighbours suppressed while hovering.
- Tests: with synthIndex(2000) at L1 on 1440×900, no two drawn label boxes overlap; labels never intersect the panel rect when open; number of labels ≤ cap; placement cached across a pure pan (no recompute). Perf harness: still within G2 targets.
- Deliverable screenshot: 2,000-node L1 (replace docs/superpowers/perf/2026-11-graph-2000.png) and real-content L1.

## Done criteria
lint 0 errors; pytest green; vitest green; e2e green; npm run build budgets ok and git status clean after a second build; perf doc updated with G2/G5 numbers; screenshots updated; visual-review doc items V5, V6, V13, V14 and the perf gap marked resolved (or explained).
