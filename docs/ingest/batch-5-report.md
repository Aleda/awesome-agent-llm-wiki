# Batch 5 report: rag (new topic)

Branch `content/agent-deep-research`. Three videos: XRAG (BV1GbGg67Enx), FoG (BV1xcxb6xEDZ) and MedRGAG (BV1QEgx6HEyF). Each video page `explains` its paper page. This batch creates the `rag` topic that batch 6 (MA-RAG, ExpRAG) will attach to.

## Pages

Created (12):
- Topic (1): `wiki/topics/rag.md`, title 「知识检索」, `order: 5` (after continual-learning, 4)
- Papers (3): `wiki/papers/202412-xrag.md`, `202610-fog.md`, `202510-medrgag.md`
- Videos (3): `wiki/videos/20260801-agent-deep-research-xrag.md`, `20261101-…-fog.md`, `20260723-…-medrgag.md`
- Concepts (5): `rag-component-evaluation` (emerging), `retrieval-reranking` (established), `iterative-retrieval` (established), `foresight-graph-retrieval` (emerging), `retrieval-generation-augmentation` (emerging)

Updated (5 wiki pages, 3 anchors files):
- `confidence-adaptive-retrieval`, `agent-maintained-wiki`: `topics` and `relations` gain `rag` (see cross-links below). No body changes.
- `glossary.md`: +6 terms (CWQ, FinanceBench, HyDE, MedQA, Self-RAG, WebQSP), inserted alphabetically.
- `index.md`, `log.md`.
- `sources/papers/2412.15529/anchors.md`: the Phase 0 skeleton had only figures, because the paper uses Roman numerals (III-A …). Appended 17 section headings renumbered as §1–§7 with dotted subsections (III-A → §3.1), 14 table captions (TABLE I–XIV → Tab. 1–14) and 30 quotes. `2610.08388` +17 quotes, `2510.18297` +21 quotes. All appended only, checked with `scripts/lib/anchors.verify_against_fulltext` (0 missing).
- `site/data/graph-positions.json`: changed by the build, committed for layout stability.
- Progress section of `docs/ingest/2026-11-agent-deep-research.md`.

## Topic boundary

`rag` covers retrieval from external, pre-existing knowledge sources: document corpora, encyclopedias, domain corpora, knowledge graphs. `context` covers what is in the current window; `memory` covers the agent's own history across sessions. The topic page says this in 「这个方向在解决什么」.

**Cross-links to rag** (memory concepts that are now also `part-of` rag):
- `confidence-adaptive-retrieval`: adaptive retrieval depth is a general RAG mechanism, even though both of its sources (MemGAS, RF-Mem) apply it to dialogue memory. The topic page says its main page stays under memory.
- `agent-maintained-wiki`: Anthropic's wiki is built over a document corpus (about 350,000 files, §6¶2) to guide search for document QA, which is knowledge retrieval.

