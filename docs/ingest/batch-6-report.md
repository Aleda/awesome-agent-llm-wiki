# Batch 6 report: rag, clinical / multi-round

Branch `content/agent-deep-research`. Two videos: MA-RAG (BV1yM3b6SEx8) and ExpRAG (BV1vuY36rED6). Each video page `explains` its paper page. Both papers attach to the `rag` topic from batch 5. This is the last batch; the Phase 1 summary is at the end of `docs/ingest/2026-11-agent-deep-research.md`.

## Step 0: batch 3 review fixes (separate commit)

- `wiki/concepts/learned-memory-update.md`: the 定义 paragraph now says MemCoE §2's "RL for Memory" paragraph gives RMM, MemAgent, MEM1 and MemGen as examples. Checked against `.cache/papers/2605.00702/paper.md`: Mem-α appears only as an experimental baseline (Tab. 1, §5.1–§5.2, appendix tables and case studies) and in the bibliography; Memory-R1 appears only in the bibliography. The 设计空间 lead-in now says MemCoE *describes* MemAgent and *reproduces* MemAgent and Mem-α.
- `wiki/papers/202605-memcoe.md`: both places that use Tab. 3 (the third 新认知 bullet and the 效果 row) say the dataset is inferred as PersonaMem 32K, because RAG and A-Mem score 48.67 and 48.26 in the Qwen2.5-7B column, the same as their PersonaMem 32K values in Tab. 1.
- Lint 0 errors, private build ok. Commit `content: fix review findings from batch 3`.

## Pages

Created (6):
- Papers (2): `wiki/papers/202602-ma-rag.md`, `wiki/papers/202503-exprag.md`
- Videos (2): `wiki/videos/20260730-agent-deep-research-ma-rag.md`, `wiki/videos/20260911-agent-deep-research-exprag.md`
- Concepts (2): `conflict-guided-retrieval` (emerging), `case-based-experience-retrieval` (emerging)

Updated (9 wiki pages, 2 anchors files):
- Concepts: `iterative-retrieval` (two design-space rows for MA-RAG and FLARE/TC-RAG, one 共识与分歧 bullet, one sentence on cross-round state), `confidence-adaptive-retrieval` (one contrast row), `retrieval-generation-augmentation`, `retrieval-reranking`, `long-context-position-bias` (one 共识与分歧 bullet each).
- Topic `rag`: 概念地图 gains `conflict-guided-retrieval` under 「一次查不全时」 and a new subsection 「检索什么样的知识」 for `case-based-experience-retrieval`; 关键争论 gains a bullet on which signal shows missing knowledge, and the 「多给证据还是精选证据」 bullet gains ExpRAG's top-k result.
- `glossary.md` +8: DischargeQA, FLARE, MedCPT, MedXpertQA, MIMIC-IV, ModernBERT, Self-Consistency, TC-RAG (alphabetical).
- `index.md`, `log.md`, progress and Phase 1 summary in `docs/ingest/2026-11-agent-deep-research.md`.
- `sources/papers/2603.03292/anchors.md` +25 quotes; `sources/papers/2503.17933/anchors.md` +30 quotes. Append only; every quote checked verbatim against `.cache/` before appending.
- Entity pages: none created. MA-RAG uses `huawei`; ExpRAG uses `uw` and `microsoft`. All three already existed.

## Concepts: created vs reused

