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
- §1¶3: "This makes it intractable to expand all outgoing relations at each hop, because deep multi-hop reasoning leads to an explosion of candidate nodes."
- §1¶4: "in the early stages of search, many relations cannot be distinguished with foresight as to whether they lie on the answer path, which may cause truly answer-relevant relations to be pruned away"
- §1¶5: "hop-wise greedy/beam pruning is myopic , lacking foresight into distant evidence and leading to irreversible loss of answer-critical triples"
- §3.2¶1: "inject signals from the compressed future search space into early decisions"
- §3.3¶2: "Only this highly relevant graph context \mathcal{G}^{\mathrm{pot}} is exposed to the LLM for high-level reasoning"
- §3.3¶3: "simultaneously outputs three structured components for memory update, tentative answering, and continued exploration"
- §3.3¶4: "is merely temporarily hidden from the LLM rather than permanently deleted"
- §4.1¶4: "For foresight subgraph expansion, we set the hop budget to L{=}3 for all experiments."
- §4.2¶1: "It achieves relative Hit@1 improvements of 1.02% on WebQSP and 16.58% on CWQ over the strongest baselines"
- §4.3¶2: "Specifically, we consider three LLMs: LLaMA-7B, GPT-4o-mini and GPT-4."
- §4.3¶3: "Unlike undirected GNN propagation, which can blur the distinction between relevant triples and distractors"
- §4.3¶4: "stronger sub-question LLMs generally improve performance on both WebQSP and CWQ"
- §4.4¶1: "FoG shifts multi-hop expansion and edge filtering to the graph side and uses the LLM only for high-level updates on a compressed potential subgraph together with the memory subgraph"
- §4.5¶1: "However, retrieving the complete evidence set in a single round is harder"
- §5¶1: "locally ambiguous but globally necessary triples may still be pruned before their downstream value becomes visible"
- §5¶3: "It therefore evaluates early triples by their downstream utility rather than only by their immediate relevance."
- §6¶2: "further validation on more diverse and domain-specific knowledge graphs, such as medical or legal QA, would strengthen its generalizability"
