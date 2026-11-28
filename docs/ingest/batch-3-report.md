# Batch 3 report: memory structure / consolidation

Branch `content/agent-deep-research`. Four videos: MemCoE (BV1EnLH6AEz5), LightMem (BV1dfGh6jE2j), PlugMem (BV1Ty3764E59), MAGE (BV1A5Yy67ETE). Each one got a paper page and a video page that `explains` it.

## Pages

Created (12):
- Papers (4): `wiki/papers/202605-memcoe.md`, `202510-lightmem.md`, `202602-plugmem.md`, `202608-mage.md`
- Videos (4): `wiki/videos/20260519-agent-deep-research-memcoe.md`, `20260522-…-lightmem.md`, `20260726-…-plugmem.md`, `20260914-…-mage.md`
- Concepts (4, all emerging): `learned-memory-update`, `sleep-time-consolidation`, `knowledge-centric-memory`, `multi-agent-shared-memory`
- Entities: none. PlugMem reuses `microsoft`; all other orgs are written as `name:`.

Updated (7 wiki pages, 4 anchors files):
- `memory-consolidation`: added rows for MAGE (four-way decision plus version chain) and MemCoE (learned rule), plus a contrast row for LightMem. Added one 共识与分歧 bullet on online mis-deletion (LightMem vs MAGE). Changed "前两行和最后一行是对照" to "…最后两行…". Nothing else was reworded.
- `memory-notes`: one boundary bullet saying why PlugMem's prescriptions `support` this page but live on their own page.
- `multi-granularity-memory`: two design-space rows (LightMem topic segments, PlugMem knowledge units).
- `prompt-compression`: one bullet on LightMem's write-side use. The "截至" line was extended with a date.
- Topic `memory`: two bullets under 记忆的结构, one sentence plus two bullets under 读写策略, two 关键争论 bullets (raw text vs knowledge, online vs offline consolidation), and one appended paragraph in the evaluation bullet.
- `glossary.md`: +7 terms (AWM, LiCoMemory, Mem-α, MemAgent, PrefEval, TextGrad, WebArena), inserted in alphabetical order.
- `index.md`, `log.md`.
- `sources/papers/{2605.00702,2510.18866,2603.03296,2608.29678}/anchors.md`: quote lines appended only (15 + 16 + 13 + 15). All were verified verbatim against `.cache/` with `scripts/lib/anchors.verify_against_fulltext` (0 missing).
- `site/data/graph-positions.json`: changed by the build, committed for layout stability.

## Concepts: created vs reused

| Concept | Decision | Why |
|---|---|---|
| learned-memory-update | new (MemCoE `extends`) | `memory-consolidation` defines which write-time operations run. MemCoE's subject is where the update rule comes from: a guideline optimized from contrastive trajectories, then RL with process rewards. It is linked `part-of` memory-consolidation, not `alternative-to`, because it is a way of producing the consolidation rule. I used `extends` rather than `proposes` because the paper names MemAgent, Mem-α and Memory-R1 as earlier RL-for-memory work. None of those are in the library. |
| sleep-time-consolidation | new (LightMem `proposes`) | The operations are the same as write-time consolidation, but they move off the online path, so the two pages are `alternative-to`. It is not `just-in-time-memory`, because GAM never consolidates. |
| knowledge-centric-memory | new (PlugMem `proposes`) | `multi-granularity-memory` keeps raw-text units and adds summary and keyword indexes. PlugMem turns raw text into propositions and prescriptions and keeps the raw text only for provenance. The two pages are `alternative-to`. I did not fold it into `memory-notes`, because that page is procedural-only and PlugMem also stores facts. |
| multi-agent-shared-memory | new (MAGE `proposes`) | No existing page covers one memory read by several roles with role-specific views. |
| memory-consolidation | reused: MemCoE `applies`, LightMem `challenges`, PlugMem `applies`, MAGE `extends` | |
| memory-notes | reused: PlugMem `supports` | WebArena offline reuse of prescriptions, 43.6 → 58.4 (Tab. 5) |
| multi-granularity-memory | reused: PlugMem `challenges` | Without structuring (raw turn-level chunks), LongMemEval drops from 75.1 to 62.8 (Tab. 6) |
| prompt-compression | reused: LightMem `applies` | Status was already established |

## Relation choices that were judgement calls

- **LightMem `challenges` memory-consolidation.** The paper argues that online hard updates mis-delete (§5.6¶1). Its own offline update, though, lowers accuracy in 4 of 6 LongMemEval configurations (Tab. 2), so the challenge rests on cost plus one case study. The concept pages say so.
- **PlugMem `challenges` multi-granularity-memory.** PlugMem never benchmarks MemGAS. The edge rests on its argument against raw-text units plus its no-structuring ablation. I considered `applies`, but the paper's position is clearly against keeping raw text as the retrieval unit.
- **MAGE `extends` memory-consolidation rather than `applies`.** The bitemporal stamps plus the supersedes/invalidates version chain are a real change to the four-way decision it inherits from Mem0.
- **Paper-to-paper edges.** LightMem and PlugMem `responds` A-MEM (strongest baseline and main task-agnostic baseline, respectively). MAGE `responds` Mem0 (its write policy is borrowed from Mem0, and Mem0 is a diachronic-probe baseline). MemCoE has no `responds`: it benchmarks LightMem, but its argument targets static templates and outcome-only RL in general.
- **All four stay under topic `memory`.** PlugMem uses HotpotQA and MAGE uses 12 QA sets, so batch 5 may want to add `rag` to `knowledge-centric-memory`.

## Attribution and venue

