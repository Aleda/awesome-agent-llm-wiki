# Diachronic Hypergraphs for Orchestrated Multi-Agent Multimodal Memory Curation

## §1 Introduction
## §2 Related Work
## §3 Preliminaries
## §4 Methodology
## §4.1 System Architecture
## §4.2 Temporal Hypergraph Memory Model
## §4.3 Write Pipeline: Ingestion and Decision
## §4.4 Read Pipeline: Role-Aware Retrieval
## §4.5 Maintenance: Lifecycle and Self Evolution
## §4.6 Orchestrated Execution
## §5 Experiments
## §5.1 Experimental Setup
## §5.2 RQ1: Results with Model Matched Memory
## §5.3 RQ2: Cross LLM Robustness
## §5.4 RQ3: Diachronic Agent Dynamics
## §5.5 RQ4: Component Ablation
## §5.6 RQ5: Plug in Memory Layer Performance
## §5.7 RQ6: System Level Performance
## §6 Conclusion
- Fig. 1 — Challenges of existing MAS memory databases.
- Fig. 2 — Temporal memory construction and role aware retrieval in MAGE.
- Fig. 3 — Layered architecture of MAGE.
- Fig. 4 — MAGE plugged into 8 MAS frameworks: F1 and EM of the pure MAS baseline (blue) versus +MAGE (red).
- Fig. 5 — Diachronic probes:
- Fig. 6 — System performance. (a) CRUD and query latency; D-I and T-I denote document and trace insertion.
- Tab. 1 — Main results for RQ1 and RQ2 across GPT-4.1-mini, Claude-4.5-Sonnet, and Qwen2.5-VL-32B-Instruct backends.
- Tab. 2 — Component ablation on GPT-4.1-mini. Variants:
- Tab. 3 — MAS pluggability results on GPT-4.1-mini.
- Tab. 4 — Implementation map of the released MAGE codebase.
- Tab. 5 — Mechanism-level explanation for the observed +MAGE improvement.
- Tab. 6 — Randomly sampled MAGE cases, part 1.
- Tab. 7 — Randomly sampled MAGE cases, part 2.
- Tab. 8 — Additional sampled MAGE cases, part 3.
- Tab. 9 — Additional sampled MAGE cases, part 4.
- Tab. 10 — Cross-LLM robustness:
- Tab. 11 — Matched representation control on GPT-4.1-mini (F1). Full uses first-class hyperedges; Proj.
- Tab. 12 — Diachronic probes (GPT-4.1-mini). Higher is better except for stale rate.
- §1¶3: "Binary edges fragment their shared context and obscure which participants, actions, and evidence jointly produced a decision"
- §3¶3: "We therefore keep hyperedges as first class storage units."
- §3¶4: "separating transaction time (when the system believed x) from valid time (when x holds in the world)"
- §4.2¶2: "ErrCorr links an error to corrective actions"
- §4.3¶2: "The decision is made by an LLM judge or a deterministic heuristic"
- §4.3¶3: "supporting point-in-time reads"
- §4.4¶3: "which prevents leakage across role boundaries"
- §4.5¶2: "Thus frequently reused memories decay more slowly, while one-off memories become GC candidates earlier."
- §4.6¶3: "After termination, the full trajectory is ingested through"
- §5.1¶4: "Datasets whose source documents are indexed in the shared memory graph are reported as IND, and the remaining held out datasets as OOD."
- §5.2¶1: "MAGE leads all 12 GPT-4.1-mini datasets, with macro F1 of 66.93 and EM of 51.13, versus 63.57 F1 for the strongest non MAGE baseline per dataset"
- §5.4¶1: "MAGE reaches 91.2% correction propagation, 19.4 points above the strongest baseline"
- §5.5¶1: "clique projection lowers macro F1 from 66.93 to 65.72"
- §5.6¶1: "Table 3 and Figure 4 show gains across all eight frameworks, averaging 4.70 macro F1 and 3.19 macro EM."
- §5.7¶1: "5.25 ms for document insertion, 6.88 ms for trace insertion"
