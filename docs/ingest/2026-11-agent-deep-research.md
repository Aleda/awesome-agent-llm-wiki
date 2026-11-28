# Ingest plan: Bilibili collection「Agent 上下文、记忆与知识检索」(agent-deep-research)

Collection: https://space.bilibili.com/581897590/lists?sid=8080988 (uploader
「Agent智能体深度研究院」, channel slug `agent-deep-research`). 21 videos total;
BV1wd1wzkEU6 (CLM, Meta, ICLR27) was already ingested before this run. This
doc covers Phase 0 for the remaining 20 videos: fetch + transcribe + find each
video's explained paper/blog. No wiki pages were written in Phase 0.

All 20 videos used `--transcribe` via mlx-whisper (large-v3-turbo); none had
usable Bilibili CC subtitles.

## Table: video → transcript → explained source → status

| # | BV | transcript path | explained source | fetch status |
|---|----|------------------|-------------------|---------------|
| 1 | BV1hn5E6kEdW | `sources/videos/agent-deep-research/20260510-BV1hn5E6kEdW/transcript.md` | arXiv [2603.27490](https://arxiv.org/abs/2603.27490) (AgentSwing) | ok |
| 2 | BV1T7LE6BERV | `sources/videos/agent-deep-research/20260517-BV1T7LE6BERV/transcript.md` | arXiv [2505.19549](https://arxiv.org/abs/2505.19549) (MemGAS) | ok |
| 3 | BV1WuLH66EHg | `sources/videos/agent-deep-research/20260518-BV1WuLH66EHg/transcript.md` | arXiv [2603.09250](https://arxiv.org/abs/2603.09250) (RF-Mem) | ok |
| 4 | BV1EnLH6AEz5 | `sources/videos/agent-deep-research/20260519-BV1EnLH6AEz5/transcript.md` | arXiv [2605.00702](https://arxiv.org/abs/2605.00702) (MemCoE) | ok |
| 5 | BV1VhLH6xEjy | `sources/videos/agent-deep-research/20260520-BV1VhLH6xEjy/transcript.md` | arXiv [2511.18423](https://arxiv.org/abs/2511.18423) (GAM) | ok |
| 6 | BV1dfGh6jE2j | `sources/videos/agent-deep-research/20260522-BV1dfGh6jE2j/transcript.md` | arXiv [2510.18866](https://arxiv.org/abs/2510.18866) (LightMem) | ok |
| 7 | BV1rQEB6oEpe | `sources/videos/agent-deep-research/20260611-BV1rQEB6oEpe/transcript.md` | blog `sources/blogs/openai/20260604-dreaming-better-memory-for-a-more-helpful-chatgpt` (OpenAI, "Dreaming: better memory for a more helpful ChatGPT") | ok |
| 8 | BV1QBgi6EEeV | `sources/videos/agent-deep-research/20260724-BV1QBgi6EEeV/transcript.md` | arXiv [2602.02486](https://arxiv.org/abs/2602.02486) (RE-TRAC) | ok |
| 9 | BV1Ty3764E59 | `sources/videos/agent-deep-research/20260726-BV1Ty3764E59/transcript.md` | arXiv [2603.03296](https://arxiv.org/abs/2603.03296) (PlugMem) | ok |
| 10 | BV1QEgx6HEyF | `sources/videos/agent-deep-research/20260723-BV1QEgx6HEyF/transcript.md` | arXiv [2510.18297](https://arxiv.org/abs/2510.18297) (MedRGAG) | ok |
| 11 | BV1yM3b6SEx8 | `sources/videos/agent-deep-research/20260730-BV1yM3b6SEx8/transcript.md` | arXiv [2603.03292](https://arxiv.org/abs/2603.03292) (MA-RAG) | ok |
| 12 | BV1GbGg67Enx | `sources/videos/agent-deep-research/20260801-BV1GbGg67Enx/transcript.md` | arXiv [2412.15529](https://arxiv.org/abs/2412.15529) (XRAG) | ok |
| 13 | BV1cVtn6AEZ3 | `sources/videos/agent-deep-research/20260902-BV1cVtn6AEZ3/transcript.md` | arXiv [2608.26263](https://arxiv.org/abs/2608.26263) (SKILL.state) | ok (see note) |
| 14 | BV19Btf6bEUa | `sources/videos/agent-deep-research/20260904-BV19Btf6bEUa/transcript.md` | arXiv [2606.17016](https://arxiv.org/abs/2606.17016) (TokenPilot) | ok |
| 15 | BV1vuY36rED6 | `sources/videos/agent-deep-research/20260911-BV1vuY36rED6/transcript.md` | arXiv [2503.17933](https://arxiv.org/abs/2503.17933) (ExpRAG) | ok (see note) |
| 16 | BV1A5Yy67ETE | `sources/videos/agent-deep-research/20260914-BV1A5Yy67ETE/transcript.md` | arXiv [2608.29678](https://arxiv.org/abs/2608.29678) (MAGE) | ok |
| 17 | BV1xcxb6xEDZ | `sources/videos/agent-deep-research/20261101-BV1xcxb6xEDZ/transcript.md` | arXiv [2610.08388](https://arxiv.org/abs/2610.08388) (FoG) | ok |
| 18 | BV1KoW16NEBf | `sources/videos/agent-deep-research/20261111-BV1KoW16NEBf/transcript.md` | blog `sources/blogs/anthropic/20261106-the-components-of-agent-memory` (Anthropic, "The components of agent memory") | ok |
| 19 | BV1GXsW6HEDP | `sources/videos/agent-deep-research/20261118-BV1GXsW6HEDP/transcript.md` | arXiv [2611.07554](https://arxiv.org/abs/2611.07554) (The Memory Trap) | ok (see note) |
| 20 | BV1s3sP6UEe7 | `sources/videos/agent-deep-research/20261116-BV1s3sP6UEe7/transcript.md` | arXiv [2611.05306](https://arxiv.org/abs/2611.05306) ("You don't need long context") — already in `sources/papers/2611.05306`, reused | ok |

No video lacked an identifiable explained source. No fetch needed a code
change or Bilibili login.

## Notes / things to verify in Phase 1

- **#13 SKILL.state (video BV1cVtn6AEZ3):** video title says "谷歌爆火论文"
  (viral Google paper). arXiv metadata for 2608.26263 lists independent
  authors (Sanket Badhe, Priyanka Tiwari, Jonghyun Chung) with no visible
  Google affiliation in the fetched metadata. Check the paper's full text /
  acknowledgments in `.cache/papers/2608.26263/` before writing `by:` — don't
  default to `{ entity: google, role: org }` on the video's say-so alone.
- **#15 ExpRAG (video BV1vuY36rED6):** video calls it an ACL26 paper; the
  arXiv preprint (2503.17933, submitted 2025-03, revised 2025-05) does not
  itself state ACL 2026 acceptance, and the video description points to an
  ACL Anthology URL (`2026.acl-long.1073`) separately from the arXiv id used
  for full-text fetch. Phase 1 should confirm venue from the paper itself
  (or the Anthology page) before filling `venue:`.
- **#19 The Memory Trap (video BV1GXsW6HEDP):** video title attributes this
  to Anthropic ("Anthropic论文"), but arXiv 2611.07554's author list (Kaiqu
  Liang, Jaime Fernández Fisac, Thomas L. Griffiths, Andrew Lampinen) shows
  no Anthropic affiliation in the fetched metadata — the paper evaluates
  Claude models among others but isn't an Anthropic publication. Phase 1
  `by:` should reflect the actual authors/affiliations, not the video's
  framing; worth a note in the video page's "讲者的增量与偏差" section.
- **#20** reuses the pre-existing `sources/papers/2611.05306` (fetched before
  this ingest, for BV1wd1wzkEU6's sibling topic) rather than re-fetching.

## Proposed batches for Phase 1

Grouped by theme, 3–4 videos per batch, sequential (one agent per batch).
Within "memory", ordered roughly by publication date / conceptual
progression (granularity/retrieval → consolidation/editing → runtime
synthesis → production system → failure mode). "Context management" and
"RAG / retrieval" are kept separate since they map to different existing
topics (`context` vs. a possible new `rag`/knowledge-retrieval topic — see
below). The already-ingested BV1wd1wzkEU6 (CLM, Meta) is context management
and can be treated as prior art for batch 1's "模型自管理上下文" thread.

**Batch 1 — context management, test-time routing/compaction (4 videos)**
1. BV1hn5E6kEdW — AgentSwing (阿里通义, lookahead-routed context branching)
2. BV1cVtn6AEZ3 — SKILL.state (explicit execution state vs. appending history)
3. BV19Btf6bEUa — TokenPilot (cache-friendly compaction, prefix stability)
4. BV1s3sP6UEe7 — NVIDIA "You don't need long context" (on-demand re-reading, periodic reset)

Candidate concepts: `model-managed-context` (extends/applies), a possible
new concept for lookahead/branch-and-route context strategies (AgentSwing —
check against `frequent-context-compaction` and `model-managed-context`
first; it's neither a fixed rule nor model self-editing, may warrant its own
page), `suffix-cache-reuse` (TokenPilot extends/supports), `prompt-compression`
(TokenPilot, SKILL.state partially).

**Batch 2 — memory granularity & retrieval routing (4 videos)**
5. BV1T7LE6BERV — MemGAS (multi-granularity + entropy router)
6. BV1WuLH66EHg — RF-Mem (familiarity-gated fast/slow retrieval)
7. BV1yM3b6SEx8 — MA-RAG (candidate disagreement → retrieval queries)
8. BV1QEgx6HEyF — MedRGAG (retrieve-then-generate-gap-fill for medical QA)

Candidate concepts: likely new concept for "adaptive-granularity memory
retrieval" or "retrieval routing by uncertainty" (MemGAS, RF-Mem share the
core idea — check for dedupe between them first, they may be the *same*
concept from two sources), possible new concept for "disagreement-triggered
retrieval" (MA-RAG, MedRGAG share a similar gap-driven retrieval pattern —
also check for overlap before creating two pages).

**Batch 3 — memory consolidation & editing (4 videos)**
9. BV1EnLH6AEz5 — MemCoE (two-stage: learn how to memorize, then what)
10. BV1dfGh6jE2j — LightMem (three-stage sensory/short/long-term pipeline)
11. BV1Ty3764E59 — PlugMem (propositional + prescriptive knowledge graph)
12. BV1A5Yy67ETE — MAGE (multi-agent temporal hypergraph memory)

Candidate concepts: `memory-consolidation` (all four likely extend/support
this), `memory-notes` (PlugMem, MemCoE applicable), check whether MemCoE's
RL-over-structured-edit-space and LightMem's three-stage pipeline are
variants of the same "structured memory update" design space or distinct
enough for separate concept pages.

**Batch 4 — runtime-synthesized memory & production systems (4 videos)**
13. BV1VhLH6xEjy — GAM (no upfront compression, deep-research-time synthesis)
14. BV1rQEB6oEpe — OpenAI Dreaming blog (ChatGPT background memory consolidation)
15. BV1KoW16NEBf — Anthropic "components of agent memory" blog (4-layer memory + Dreaming)
16. BV1GXsW6HEDP — The Memory Trap (overgeneralization risk from stored notes)

Candidate concepts: `memory-consolidation` (OpenAI/Anthropic Dreaming both
extend this — note the *name* "Dreaming" is used independently by both
OpenAI and Anthropic for similar but distinct designs; the two blog pages
should both link here with distinguishing notes, not be merged), new
concept likely needed for "runtime-synthesized memory" / "memory as live
research" (GAM) as an alternative-to point-in-time consolidation, new
concept for "memory overgeneralization risk" (Memory Trap, challenges
`memory-notes` / `memory-consolidation`).

**Batch 5 — RAG pipeline components & knowledge-graph retrieval (3 videos)**
17. BV1QBgi6EEeV — RE-TRAC (recursive trajectory compression for deep search)
18. BV1GbGg67Enx — XRAG (benchmarking RAG stage components, reranking ROI)
19. BV1xcxb6xEDZ — FoG (multi-hop lookahead before pruning graph search branches)

Candidate concepts: check whether a new topic `rag`（检索增强生成/知识检索）is
warranted — XRAG, FoG, MedRGAG, MA-RAG, ExpRAG, PlugMem all sit closer to
"retrieval-augmented reasoning" than to `context` or `memory` as currently
scoped; the brief flags this as a likely gap. If created, this batch's
concepts (RAG component benchmarking, lookahead graph pruning, trajectory
compression across attempts) would attach there instead of `memory`/`context`.

**Batch 6 — clinical RAG (1 video, small batch, can fold into batch 5 or run standalone)**
20. BV1vuY36rED6 — ExpRAG (comparable-patient filtering + report retrieval)

Candidate concepts: likely `applies`/`extends` under the same retrieval-gap
concept as MedRGAG/MA-RAG if batches 5–6 share a concept; otherwise its own
narrow "patient-level retrieval filtering" concept under a clinical-RAG
angle. Given it's a single video, consider merging into batch 5 (making it
4 videos) rather than running a standalone batch of 1.

## New topic question for Phase 1

CLAUDE.md says prefer existing topics (`context`, `memory`) and only add a
new topic if a real research direction is missing. Batch 5/6's five videos
(RE-TRAC, XRAG, FoG, MedRGAG, MA-RAG) plus ExpRAG are about retrieval
mechanics for RAG/knowledge-grounded QA, not context-window management or
cross-session memory per se. Phase 1 should decide whether to open a new
`topics/rag.md` (检索增强生成 / 知识检索) or fold these into `memory` as a
retrieval sub-thread — the brief suggests the former is likely warranted.

## Next steps

Phase 1 agents should re-skim each transcript/paper in full before writing
(this doc's source/concept assignments are provisional, from description +
abstract skimming only, not full reads) and run the dedupe check in
CLAUDE.md's「概念页的建立与去重」against the existing concept list before
creating any new concept page.

## Phase 1 progress

### Batch 1 (context): AgentSwing, SKILL.state, TokenPilot, RE-TRAC, NVIDIA video

- BV1hn5E6kEdW AgentSwing — done. Paper `wiki/papers/202603-agentswing.md`, video `wiki/videos/20260510-agent-deep-research-agentswing.md`. New concept `lookahead-context-routing` (dedupe: not `frequent-context-compaction` — that is one fixed strategy at a low threshold; not `model-managed-context` — the model only picks among human-defined branches, and the pick depends on lookahead rollouts; recorded as `alternative-to` frequent compaction). Paper also `supports` frequent-context-compaction (smaller Discard-All budget → higher terminal precision). New entity `alibaba`. Glossary: BrowseComp, BrowseComp-ZH, HLE, Tongyi DeepResearch.
- BV1cVtn6AEZ3 SKILL.state — done. Paper `wiki/papers/202608-skill-state.md`, video `wiki/videos/20260902-agent-deep-research-skill-state.md`. **Attribution resolved:** the paper's own byline lists Google LLC and Purdue University (arXiv metadata omitted affiliations), so `by` uses `entity: google`. Venue EMNLP 2026 (comment "accepted at EMNLP"). New concept `structured-execution-state` (dedupe: not `semantic-state-space-model` — SSSM is a post-trained model writing free-text state; not `frequent-context-compaction` — the paper's capped-summary baseline loses badly at matched budget; both recorded as `alternative-to`). Relations `challenges` frequent-context-compaction and prompt-compression (budget-matched Tab. 5). Glossary: τ-bench.
- BV19Btf6bEUa TokenPilot — done. Paper `wiki/papers/202606-tokenpilot.md`, video `wiki/videos/20260904-agent-deep-research-tokenpilot.md`. New concept `cache-aware-context-management` (dedupe: `suffix-cache-reuse` fixes the same cache-invalidation problem server-side in the inference engine; TokenPilot works only in the harness — recorded as `alternative-to`, plus paper `supports` suffix-cache-reuse). Paper `challenges` prompt-compression and lookahead-context-routing (both baselines cost more under cache-aware pricing). Orgs written as `name:` (Zhejiang University etc.), no new entities. Venue EMNLP 2026 (Findings). Glossary: PinchBench, Claw-Eval.
- BV1QBgi6EEeV RE-TRAC — done. Paper `wiki/papers/202602-re-trac.md`, video `wiki/videos/20260724-agent-deep-research-re-trac.md`. New concept `recursive-trajectory-compression` (dedupe: not `verbal-reinforcement` — Reflexion needs a success signal and writes corrective reflections, RE-TRAC needs no signal and passes evidence + unexplored branches; not `structured-execution-state` — per-round vs per-step; both `alternative-to`). Paper `challenges` interleaved-reasoning-acting (83–93% of failed ReAct trajectories have planned-but-unexplored branches). Venue arXiv (video's ICML26 claim unverifiable from paper/metadata). Org: `entity: microsoft` + name Southeast University. Kept in batch 1/topic context per batches.md (Phase 0 plan had it in batch 5).
- BV1s3sP6UEe7 NVIDIA video — done. Video page only, `wiki/videos/20261116-agent-deep-research-you-dont-need-long-context.md`, `explains` the existing paper page; the paper page was left unchanged per the ruling.
- Batch 1 shared updates: concepts frequent-context-compaction, prompt-compression and suffix-cache-reuse moved to `established` (≥2 sources now); model-managed-context, verbal-reinforcement and interleaved-reasoning-acting gained cross-links; topic `context`, glossary, index and log updated. Lint 0 errors; private build ok. Report: `docs/ingest/batch-1-report.md`. **Batch 1 complete; next is batch 2 (memory retrieval).**

### Batch 2 (memory retrieval): MemGAS, RF-Mem, GAM

- BV1T7LE6BERV MemGAS — done. Paper `wiki/papers/202505-memgas.md`, video `wiki/videos/20260517-agent-deep-research-memgas.md`. New concepts `multi-granularity-memory` and `confidence-adaptive-retrieval` (dedupe: not `memory-consolidation`, since MemGAS never rewrites or deletes old memories and its GMM step only adds edges; not `memory-stream-reflection`, whose retrieval weights are fixed). Venue arXiv: the v2 full text and metadata name no venue, and the video's ICLR26 claim is recorded as unverifiable. New entity `huawei` (Noah's Ark Lab); other orgs are written as `name:`.
- BV1WuLH66EHg RF-Mem — done. Paper `wiki/papers/202603-rf-mem.md`, video `wiki/videos/20260518-agent-deep-research-rf-mem.md`. Reuses `confidence-adaptive-retrieval` (`extends`). Dedupe: the same entropy-of-similarity signal as MemGAS's router, from the same group, now applied to retrieval depth instead of granularity weights, so one concept page; status established. Venue ICLR 2026 (arXiv comment "Accepted by ICLR 2026"). Paper `responds` MemGAS.
- BV1VhLH6xEjy GAM — done. Paper `wiki/papers/202511-gam.md`, video `wiki/videos/20260520-agent-deep-research-gam.md`. New concept `just-in-time-memory` (dedupe: not `model-managed-context`, because the research is done by a separate researcher agent rather than the task model; not `confidence-adaptive-retrieval`, because the stop signal comes from LLM reflection rather than similarity scores). `alternative-to` memory-consolidation; paper `challenges` memory-consolidation. Venue arXiv.
- Batch 2 shared updates: `memory-consolidation` (GAM contrast row plus one bullet in 共识与分歧), topic `memory` (three bullets under 检索, two under 关键争论, and an evaluation note), glossary (+6 terms: BM25, Long-MT-Bench+, LongMemEval, NarrativeQA, PersonaBench, PersonaMem; HotpotQA entry extended), index, log. Lint 0 errors; private build ok. Report: `docs/ingest/batch-2-report.md`. **Batch 2 complete; next is batch 3 (memory structure / consolidation).**

### Batch 3 (memory structure / consolidation): MemCoE, LightMem, PlugMem, MAGE

- BV1EnLH6AEz5 MemCoE — done. Paper `wiki/papers/202605-memcoe.md`, video `wiki/videos/20260519-agent-deep-research-memcoe.md`. New concept `learned-memory-update` (dedupe: not `memory-consolidation`, which is about which update operations run at write time; this page is about where the update rule comes from, so it is `part-of` memory-consolidation; not `verbal-reinforcement` or `memory-notes`, because the learned guideline is a meta-rule for editing a user profile, not task lessons). MemCoE `extends` it (the paper names MemAgent, Mem-α and Memory-R1 as prior RL-for-memory work, none in the library) and `applies` memory-consolidation. Venue arXiv: neither the paper nor arXiv metadata names a venue; only the code repo name says ACL2026, recorded as unverifiable.
- BV1dfGh6jE2j LightMem — done. Paper `wiki/papers/202510-lightmem.md`, video `wiki/videos/20260522-agent-deep-research-lightmem.md`. New concept `sleep-time-consolidation` (dedupe: same operations as `memory-consolidation` but moved off the online path, recorded as `alternative-to`; not `just-in-time-memory`, which never consolidates). LightMem `proposes` it, `challenges` memory-consolidation (online hard updates mis-delete), `applies` prompt-compression (LLMLingua-2 at the write side), `responds` A-MEM. Venue ICLR 2026 (arXiv comment).
- BV1Ty3764E59 PlugMem — done. Paper `wiki/papers/202602-plugmem.md`, video `wiki/videos/20260726-agent-deep-research-plugmem.md`. New concept `knowledge-centric-memory` (dedupe: not `multi-granularity-memory`, which keeps raw-text units; recorded as `alternative-to`, and PlugMem `challenges` it via the no-structuring ablation; not `memory-notes`, which covers only procedural lessons, so PlugMem `supports` memory-notes for its WebArena reuse result instead of folding the page in). Also `applies` memory-consolidation (appendix merge experiments), `responds` A-MEM. Entity `microsoft` reused (Microsoft Research co-authors). Venue arXiv; the video's ICML26 claim is unverifiable.
- BV1A5Yy67ETE MAGE — done. Paper `wiki/papers/202608-mage.md`, video `wiki/videos/20260914-agent-deep-research-mage.md`. New concept `multi-agent-shared-memory` (dedupe: no existing page covers memory shared across roles; consolidation and knowledge-centric pages serve one agent). MAGE `extends` memory-consolidation (four-way decision plus bitemporal version chain), `responds` Mem0. Orgs as `name:` (LIGHTSPEED, NTU, Emory). Venue arXiv.
- Batch 3 shared updates: `memory-consolidation` (two rows, one contrast row, one 共识与分歧 bullet), `memory-notes` (one PlugMem boundary bullet), `multi-granularity-memory` (two rows), `prompt-compression` (one bullet), topic `memory` (two structure bullets, three read/write bullets, two 关键争论 bullets, evaluation note), glossary (+7: AWM, LiCoMemory, Mem-α, MemAgent, PrefEval, TextGrad, WebArena), index, log. Lint 0 errors; private build ok. Report: `docs/ingest/batch-3-report.md`. **Batch 3 complete; next is batch 4 (production memory and its risks).**

### Batch 4 (production memory and its risks): OpenAI Dreaming, Anthropic memory, Memory Trap

- Before the batch: separate commit `content: fix review minors from batches 1–2` (TokenPilot venue "EMNLP 2026 Findings"; just-in-time-memory note rewritten; ReAct `bootstrapped-reasoning` note quoted so "3,000" parses whole, checked with PyYAML; batch-1 report glossary count 9 → 7).
- BV1rQEB6oEpe OpenAI Dreaming — done. Blog `wiki/blogs/20260604-openai-dreaming.md`, video `wiki/videos/20260611-agent-deep-research-openai-dreaming.md` (`explains` the blog). Dedupe: reuses `sleep-time-consolidation` (`extends`); "dreaming" added as an alias there, not a new page. New entity `openai`. The blog's three evals give no numbers in the cached text, recorded in 论证与证据. Two rollout predictions were already due (2026-07) at ingest time and are left 待验证 (lint warns).
- BV1KoW16NEBf Anthropic "The components of agent memory" — done. Blog `wiki/blogs/20261106-anthropic-components-of-agent-memory.md`, video `wiki/videos/20261111-agent-deep-research-claude-memory.md`. Dedupe: `sleep-time-consolidation` (`extends`), `memory-notes` (`supports`); new concept `agent-maintained-wiki` (not `knowledge-centric-memory`: wiki pages are topic pages that guide search, not proposition units replacing raw text; recorded as `alternative-to`). OpenAI's and Anthropic's "Dreaming" are kept on one concept page as two design-space rows, not merged into each other. `sleep-time-consolidation` moved to `established`.
- BV1GXsW6HEDP Memory Trap — done. Paper `wiki/papers/202611-memory-trap.md`, video `wiki/videos/20261118-agent-deep-research-memory-trap.md`. New concept `memory-overgeneralization` (no existing page covers benign-interaction scope failures; not memory poisoning). Paper `challenges` memory-notes. **Attribution:** Phase 0 read only arXiv metadata (names, no affiliations). The paper's own byline lists Princeton University for three authors and Anthropic for Andrew Lampinen, and the first author worked in the Anthropic Fellows Program. Following the ruling's principle (state what the paper says), `by` lists both `princeton` and `anthropic`. The video's "Anthropic 论文" framing is recorded under 讲者的增量与偏差 as overstating a joint paper.
- Batch 4 shared updates: `sleep-time-consolidation` (aliases, definition paragraph, two rows, three 共识与分歧 bullets, one open-question sentence), `memory-notes` (two boundary bullets, three 共识与分歧 bullets), topic `memory` (two structure bullets, new 记忆的风险 subsection, two 关键争论 bullets, evaluation note), glossary (+6), index, log. Lint 0 errors; private build ok. Report: `docs/ingest/batch-4-report.md`. **Batch 4 complete; next is batch 5 (rag, new topic).**

### Batch 5 (rag, new topic): XRAG, FoG, MedRGAG

- New topic `wiki/topics/rag.md` (「知识检索」, `order: 5`, after continual-learning's 4). Scope: external, pre-existing knowledge sources (corpora, KBs, graphs); `context` = what is in the window, `memory` = the agent's own history across sessions.
- BV1GbGg67Enx XRAG — done. Paper `wiki/papers/202412-xrag.md`, video `wiki/videos/20260801-agent-deep-research-xrag.md`. New concepts `rag-component-evaluation` (proposes), `retrieval-reranking` (supports), `iterative-retrieval` (supports). Dedupe: no existing page covers RAG benchmarking, reranking or multi-round retrieval; `confidence-adaptive-retrieval` is a similarity-score gate for memory, recorded as one row of the iterative-retrieval design space, not merged. **Venue arXiv:** v4 full text and arXiv comment name no venue; the only "ICDE" strings are references. The video's ICDE26 claim is recorded as unverifiable. Orgs as `name:`.
- BV1xcxb6xEDZ FoG — done. Paper `wiki/papers/202610-fog.md`, video `wiki/videos/20261101-agent-deep-research-fog.md`. New concept `foresight-graph-retrieval` (proposes), `alternative-to` lookahead-context-routing (same "look a few steps ahead" idea, LLM rollouts vs. trained graph propagation). FoG `applies` iterative-retrieval. **Venue NeurIPS 2026** (arXiv comment "Accepted at NeurIPS 2026"). Orgs Tianjin University, Beijing Jiaotong University as `name:`.
- BV1QEgx6HEyF MedRGAG — done. Paper `wiki/papers/202510-medrgag.md`, video `wiki/videos/20260723-agent-deep-research-medrgag.md`. New concept `retrieval-generation-augmentation` (`extends`, since GenRead/GRG/COMBO are prior art not in the library). MedRGAG `challenges` retrieval-reranking (rerankers favour generated documents). Dedupe vs. Phase 0's "disagreement-triggered retrieval" idea: MedRGAG does not retrieve again after the gap check, it generates; left for batch 6 (MA-RAG) to decide. **Venue arXiv:** v1 uses the ACM template with placeholder conference text; arXiv comment is "13 pages, 4 figures". The WWW26 Best Paper claim is recorded as unverifiable from the paper. Orgs Renmin University of China, Tencent Jarvis Lab as `name:`.
- Cross-links to `rag` (memory concepts also `part-of` rag): `confidence-adaptive-retrieval`, `agent-maintained-wiki`. No other memory concepts were linked.
- Batch 5 shared updates: glossary (+6: CWQ, FinanceBench, HyDE, MedQA, Self-RAG, WebQSP), index, log. Lint 0 errors; private build ok. Report: `docs/ingest/batch-5-report.md`. **Batch 5 complete; next is batch 6 (MA-RAG, ExpRAG).**

### Batch 6 (rag, clinical / multi-round): MA-RAG, ExpRAG

- Before the batch: separate commit `content: fix review findings from batch 3` (learned-memory-update: MemCoE §2's RL-for-memory examples are RMM, MemAgent, MEM1, MemGen, checked against the cache; Mem-α is only a Tab. 1 baseline. memcoe: Tab. 3's dataset noted as inferred PersonaMem 32K, from RAG/A-Mem 48.67/48.26 matching Tab. 1).
- BV1yM3b6SEx8 MA-RAG — done. Paper `wiki/papers/202602-ma-rag.md`, video `wiki/videos/20260730-agent-deep-research-ma-rag.md`. New concept `conflict-guided-retrieval` (`proposes`; `part-of` iterative-retrieval, `alternative-to` confidence-adaptive-retrieval). Dedupe: Phase 0's "disagreement-triggered retrieval (MA-RAG, MedRGAG)" is not one page. MedRGAG finds gaps by reading retrieved docs and then generates, it never re-retrieves; MA-RAG finds gaps from disagreement between sampled answers and re-retrieves. Kept MedRGAG on `retrieval-generation-augmentation` and cross-linked. Not merged into `iterative-retrieval` because the signal (answer disagreement, also the stop rule) is a named mechanism with its own design space. MA-RAG also `supports` iterative-retrieval, `applies` long-context-position-bias and retrieval-reranking. **Venue arXiv:** v3 and the arXiv comment ("27 pages, 8 figures, 18 tables") state no venue; ICML26 is the video's claim. **Org:** `huawei` entity (Huawei Noah's Ark Lab on the byline); Nanjing University (lead), CUHK, ANU as `name:`.
- BV1vuY36rED6 ExpRAG — done. Paper `wiki/papers/202503-exprag.md`, video `wiki/videos/20260911-agent-deep-research-exprag.md`. New concept `case-based-experience-retrieval` (`proposes`). Dedupe: not `memory-notes` (that is the agent's own distilled experience; here the "experience" is other patients' records in an external, pre-existing corpus, so it belongs to `rag`); not `retrieval-reranking` (ExpRAG's "ranker" filters patients before text retrieval, it does not re-score retrieved passages); not `conflict-guided-retrieval` / `retrieval-generation-augmentation` (different gap signal and knowledge source). **Venue ACL 2026:** confirmed on the ACL Anthology page (2026.acl-long.1073, Proceedings of ACL 2026 Vol. 1, pp. 23406–23430); the arXiv v2 (2025-05) that `.cache/` holds has no venue. The video follows the ACL version (9 models, MedCPT ranker row, single-cohort limitation, failure analysis); those additions are mentioned on the paper page as plain text, without anchors. **Orgs:** the ACL byline adds Yifei Shen, University of Washington and Microsoft, so `by` uses `entity: uw` and `entity: microsoft`; UIUC, Yale, Waterloo as `name:`.
- Batch 6 shared updates: concepts iterative-retrieval (two rows, one bullet, one sentence), confidence-adaptive-retrieval (one contrast row), retrieval-generation-augmentation, retrieval-reranking, long-context-position-bias (one bullet each); topic `rag` (概念地图 +2 entries and a new 「检索什么样的知识」 subsection, 关键争论 +1 bullet and one sentence); glossary +8 (DischargeQA, FLARE, MedCPT, MedXpertQA, MIMIC-IV, ModernBERT, Self-Consistency, TC-RAG); index; log. Lint 0 errors; private build ok. Report: `docs/ingest/batch-6-report.md`. **Batch 6 complete.**

## Phase 1 summary (all 6 batches)

All 20 videos in the collection are ingested (BV1wd1wzkEU6 was already in the library), none skipped. Each video has a video page that `explains` its source. 17 new paper pages and 2 new blog pages; the NVIDIA video reused the existing 2611.05306 paper page. Batch 5 added one new topic, `rag` (知识检索); everything else attached to `context` and `memory`.

| Batch | Theme | Videos | New concepts |
|---|---|---|---|
| 1 | context | AgentSwing, SKILL.state, TokenPilot, RE-TRAC, NVIDIA (video only) | lookahead-context-routing, structured-execution-state, cache-aware-context-management, recursive-trajectory-compression |
| 2 | memory retrieval | MemGAS, RF-Mem, GAM | multi-granularity-memory, confidence-adaptive-retrieval, just-in-time-memory |
| 3 | memory structure / consolidation | MemCoE, LightMem, PlugMem, MAGE | learned-memory-update, sleep-time-consolidation, knowledge-centric-memory, multi-agent-shared-memory |
| 4 | production memory and its risks | OpenAI Dreaming (blog), Anthropic memory (blog), Memory Trap | agent-maintained-wiki, memory-overgeneralization |
| 5 | rag (new topic) | XRAG, FoG, MedRGAG | rag-component-evaluation, retrieval-reranking, iterative-retrieval, foresight-graph-retrieval, retrieval-generation-augmentation |
| 6 | rag, clinical / multi-round | MA-RAG, ExpRAG | conflict-guided-retrieval, case-based-experience-retrieval |

Attribution: the paper page always follows the paper or its venue record, and the video page records the speaker's claim as a deviation. Resolved cases: SKILL.state's Google affiliation is real (paper byline). Memory Trap is not an Anthropic paper. Video venue claims that the papers do not state (ICLR26 for MemGAS, ACL26 for MemCoE, ICML26 for RE-TRAC, PlugMem and MA-RAG, ICDE26 for XRAG, WWW26 Best Paper for MedRGAG) are recorded as deviations, and those paper pages say arXiv. Confirmed venues: ICLR 2026 (RF-Mem, LightMem), EMNLP 2026 (SKILL.state; TokenPilot in Findings), NeurIPS 2026 (FoG), ACL 2026 (ExpRAG, from the Anthology record). Review-fix commits ran before batches 4 and 6.
