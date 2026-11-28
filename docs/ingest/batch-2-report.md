# Batch 2 report: memory retrieval

Branch `content/agent-deep-research`. Three videos: MemGAS (BV1T7LE6BERV), RF-Mem (BV1WuLH66EHg), GAM (BV1VhLH6xEjy). Each one got a paper page and a video page that `explains` it.

## Pages

Created (10):
- Papers (3): `wiki/papers/202505-memgas.md`, `202603-rf-mem.md`, `202511-gam.md`
- Videos (3): `wiki/videos/20260517-agent-deep-research-memgas.md`, `20260518-…-rf-mem.md`, `20260520-…-gam.md`
- Concepts (3): `multi-granularity-memory` (emerging), `confidence-adaptive-retrieval` (established, two sources), `just-in-time-memory` (emerging)
- Entities (1): `huawei`

Updated (5 wiki pages + 3 anchors files):
- Concept `memory-consolidation`: one contrast row for GAM in 设计空间, and one bullet in 共识与分歧 giving GAM's counter-position. This is a batch 1-era page. The edit only appends, and nothing existing was reworded except "前两行是对照" → "前两行和最后一行是对照".
- Topic `memory`: three new bullets under 读写策略 › 检索; the "检索够不够" bullet extended; a new "提前压缩还是用时再研究" bullet; an evaluation note recording that the three new papers also test recall/QA. I also date-qualified "本库收录的四篇记忆论文" to "2026-11-27 时…" because it is no longer true as written.
- `glossary.md`: +6 terms (BM25, Long-MT-Bench+, LongMemEval, NarrativeQA, PersonaBench, PersonaMem); one sentence appended to HotpotQA about GAM's MemAgent variant (F1, 56K/224K/448K).
- `index.md`, `log.md`.
- `sources/papers/{2505.19549,2603.09250,2511.18423}/anchors.md`: quote lines appended only (10 + 13 + 14). All were verified verbatim against `.cache/` with `scripts/lib/anchors.verify_against_fulltext` (0 missing).
- `site/data/graph-positions.json`: changed by the build, committed for layout stability.

## Concepts: created vs reused

| Concept | Decision | Why |
|---|---|---|
| multi-granularity-memory | new (MemGAS proposes) | `memory-consolidation` is about rewriting, merging and deleting old entries at write time. MemGAS never changes old memories: GMM only decides which edges to add. The page's subject is the indexing unit (session/turn/summary/keyword kept side by side), which no existing page covers. |
| confidence-adaptive-retrieval | new (MemGAS proposes, RF-Mem extends) → established | Both papers use the entropy of the query-similarity distribution as a training-free confidence signal. MemGAS uses it to weight granularities, and RF-Mem uses it (plus the mean) to decide fast vs slow retrieval. I judged this to be one idea used two ways, not two concepts. Caveat: the two papers share authors (CityU and Huawei), and the concept page says this is not independent confirmation. |
| just-in-time-memory | new (GAM proposes) | Not `model-managed-context`: there, the task model edits its own context, while GAM uses a separate researcher agent and hands only the integrated result to the client. Not `confidence-adaptive-retrieval`: GAM's stop signal is LLM reflection, not similarity scores (listed as a contrast row only). Linked `alternative-to` memory-consolidation. |
| memory-consolidation | reused; GAM `challenges` | Memory-only ablation averages 27.50 F1 vs 53.18 for full GAM (Tab. 3); A-mem and Mem0 fall below plain RAG on HotpotQA (Tab. 1). |

## Relation choices that were judgement calls

- **MemGAS `proposes` confidence-adaptive-retrieval.** The entropy router is a component of MemGAS, not its headline idea. I still marked it `proposes` because it is the earliest source in the library, and RF-Mem builds on the same signal from the same group.
- **RF-Mem `extends` instead of `proposes`.** RF-Mem cites MemGAS (§4¶3) and reuses the entropy signal for a different decision. That makes it an extension of the idea.
- **Dropped relations.** RF-Mem `applies` multi-granularity-memory was removed: RF-Mem never uses multiple granularities, and it only cites MemGAS as an index method. GAM `applies` confidence-adaptive-retrieval was also removed, because the concept page defines the idea as score-based, not LLM-judged. Both comparisons stay in prose and in design-space rows.
- **Paper-to-paper edges.** MemGAS `responds` A-MEM (direct baseline, contrasting linking method). RF-Mem `responds` MemGAS (named in related work as a static-retrieval index method). GAM has no `responds`: it benchmarks A-mem and Mem0, but its argument is against the AOT paradigm in general, and the `challenges` edge on memory-consolidation carries that.
- **Topics.** All three stay under `memory`. None is tagged `rag` yet, because that topic is created in batch 5. GAM uses HotpotQA, RULER and NarrativeQA, so batch 5 may want to add `rag` to `just-in-time-memory`.

## Attribution and venue