| Concept | Decision | Why |
|---|---|---|
| conflict-guided-retrieval | new (MA-RAG `proposes`); `part-of` iterative-retrieval; `alternative-to` confidence-adaptive-retrieval | The paper names the mechanism (semantic conflict among candidates as the retrieval signal) and says what it solves (token-level signals are a poor proxy, §1¶2). It is not just `iterative-retrieval`: the signal decides both whether to continue and what to query, and it has its own design space (FLARE, similarity entropy, MedRGAG's gap check, self-consistency). |
| Phase 0's "disagreement-triggered retrieval (MA-RAG + MedRGAG)" | not one page | MedRGAG reads its retrieved documents, names the missing knowledge points and then *generates*; it never retrieves again. MA-RAG finds gaps from disagreement between sampled answers and retrieves again. MedRGAG stays on `retrieval-generation-augmentation`; the two pages cross-link. |
| case-based-experience-retrieval | new (ExpRAG `proposes`) | The paper names the idea (experience retrieval from similar patients) and the problem (general medical facts do not answer patient-specific decisions, §1¶2). Not `memory-notes`: that is the agent's own distilled experience, while here the corpus is other patients' records, external and pre-existing, so it belongs to `rag`. Not `retrieval-reranking`: ExpRAG's "ranker" filters patients before text retrieval and does not re-score retrieved passages. |
| iterative-retrieval | reused (MA-RAG `supports`) | Second-round gain of 4.0 points and saturation after T=4 (§4.3¶2), plus the finding that FLARE and TC-RAG multi-round retrieval barely helps (§4.1¶4). |
| retrieval-reranking | reused (MA-RAG `applies`) | BM25 + MedCPT reranking for all RAG methods (§4¶4); not a contribution. |
| long-context-position-bias | reused (MA-RAG `applies`) | The ranking agent is justified by lost-in-the-middle (§3.4¶1). The concept page notes that the ablation changes both order and the scores written into the prompt, so the 1.6 points are not a pure position effect. |

## Relation choices that were judgement calls

- **ExpRAG has a single relation.** I first wrote `challenges retrieval-reranking` (EHR ranking beats text-embedding ranking) and then removed it, because the thing ExpRAG beats is a patient-level pre-filter, not post-retrieval reranking. The comparison lives in the new concept's design space instead.
- **MA-RAG `applies` long-context-position-bias**, not `supports`: it cites the effect as motivation and measures nothing about position.
- **No `responds` edges.** Neither paper cites MedRGAG, XRAG or each other. Comparisons are 本库判断 in page bodies.
- **conflict-guided-retrieval is `part-of` iterative-retrieval** (concept → concept), following the CLAUDE.md rule that a concept can sit under a parent concept.

## Attribution and venue

- **MA-RAG: arXiv.** The video says ICML 2026. v3 (2026-06-08) and the arXiv comment ("27 pages, 8 figures, 18 tables") name no venue. The text has an Impact Statement section, which the ICML template requires, but that does not show acceptance. Orgs from the byline: Nanjing University (lead), Huawei Noah's Ark Lab (`entity: huawei`), CUHK, ANU. The video title's "华为" is a partner, not the lead; the speaker says so at [00:00:00].
- **ExpRAG: ACL 2026.** The ACL Anthology page (2026.acl-long.1073; Proceedings of ACL 2026 Vol. 1, pp. 23406–23430, DOI 10.18653/v1/2026.acl-long.1073) confirms it. `.cache/` holds arXiv v2 (2025-05), which has no venue. The ACL PDF's byline adds Yifei Shen, University of Washington and Microsoft, so `by` follows the ACL version. `pages: 25` is the ACL PDF length. `date` stays the arXiv v1 date (2025-03-23), the same convention as the other papers.
- **Anchors vs the ACL version.** All anchors point at arXiv v2 (the cached full text). Content that exists only in the ACL version (9 models, MedCPT row in Tab. 3, the single-cohort limitation, the failure analysis with 23% / 47% / 15%) is written as plain text outside full-width parentheses, labelled "正式版", and not registered in `anchors.md`. I read it from the Anthology PDF (fetched to `/tmp`, not committed).

## Numbers in 效果 tables (all with anchors)

- MA-RAG: Tab. 1 (average 55.4 backbone, 58.7 Multi-Refine, 58.2 MDAgents, 56.9 TC-RAG, 56.1 FLARE vs 62.2 ext / 61.0 int; MedXpertQA 16.1 / 18.0 vs 22.2), Tab. 2 (55.4 → 58.7 → 60.6 → 62.2), Tab. 4 (32B: 64.7 → 67.3 → 69.1 → 70.2), Tab. 3 (T=1/2/4/8: 57.5 / 61.5 / 62.1 / 62.2; N=2/4/8: 58.5 / 60.0 / 62.2), Tab. 14 (Multi-Refine + evaluator 56.5 / 20.4 vs 59.1 / 22.2), Tab. 13 (Recall@1 58.5, Recall@2 63.0), Tab. 12 (Oracle 69.6), Tab. 5 (13.7 docs, 12,762 tokens, 70.7 s; TC-RAG 11.5 / 1,260 / 44.5 s; MDAgents 146.2 s), Tab. 16 (22.0±0.6 vs 18.5±1.1, 18.2±1.0).
- ExpRAG (arXiv v2 tables): Tab. 2 (GPT-4o 21.33 / 9.68 / 0.638 vs 9.86 / 3.65 / 0.486 direct and 8.26 / 4.95 / 0.601 text; GPT-3.5 79.5 / 18.81 / 1.80; Qwen3-30B-A3B 17.43 / 1.35 vs 18.12 / 2.25), Tab. 3 (diagnosis F1 0.504 vs 0.405 / 0.476 / 0.492; medication F1 0.371 vs 0.317 / 0.316 / 0.330), Tab. 4 (0.669 / 0.648 vs 0.640 / 0.623), Tab. 5 (10.91 / 18.18 vs 18.81), Tab. 6 (80.00 / 79.50 / 82.25), Tab. 7 (79.5 vs 68.0 / 69.0 / 74.5).

## Things I was unsure of or found

- **ExpRAG's "5.2% average relative improvement" does not reproduce.** From v2 Tab. 2 (5 models × 5 metrics vs the bge text ranker): mean of per-metric relative gains about 17%, median about 4%, mean over instruction accuracy and the two F1s about 5.0%. ExpRAG is higher on 17 of 25 cells. From the ACL Tab. 2 (9 models): about 16%, 6% and 5.7%, higher on 37 of 45 with 1 tie. None gives 5.2%. Recorded as 本库判断 on the paper page.
- **The ACL version's Tab. 3 contradicts its own "outperforms all text-based variants in terms of all the metrics":** MedCPT has diagnosis F1 0.508 vs ExpRAG 0.504, and paraphrase-L3 ties on diagnosis accuracy (18.81). The speaker repeats the claim at [00:07:24]; recorded as a deviation.
- **ExpRAG v2 weighting text contradicts its table.** v2 §5.3¶2 says complementary weighting is best in most cases; Tab. 5 shows uniform higher on four of five metrics. The ACL version corrects the sentence to "uniform".
- **MA-RAG internal inconsistencies:** the stop rule is a threshold ε in §3.5¶1 but "all candidates identical" in Algorithm 1, and ε is never given. The document context accumulates per §3.1 but Algorithm 1 resets it each round. Tab. 18's caption says 500 samples, while G.1's text says 100 Medbullets questions.
- **MA-RAG evaluator/test overlap:** the evaluator trains on the official training splits of MedQA, MedMCQA and MedExpQA, and on 4/5 of MedXpertQA split by body system. Only Medbullets, MMLU-Pro and NEJM are unseen by it. Its MedXpertQA numbers use a 490-question split and are not comparable with other papers.
- **MA-RAG video "第六咽弓 … 改对了"** is not in the paper; Appendix G.2 lists only the two wrong candidates and the generated query.
- **Paragraph numbering.** Paragraph numbers come from the arXiv HTML `S<sec>.SS<sub>.p<n>` ids. Text inside an itemize, or after it within the same LaTeX paragraph, is counted with the paragraph before the list (for example, the §4.2¶2 and §5.3¶2 quotes in ExpRAG). One ExpRAG quote was first appended under the wrong key (`§4.1¶2` holding the multi-select scoring sentence, which is really §5.1¶3). anchors.md is append-only, so I appended the correct `§5.1¶3` entry plus a new `§4.1¶2` quote; the later line wins for that key. The wrong line is still in the file but is not cited.
- **Speaker references to episodes not in the library** (hallucination incentives, multi-turn degradation, Clinical Agents, MRA) are plain text without links.
- **YAML.** Relation notes containing commas are quoted. All six new pages were loaded with PyYAML to check relation and `by` keys.
- **Lint:** 0 errors, 2 warnings (the two expired OpenAI predictions from batch 4). Private build ok, budgets ok, `dist-content` removed.
