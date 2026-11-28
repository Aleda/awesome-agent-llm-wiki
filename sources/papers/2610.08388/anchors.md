# Foresight-over-Graph: Reasoning Beyond Local Horizons for Knowledge Base Question Answering

## §1 Introduction
## §2 Preliminaries
## §3 Method
## §3.1 Foresight Subgraph Expansion
## §3.2 Foresight Feedback Propagation
## §3.3 Memory Subgraph Management
## §3.4 Complexity Analysis
## §4 Experiments
## §4.1 Experimental Settings
## §4.2 Main Results
## §4.3 Ablation Study
## §4.4 Efficiency Analysis
## §4.5 Knowledge Retrieval Capacity
## §4.6 Case study
## §5 Related Work
## §6 Conclusion & Limitation
- Fig. 1 — Limitations of short-sighted hop-by-hop KG traversal and the intuition behind FoG.
- Fig. 2 — The overview of our proposed FoG.
- Fig. 3 — Degree distribution of Freebase entities referenced in CWQ and WebQSP.
- Fig. 4 — Performance comparison of different sub-question LLMs.
- Fig. 5 — Effect of \tau_{p} on knowledge retrieval capacity (CWQ and WebQSP).
- Fig. 6 — Error distribution of existing graph-guided reasoning failures.
- Fig. 7 — The prompt template of question decomposition prompt.
- Fig. 8 — The prompt template of memory subgraph management.
- Fig. 9 — Case study 1: failure modes of existing methods.
- Fig. 10 — Case study 2: workflow of our method FoG.
- Tab. 1 — Overall results on WebQSP and CWQ.
- Tab. 2 — Ablation results on WebQSP and CWQ.
- Tab. 3 — Comparison between standard GNN propagation and FFP.
- Tab. 4 — Efficiency comparison on WebQSP and CWQ: average LLM calls and token usage per question.
