# From Single to Multi-Granularity: Toward Long-Term Memory Association and Selection of Conversational Agents

## §1 Introduction
## §2 Methodology
## §2.1 Preliminary
## §2.2 Multi-Granularity Association Construction
## §2.3 Multi-Granularity Router
## §2.4 Memory Retrieval and Filter
## §3 Experiments
## §3.1 Experimental Settings
## §3.2 Overall Results
## §3.3 Ablation Study
## §3.4 Detailed Comparison Analysis
## §4 Related Work
## §5 Conclusion
- Fig. 1 — An example of the multi-session query.
- Fig. 2 — Overall Framework.
- Fig. 3 — Comparison of F1 Across Different Query Types in LongMemEval-s.
- Fig. 4 — Comparison on Different Top-K Retrieval.
- Fig. 5 — Comparing the F1 and RougeL socre of different query types on LoCoMo and LongMemEval-s datasets.
- Fig. 6 — Hyperparameters Analysis on LoCoMo dataset.
- Fig. 7 — Error Analysis.
- Fig. 8 — Prompt for Multi-granularity Information Generation.
- Fig. 9 — Prompt for Multi-granularity Information Filter.
- Fig. 10 — Prompt for QA, which follows Lu et al. (2023) ; Pan et al. (2025)
- Fig. 11 — Prompt for GPT4o-as-Judge (Single), which follows Wu et al. (2025a) ; Zheng et al. (2023)
- Fig. 12 — Three representative queries with multi-turn or temporal reasoning, comparing the performance of various methods.
- Fig. 13 — An example of generating multi-granularity information using gpt-4o-mini.
- Fig. 14 — An example of generating multi-granularity information using gpt-4o-mini.
- Fig. 15 — An example of multi-granularity information filtering for retrieved conversations.
- Fig. 16 — An example of multi-granularity information filtering for retrieved conversations.
- Tab. 1 — QA Performance.
- Tab. 2 — Retrieval Performance. All methods are based on Contriever as the retriever, except for MPNet.
- Tab. 3 — Ablation Study on LongMemeval-s for Gaussian Mixture Model (GMM), Personalized PageRank (PPR), Granularity Router and
- Tab. 4 — Dataset statistics. The term ‘Avg.’ (e.g., Avg.
- Tab. 5 — QA performance of Single-Granularity and Multi-Granularity.
- Tab. 6 — Retrieval Performance of Single-Granularity and Multi-Granularity.
- Tab. 7 — Comparison of retrieval performance (Recall@3) across query types and granularities, showcasing the effectiveness of
- Tab. 8 — Comparing the total input and output token consumption of baselines on the LongMemEval-s dataset.
- Tab. 9 — Extra Memory (Total Tokens and RAM) Cost on LongMemEval-s datasets.
- Tab. 10 — Comparison of Methods at Same Token Cost.
- Tab. 11 — Retrieval Performance based on different retriever on LoCoMo.
- Tab. 12 — QA performance comparison of different models across various base generators (GPT4o-Mini, Qwen-3 8B, and Qwen-3 1.
- §1¶4: "This single-scale paradigm fails to model cross-granular interactions between memory units, resulting in retrieving only partial useful information."
- §1¶5: "When new memory is updated, a Gaussian Mixture Model is employed to cluster historical memories into an accept set (relevant) and a reject set (irrelevant)."
- §2.2¶3: "This process mimics human-like memory consolidation by selectively reinforcing contextually related memories."
- §2.3¶3: "This formulation ensures that granularities with lower entropy (indicating higher certainty) are assigned greater weights."
- §2.4¶1: "This propagates relevance signals through the graph structure, emphasizing memories that are both directly relevant to the query and densely connected to other high-value memories."
- §2.4¶2: "To minimize noise and eliminate redundancy in the retrieved multi-granularity memories, we employ an LLM-based filtering mechanism."
- §3.1¶3: "A consistent top-3 session retrieval setting is applied across all models for fair comparison"
- §3.2¶2: "we keep average tokens and latency close to lightweight retrievers and below HippoRAG2 and A-Mem"
- §3.3¶1: "Notably, the combined absence of all components leads to the most significant drop, with the F1 score plummeting from 20.38 to 13.78, and Recall@3 decreasing from 78.51 to 71.06."
- §3.4¶3: "performance declines at higher Top-K levels, suggesting that the longer context introduces noise"
