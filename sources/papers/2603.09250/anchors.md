# Evoking User Memory: Personalizing LLM via Recollection-Familiarity Adaptive Retrieval

## §1 Introduction
## §2 Method: Recollection–Familiarity Memory Retrieval
## §2.1 Familiarity Uncertainty-Driven Retrieval Selection
## §2.2 Familiarity Retrieval
## §2.3 Recollection Retrieval
## §3 Experiments
## §3.1 Experimental Setup
## §3.2 Overall performance in Personalized Generation
## §3.3 Overall performance in Personalized Retrieval
## §3.4 Adaptive Experiment
## §3.4.1 Adaptive to Index Building Method
## §3.4.2 Adaptive to Query Expansion Method
## §3.4.3 Adaptive to Iterative RAG Method
## §4 Related Works
## §5 Conclusion
- Fig. 1 — Comparison between standard familiarity-based retrieval and recollection-based retrieval in user health narratives.
- Fig. 2 — The overall architecture of RF-Mem .
- Fig. 3 — Illustration of adaptive study setup. Offline indexes (e.g.
- Fig. 4 — Illustration of the adaptive study setup. Nearline query expansion (e.g.
- Fig. 5 — Illustration of adaptive study setup. Iterative RAG (e.g.
- Fig. 6 — Mean score \bar{s} and entropy H(p) of the PersonaMem dataset.
- Fig. 7 — Empirical distributions of mean score \bar{s} of the PersonaMem dataset.
- Fig. 8 — Mean score \bar{s} and entropy H(p) of the PersonaBench dataset.
- Fig. 9 — Empirical distributions of mean score \bar{s} of the Personabench dataset.
- Fig. 10 — Mean score \bar{s} and entropy H(p) in the LongMemEval-S dataset.
- Fig. 11 — Empirical distributions of mean score \bar{s} of the LongMemEval-S dataset.
- Fig. 12 — Mean score \bar{s} and entropy H(p) in the LongMemEval-M dataset.
- Fig. 13 — Empirical distributions of mean score \bar{s} of the LongMemEval-M dataset.
- Fig. 14 — Hyperparameter sensitivity study on PersonaBench.
- Fig. 15 — Hyperparameter B and F sensitivity of Recollection retrieval on LongMemEval-S and LongMemEval-M.
- Fig. 16 — Effect of \alpha on short- vs. long-path retrieval performance (Recall@K).
- Fig. 17 — Effect of probe size K on retrieval performance across different corpus scales.
- Fig. 18 — Case study from PersonaMem: comparison between Familiarity and Recollection retrieval where Recollection wins .
- Fig. 19 — Case study from PersonaMem: comparison between Familiarity and Recollection retrieval where Familiarity wins.
- Tab. 1 — Performance comparison over the PersonaMem across different memory corpus sizes.
- Tab. 2 — Performance comparison over the PersonaBench dataset across multiple question types.
- Tab. 3 — Performance comparison over the LongMemEval under small (S) and medium (M) memory versions.
- Tab. 4 — Results by using MemoryBank summary index on PersonaMem (32K corpus).
- Tab. 5 — Results by using HyDE query expansion method on PersonaBench.
- Tab. 6 — Results by using Search-o1 iterative retrieval on PersonaMem (32K corpus).
- Tab. 7 — Dataset Statistics across Different Memory Corpora.
- Tab. 8 — Task Distribution across Different Memory Corpora
- Tab. 9 — Statistics of the PersonaBench dataset across users.
- Tab. 10 — Statistics of the LongMemEval dataset, with different sizes of associated memory corpora.
- Tab. 11 — Performance comparison on different memory corpus sizes.
- Tab. 12 — Training data statistics for the learned gating classifier.
- Tab. 13 — Results of the learned strategy selector on PersonaMem-32k (189 test samples).
- Tab. 14 — Results of the learned strategy selector on PersonaMem-128k (727 test samples).
- Tab. 15 — Retrieval performance comparison under different recollection strategies.
- Tab. 16 — Retrieval performance under full exploration.
- Tab. 17 — Routing statistics and retrieval performance across different embedding models.
- §1¶3: "Importantly, humans regulate these two processes via the familiarity signal: high confidence sustains reliance on familiarity, whereas decreasing familiarity and rising uncertainty prompt the shift to recollection"
- §1¶4: "retrieval strategies remain dominated by embedding-based one-shot top-K search"
- §1¶5: "The process is explicitly bounded by beam width, fanout, and maximum rounds, ensuring controllable computation."
- §2.1¶3: "low entropy, indicating concentrated evidence, selects Familiarity , whereas high entropy, reflecting uncertainty, triggers Recollection"
- §2.3¶4: "uses residual to maintain original query information"
- §3.1¶3: "our comparisons are restricted to retrieval-only methods to ensure fairness: all systems operate on the same memory vectors."
- §3.2¶2: "As the memory grows, Full Context deteriorates sharply, reaching 0.3231 at 128K and becoming out of context at 1M"
- §3.2¶4: "Compared to always-on recollection, RF-Mem improves overall accuracy while reducing latency"
- §3.3¶3: "Familiarity excels on fact-centric queries such as Basic Information and Preference Easy, where direct surface similarity suffices."
- §3.4.1¶1: "RF-Mem does not compete with summarization- or graph-based memory banks, but instead complements them"
- §3.4.1¶2: "it narrows the performance drop under the summary index compared to single-path baselines"
- §4¶3: "Although differing in representation, these methods share a common assumption: retrieval remains static."
- §5¶1: "scales reliably to million-entry corpora"