- **MemCoE: arXiv.** The video says ACL 2026. The paper and the arXiv comment name no venue; only the code repo name `ACL2026_MemCoE` does. This is recorded as unverifiable from the paper.
- **LightMem: ICLR 2026** (arXiv comment "ICLR 2026"; the video agrees).
- **PlugMem: arXiv.** The video says ICML26. The HTML only has a leftover ICML template error. The arXiv id is 2603 but v1 is dated 2026-02-06; the page uses the metadata date.
- **MAGE: arXiv.** The HTML carries ACM template placeholders. The video's "爆火" claim is unverifiable.

## Numbers in 效果 tables (all with anchors)

- MemCoE: Tab. 1 (PersonaMem 32K 57.06 vs MemAgent 53.58 / Mem-α 53.37 / LightMem 50.72; 128K 47.24 vs 43.59 / 42.86; PrefEval 81.30 / 69.90 vs 72.30 / 63.60; PersonaBench 0.7 noise 25.09 vs A-Mem 24.45), Tab. 2 (w/o MGI 73.20 / 63.60; w/o GMPO 53.37 / 43.97), Tab. 3 (GPT-5 67.28 vs RAG 63.80 / A-Mem 64.42), Tab. 11 (GRPO 50.31, SFT 46.83), Tab. 12 (manual 48.25, TextGrad 49.83, MGI-only 53.28), Fig. 7 (retention about 51% vs 74%).
- LightMem: Tab. 2 (GPT r=0.7, th=512: 68.64 soft / 67.07 offline vs A-MEM 62.60, NaiveRAG 61.00, FullText 56.80, Mem0 53.61; 28.25K tokens / 18.43 calls / 283.76 s vs A-MEM 1,605.81K / 986.55 / 5,132.06 s; Qwen 70.20 / 65.14 vs A-MEM 65.20; GLM 73.00–73.20 vs NaiveRAG 73.20), Tab. 3 (GPT (0.8, 768) 72.99 vs FullText 71.83; Qwen 72.60 vs FullText 74.87), §5.4¶2 (−6.3% / −5.4%), Tab. 7 (single-session-assistant 32.14 vs NaiveRAG 98.21).
- PlugMem: Tab. 3 (75.1 / 362.58 tok vs LiCoMemory 73.0 / 5,915, Zep 71.2, FullText 62.4 / 107K), Tab. 4 (61.4 / 74.1 / 81.6 vs HippoRAG 2 60.0 / 73.3 / 595, raw retrieval 51.7, A-Mem 43.8), Tab. 5 (shopping 52.6 / 58.4 vs AgentOccam 42.1 / 43.6 and AWM 26.3 / 28.2; GitLab 51.4 / 55.2 vs 37.8 / 39.2), Tab. 6 (62.8 / 57.2 / 72.4 with 9,479 tok), Tab. 7 (51.4 / 20.0 / 59.3), Tab. 8 (no human demo 52.3), Tab. 17 (2,191K vs HippoRAG 2 1,840K).
- MAGE: §5.2¶1 (66.93 vs 63.57), Tab. 1 (HotpotQA 51.08 vs MetaGPT 47.50 / G-Mem 45.89 / Mem0 40.12 / NoMem 37.30; VizWiz 40.79 vs G-Mem 37.39), §5.3 (+3.44 / +3.37), Tab. 12 (91.2 / 3.1 / 88.5 / +2.4 vs Zep 71.8 / 11.5 / 66.3 / +1.1), Tab. 11 (65.72), Tab. 2 (FinMME retrieval-only 36.89 vs 59.22), §5.6¶1 (+4.70 F1 / +3.19 EM), §5.7 (5.25 / 6.88 / 66.69 ms).

## Things I was unsure of or found

- **MemCoE Tab. 3 does not name its dataset.** Its Qwen2.5-7B RAG / A-Mem values (48.67 / 48.26) match the PersonaMem 32K column of Tab. 1, so the page labels it PersonaMem 32K. This is inferred.
- **MAGE sample size.** Every EM in Tab. 1 is an integer multiple of 1/96, so each dataset is evaluated on about 96 questions. This is flagged on the paper and concept pages as a reason to read the ~3-point margins cautiously. It is my inference; the paper only says "fixed stratified evaluation split".
- **LightMem's improvement percentages mix absolute and relative.** The LongMemEval lower bound of 2.09 is an absolute difference, the Qwen 7.67% is relative, and the upper bound of 6.40 matches no Tab. 2 pair. Tab. 2 and Tab. 8 also disagree for one cell (67.78 vs 67.68). This is recorded in 局限与疑点.
- **LightMem's sleep-time update does not raise accuracy in its own Tab. 2.** I still made it the `proposes` source for `sleep-time-consolidation`, because the design is clearly named and argued. The concept page records that only the cost benefit is shown.
- **The PlugMem video calls A-Mem a coarse whole-note unit,** while the paper's Tab. 1 marks A-Mem as knowledge-as-unit ✓. This is recorded as a deviation.
- **The PlugMem video says "提升 156 个百分点"** for GitLab. That should be about 16 points (39.2 → 55.2). It is recorded as a likely mistranscription or slip.
- **Appendix references.** Appendix sections are not in anchors.md, so they are cited in plain text outside the anchor brackets ("见附录 E.1"). Tables and figures that sit in appendices (Tab. 8–19, Fig. 7–11) are cited normally.
- **The MemCoE video's tennis/movie/math example** is not in the cached text (Fig. 1 has a caption only). It is marked unverifiable.
- **Same research group.** MemCoE shares first and senior authors with MemGAS and RF-Mem. The MemCoE page says this.
- **YAML.** No relation note contains an ASCII comma. All pages were parsed with PyYAML to confirm the keys.
- **Lint:** 0 errors. The 16 warnings are all `sources/` directories for batches 4–6 that no page points to yet. The private build is ok (156 pages), budgets are ok, and `dist-content` was removed.