- **MemGAS venue: arXiv.** The video says ICLR 2026 ("最终版标注为ICLR 2026"). The cached v2 full text, the arXiv metadata comment, and RF-Mem's citation of it all say only "arXiv preprint". Recorded as unverifiable in the video's 偏差 section.
- **RF-Mem venue: ICLR 2026.** The arXiv comment says "Accepted by ICLR 2026", and the appendix discloses LLM use "in accordance with ICLR 2026 policy".
- **GAM venue: arXiv.** The video makes no venue claim.
- **Entities.** I created `huawei` because both MemGAS (Noah's Ark Lab) and RF-Mem (Huawei Technologies) list it. Universities (USTC, CityU, DUT, BAAI, RUC, PKU, PolyU) are written as `name:` with no entity pages, following batch 1's TokenPilot convention.

## Numbers in 效果 tables (all with anchors)

- MemGAS: Tab. 1 (LongMemEval-s F1 20.38 vs Contriever 13.78 / HippoRAG 2 14.73; GPT4o-J 60.20 vs 55.40 / 57.60; LongMemEval-m F1 16.85 vs 11.88 / SeCom 11.33; LoCoMo GPT4o-J 41.07 vs HippoRAG 2 45.62 / SeCom 44.21, a row where MemGAS loses, kept deliberately; Long-MT-Bench+ F1 41.49 vs full history 36.07), Tab. 2 (Recall@3 78.51 vs 71.06 / 75.53), Tab. 10 (8K budget GPT4o-J 59.8 vs 55.2 / 57.4), Tab. 3 (ablation 20.38 → 13.78), Tab. 7 (router vs per-query optimum: multi-session 33.88 vs 43.80, knowledge-update 51.39 vs 72.22).
- RF-Mem: Tab. 1 (PersonaMem 32K 0.6350 vs full context 0.6129 / dense 0.5908 / recollection-only 0.6214; 128K/1M 0.5394/0.4589 vs dense 0.5259/0.4518, full context 0.3231/OOC; latency 5.09/4.27ms vs 7.09/7.86ms), Tab. 2 (PersonaBench MiniLM R@10 0.6071 vs 0.5964/0.6062), Tab. 3 (LongMemEval-S BGE R@5 0.8186 vs 0.7924/0.8162), Tab. 4 (MemoryBank index 0.5314 vs 0.4941/0.5212), Tab. 6 (Search-o1 0.6146 vs 0.5823/0.6010).
- GAM: Tab. 1, GPT-4o-mini (LoCoMo multi-hop 42.29 vs Mem0 38.72 / MemoryOS 35.27; temporal 59.45 vs 48.93 / RAG 46.07; HotpotQA 63.22/64.56/59.81 vs long-LLM 56.56/54.29/53.92 and RAG 52.71/51.84/54.01; RULER MT 93.20 vs 60.60 / RAG 0.00 / Mem0 53.80; NarrativeQA 36.86 vs 31.26 / 29.16), Tab. 3 (modules 53.18 vs 48.27 / 27.50; tools 28.96 / 32.31 / 48.64 → 53.18), Tab. 5 (HotpotQA 56K total 69.32s / F1 64.07 vs A-mem 210.26s / 27.04, LightMem 5.13s / 37.30).

## Things I was unsure of / found

- **GAM Tab. 5 backbone is unstated.** Its GAM, A-mem and LightMem F1 values match the Qwen2.5-14B rows of Tab. 1 exactly, so the page labels it Qwen2.5-14B and says this was inferred.
- **GAM online latency.** The paper's "time cost comparable to Mem0 and MemoryOS" (§3.6¶1) includes offline build time. Online serving is 12.43s vs Mem0's 0.15s. Both the paper page and the video page flag this.
- **MemGAS internal inconsistencies** (in 局限与疑点): LoCoMo GPT4o-J is 41.07 in Tab. 1 but 40.08 in Tab. 5, and Recall@3 is 57.30 in Tab. 2 but 57.45 in Tab. 6. Tab. 10 labels both budgets 8,000 while the text says 8,000 and 16,000. Appendix H calls graph propagation "not a contribution of our method", although the main text ablates PPR as a core component.
- **MemGAS LLM filter has no ablation.** The "w/o All" row equals the Contriever baseline, so the filter's share of the F1 gain is unknown. This is flagged on the paper and concept pages.
- **The GAM appendix says A-mem, Mem0 and MemoryOS used wrong LoCoMo category labels.** This matches the label confusion already recorded on the A-MEM and Mem0 pages. The GAM page mentions it, but I did not edit the A-MEM or Mem0 pages (batch 1 era, under review).
- **RF-Mem α claim in the video.** "Moderate α is more stable" holds for PersonaBench R@5 but not for LongMemEval-M, where R@5 falls and R@50 rises with α. It is recorded as a deviation, cited as 论文附录 D.2/D.4 in plain text, because appendix sections are not in anchors.md.
- **Appendix references.** Appendix sections (A–H) are not numbered in anchors.md, so pages cite them in plain text ("附录 B", "附录 H") outside the anchor grammar rather than inventing § numbers. Figures and tables that live in appendices (Fig. 6, Tab. 5, Tab. 7, Tab. 14, Tab. 17) are cited normally.
- **YAML.** No relation note contains an ASCII comma. The GAM note uses "/" between tool names.
- Lint: 0 errors. The 24 warnings are all `sources/` directories for batches 3–6 that no page points to yet. Private build ok, budgets ok.
