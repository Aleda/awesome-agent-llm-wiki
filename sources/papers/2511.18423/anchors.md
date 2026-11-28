# General Agentic Memory Via Deep Research

## §1 Introduction
## §2 Methodology
## §2.1 Definition
## §2.2 General Agentic Memory
## §2.2.1 Memorizer
## §2.2.2 Researcher
## §2.2.3 Optimization
## §3 Experiment
## §3.1 Experiment Setting
## §3.2 Main Results: Overall Effectiveness
## §3.3 Model’s Impact
## §3.4 Increasing Test-Time Computation
## §3.5 Detailed Factors’ Analysis
## §3.6 Efficiency
## §4 Conclusion
- Fig. 1 — Overview of GAM.
- Fig. 2 — Impact of increasing test-time computation in reflection (top) and retrieval (bottom).
- Tab. 1 — Results from GAM and baselines (memory-free and memory-based) on LoCoMo, HotpotQA, RULER, and NarrativeQA.
- Tab. 2 — Model’s impact on memorizer (left) and researcher (right), reflected by GAM’s performance.
- Tab. 3 — Ablation study of detailed factors.
- Tab. 4 — Performance across different output formats.
- Tab. 5 — Efficiency analysis on HotpotQA
- §1¶4: "Memorization is a form of data compression; thus, it is inevitably subject to information loss"
- §1¶5: "We argue that lossless memory can only be realized via searching over a database of the complete history, where the pre-computed memory is introduced to support such a search process."
- §2.1¶2: "which is of the minimum size while optimizing the task completion performance"
- §2.2.1¶2: "The header is then used to decorate the session, forming a new page that is subsequently added to the page-store"
- §2.2.2¶1: "an embedding model for vector search, a BM25 retriever for keyword-based search, and an ID-based retriever for direct page exploration"
- §2.2.3¶1: "the memorizer and the researcher are learned via reinforcement, while the client is excluded from the learning process"
- §3.1¶4: "where the final score is reported as the maximum over all chunks"
- §3.1¶5: "we set the maximum reflection depth to 3 and the maximum number of retrieved pages to 5"
- §3.2¶3: "despite that it has adopted LLMs with a 128K context window, long enough to fully cover the input context in LoCoMo, HotpotQA-56K, and NarrativeQA"
- §3.2¶4: "However, it performs badly in HotpotQA, RULER multi-hop tracing, and RULER aggregation tasks, where relevant information is unobvious."
- §3.3¶1: "the research module is considerably more sensitive to the LLM’s scale than the memorization module"
- §3.4¶1: "However, the marginal gains gradually diminish, as many tasks do not require deep multi-step reasoning."
- §3.5¶2: "Using the memory module alone results in even worse performance, indicating that the pre-computed memory is prone to severe information loss."
- §3.6¶1: "GAM incurs a time cost comparable to Mem0 and MemoryOS, and is substantially faster than A-mem."