Not linked: `multi-granularity-memory`, `just-in-time-memory`, `knowledge-centric-memory` (all about the agent's own interaction history), `memory-stream-reflection`.

## Concepts: created vs reused

| Concept | Decision | Why |
|---|---|---|
| rag-component-evaluation | new (XRAG `proposes`) | XRAG names a fair, per-component comparison and says what it solves (§1¶2). No existing page covers evaluation method. |
| retrieval-reranking | new; XRAG `supports`, MedRGAG `challenges`; established | Both papers test reranking directly. Neither proposes it (it is standard practice), so no `proposes` edge. Not merged into `confidence-adaptive-retrieval`: that page decides how deep to search from similarity scores, reranking re-scores a fixed candidate set. |
| iterative-retrieval | new; XRAG `supports`, FoG `applies`; established | XRAG's iterative orchestrator result and FoG's sub-question loop are both multi-round retrieval. `confidence-adaptive-retrieval` and `just-in-time-memory` appear as design-space rows with links, not merged, because their sources are memory retrieval and their triggers differ. |
| foresight-graph-retrieval | new (FoG `proposes`) | Named mechanism (far-to-near feedback before pruning) with a stated problem (§1¶4). `alternative-to` `lookahead-context-routing`: same idea of looking a few steps ahead before committing, but AgentSwing rolls out with the LLM and FoG propagates scores with a trained module. |
| retrieval-generation-augmentation | new (MedRGAG `extends`) | `extends` rather than `proposes` because the paper names GenRead, GRG and COMBO as earlier retrieval-plus-generation work (§2.3¶1); none are in the library. Same reasoning as ACE `extends` memory-notes. |

## Relation choices that were judgement calls

- **MedRGAG `challenges` retrieval-reranking.** The paper still uses MedCPT reranking in its own retrieval stage (§3.3¶2). The challenge is narrower: when half the candidates are generated, general rerankers favour them (§4.5¶4) and lose to knowledge-coverage selection (Fig. 4). I chose `challenges` because this is a counterexample to XRAG's "reranking is the best-value step" and the concept page records both.
- **FoG `applies` iterative-retrieval, not `extends`.** Its contribution is the foresight scoring; the multi-round loop with sub-questions and a memory subgraph is supporting machinery.
- **No `responds` edges among the three papers.** None cites another. Comparisons are written as 本库判断 in page bodies.
- **FoG's "memory subgraph" is not linked to memory concepts.** It is per-question working state, discarded when the question ends. The paper page says so.

## Attribution and venue

- **XRAG: arXiv.** The video claims ICDE 2026. The v4 HTML (2026-06-29) has no venue line and the arXiv comment is empty; "ICDE" appears only in three reference entries. Orgs from the byline: Zhongguancun Laboratory, Beihang University, Nanyang Technological University, University of Illinois Chicago, all as `name:` (no entity pages exist).
- **FoG: NeurIPS 2026.** arXiv comment "25 pages, 10 figures. Accepted at NeurIPS 2026", and the full text contains the NeurIPS checklist. Orgs Tianjin University, Beijing Jiaotong University.
- **MedRGAG: arXiv.** The video claims the WWW 2026 Best Paper (the only award-winning long paper). v1 (2025-10-21) uses the ACM template with the placeholder "Make sure to enter the correct conference title…", and the arXiv comment is "13 pages, 4 figures". Nothing in the paper states WWW 2026 or an award. Recorded as unverifiable on the video page. Orgs Renmin University of China (Gaoling School of AI), Tencent Jarvis Lab. I did not create a `tencent` entity because no other source uses it yet.

## Numbers in 效果 tables (all with anchors)

- XRAG: Hit@1 from Tab. 4 / Tab. 5 (FinanceBench 23.00 → 35.00 BGE-RRK / 40.00 JINA-RRK; DROP 07.12 → 28.46 / 31.17; HotpotQA 18.29 → 77.03; step-back 16.96, HyDE 17.86). Latency and tokens from Tab. 12 (1641 s / 161k; BGE-RRK 1836 s + 1232 s / 163k; RRFusion 7119 s). Generation ChrF from Tab. 6 / Tab. 8 (21.08 vs 40.63, Llama3.1-8B) and Tab. 11 (26.06, 62.30, 31.20, 23.14, 17.26). Difficulty from Tab. 13 (97.00 vs 70.00) and Fig. 7 (0.28 vs 0.14).
- FoG: Tab. 1 (CWQ Hit 87.44 vs PoG 75.00 / ToG 69.50; CWQ Hit@1 80.21 and 73.45 vs ORT 72.91, KG-Agent 72.20; WebQSP Hit@1 90.17 / 89.66 vs ORT 89.43, EPERM 88.80), Tab. 2 (80.21 → 68.43 / 67.12 / 73.95), Tab. 3 (76.79 vs 80.21), Tab. 4 (CWQ 13.3 / 22.6 / 2.8 calls; 8156.2 / 9669.4 / 4585.1 tokens; WebQSP 9.0 / 2.3 calls, 5517.7 / 2086.2 tokens).
- MedRGAG: Tab. 1 (averages 71.14 / 71.43 / 69.31 and baselines; PubMedQA* Llama 57.80 vs CGAP 58.20), Tab. 3 (75.57; 72.90 / 63.47; 72.27 / 74.00), Fig. 4 (selection strategies, qualitative).

## Things I was unsure of or found

- **XRAG's headline +73.9% is attributed to the wrong reranker.** §5.4¶2 says BGE-RRK, but 23.00 → 35.00 is +52%; JINA-RRK's 40.00 is +73.9%. The "+11.8% latency" counts only the retrieval column; reranking adds a separate 1232 s column (my reading of Tab. 12's header order), so retrieval plus reranking is about 1.9 times the baseline. Recorded on the paper, video and reranking concept pages as 本库判断. Please check the column reading.
- **FoG's "16.58% Hit@1" is a Hit figure.** By Tab. 1, 87.44 / 75.00 (CWQ Hit vs PoG) gives +16.58% and 91.63 / 90.70 (WebQSP Hit vs GNN-RAG) gives +1.02%, both truncated. The abstract says Hit, which matches. CWQ Hit@1 is about +10% over ORT.
- **FoG Tab. 4 CWQ total doesn't add up.** Input 3461.7 + output 295.4 = 3757.1, but the total says 4585.1; every other row adds up. The video's "about 44% fewer tokens" uses 4585.1; using the sum gives about 54%.
- **FoG's LLM-flexibility text lists LLaMA-7B** (§4.3¶2), but Tab. 1 shows GPT-4o-mini, GPT-4 and GPT-4o only.
- **XRAG section numbering.** I mapped Roman numerals to `§n.m` (III-C → §3.3, V-D → §5.4, VI → §6). Paragraph numbers inside §6 count the Q1–Q5 discussion paragraphs in order. FoG and MedRGAG paragraph numbers were counted per subsection from the cached text; FoG §4.1¶4 is the implementation-details paragraph.
- **MedRGAG cost.** Per question about 7 auxiliary LLM calls (5 summaries, 1 gap check, 1 selection) plus 5 generations; the paper reports no latency or token cost.
- **MedRGAG video "two gaps" in the NF2 case.** The paper's case table lists documents, not the identified gaps; the speaker inferred the gaps from the generated documents. Noted as a deviation.
- **Speaker references to episodes not in the library** (GraphRAG-Bench, HyperGraphRAG, Graph of States, and two MedRGAG-adjacent episodes) are recorded as plain text without links.
- **YAML.** Every relation note with a comma is quoted. All new and edited pages were loaded with PyYAML to confirm relation keys.
- **Lint:** 0 errors, 6 warnings (4 unpointed `sources/` dirs for batch 6, 2 expired OpenAI predictions from batch 4). Private build ok (189 pages), budgets ok, `dist-content` removed.
