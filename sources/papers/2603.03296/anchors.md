# PlugMem: A Task-Agnostic Plugin Memory Module for LLM Agents

## §1 Introduction
## §2 Related Work
## §3 Methodology
## §3.1 Structuring Module
## §3.1.1 Standardize
## §3.1.2 Extract Knowledge
## §3.2 Retrieval Module
## §3.3 Reasoning Module
## §3.4 Summary and Supported Operations
## §4 Experiments
## §4.1 Evaluation Framework
## §4.2 Common Experimental Setup
## §4.3 RQ1: Does PlugMem Improve Performance and Memory Efficiency Across Tasks?
## §4.4 RQ2: What Is the Role of Each Component in PlugMem ?
## §4.5 RQ3: Knowledge Transfer and Memory Reuse
## §4.6 Discussion: Why Can a Task-Agnostic Memory Outperform Task-Specific Designs?
## §5 Conclusions
- Fig. 2 — PlugMem organizes raw memory and outputs refined memory tokens to help the base agent’s decision-making.
- Fig. 3 — The structuring module in PlugMem transforms heterogeneous memory into a formalized knowledge-dense memory graph.
- Fig. 4 — PlugMem ’s knowledge-centric memory graph design and the standard graph operations it supports.
- Fig. 5 — Utility–cost analysis across benchmarks.
- Tab. 1 — Comparison of representative agentic memory systems.
- Tab. 2 — Mapping Memory Properties to Graph Architecture.
- Tab. 3 — Results on LongMemEval. \text{\#Tok}_{\text{Avg.}} is the average length of memory tokens.
- Tab. 4 — Results on HotpotQA. EM means Exact Match. * denotes results taken from previous work.
- Tab. 5 — Results on WebArena. SR means Success Rate. Each site-domain is split into (online/offline) sets.
- Tab. 6 — Ablation study on LongMemEval.
- Tab. 7 — Ablation study on HotpotQA.
- Tab. 8 — Ablation Study on WebArena.
- Tab. 9 — Example 1 of retrieval trace showing hierarchical retrieval for episodic memory.
- Tab. 10 — Example 1 of retrieval trace showing bridge-entity discovery and evidence compression.
- Tab. 11 — Example 2 of retrieval trace showing bridge-entity discovery and evidence compression.
- Tab. 12 — Example 1 of PlugMem assisting WebArena agent.
- Tab. 13 — Layered Memory System Construction via Standardized Formalization. PlugMem adopts a layered memory graph:
- Tab. 14 — Multi-hop retrieval control flow (pseudo-code style).
- Tab. 15 — Subset Performance on LongMemEval. (S-S-U: single-session-user, S-S-A: single-session-assistant, S-S-P:
- Tab. 16 — Token Cost Statistics on LongMemEval. (k̃ tokens per sample)
- Tab. 17 — Token Cost Statistics on HotpotQA. (k̃ tokens)
- Tab. 18 — Token Cost Statistics on WebArena. (k̃ tokens per sample)
- Tab. 19 — Task Adaptation on the multi-session subset of LongMemEval.
- Tab. 20 — Example of PlugMem with manual instructions.
