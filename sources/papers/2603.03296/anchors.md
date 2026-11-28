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
- §1¶2: "Memories that are truly useful for decision-making are typically condensed and abstract forms of knowledge, whereas raw memories are verbose, episodic, and dominated by low-level information."
- §1¶5: "our memory graph operates on knowledge units (i.e., propositions and prescriptions) which form the fundamental units of memory access and manipulation"
- §3.1¶2: "episodic memory captures concrete interaction traces and serves primarily as verifiable evidence rather than directly actionable knowledge"
- §3.1.1¶2: "we explicitly formalize episodic memory at the step level by mapping each interaction into a structured tuple"
- §3.1.2¶2: "the module uses an LLM to extract a set of atomic propositions that describe salient facts implied by the interaction"
- §3.1.2¶3: "the prescription specifies an environment-agnostic action workflow that captures the key steps and cause-effect patterns required for successful execution"
- §3.2¶3: "Only low-level nodes are retained as candidates, while high-level nodes serve exclusively as intermediate traversal signals."
- §3.3¶1: "distilling the shared signal across messages into a single actionable summary"
- §3.4¶1: "The benchmark evaluations in the main paper primarily evaluate the create and retrieve operations."
- §4.1¶1: "We define the Decision Information Gain as point-wise mutual information"
- §4.4¶1: "Overall, retrieval determines whether memory helps, structuring determines what can be retrieved, and reasoning determines how efficiently retrieved memory can be used."
- §4.5¶3: "We then augment the memory module with a small number of high-quality human demonstrations"
- §4.6¶2: "task-specific memory approaches and heuristics can be naturally layered on top of PlugMem , rather than viewed as alternatives to it"
