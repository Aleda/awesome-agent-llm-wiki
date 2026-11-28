# RE-TRAC: REcursive TRAjectory Compression for Deep Search Agents

## §1 Introduction
## §2 Related Work
## §2.1 Deep Research Agents
## §2.2 Agentic Context Management
## §2.3 Test-Time Scaling
## §3 Motivation
## §4 Method: Re-TRAC Framework
## §4.1 Trajectory Compression as a Structured State Representation
## §4.2 Recursive Execution with Structured State Representation
## §4.3 Application to Frontier Models
## §4.4 Training Small Models for Re-TRAC
## §5 Experiments
## §5.1 Main Results
## §5.2 Re-TRAC As a Test-Time Scaling Method
## §5.3 Ablations
## §6 Conclusion
- Fig. 1 — Comparison of RE-TRAC with state-of-the-art agentic models.
- Fig. 2 — Performance of Pass@8 serves as the theoretical upper bound of the models.
- Fig. 3 — ReAct versus RE-TRAC framework.
- Fig. 4 — A comparative overview of the independent ReAct Pass@N (top) and our proposed RE-TRAC framework (bottom).
- Fig. 5 — Relationship between model accuracy and used tokens/tools with different TTS methods. Evaluated on BrowseComp300.
- Fig. 6 — Prompt for classifying trajectory failure modes in incomplete branch exploration analysis.
- Fig. 7 — Prompt for the visit tool to extract and summarize goal-relevant information from webpage content.
- Fig. 8 — Prompt for answer verification using o4-mini, following the BrowseComp evaluation protocol.
- Fig. 9 — Re-TRAC State Representation Prompt (base version without audit facets) used for smaller and SFT models.
- Fig. 10 — Re-TRAC State Representation Prompt (full version with audit facets) used for frontier LLMs.
- Fig. 11 — Re-TRAC Continuation Prompt prepended to subsequent rounds to guide cross-trajectory knowledge consolidation.
- Tab. 1 — Ratio of trajectories containing incomplete branches among all failed trajectories. Evaluated on BrowseComp ( Wei et al.
- Tab. 2 — Evaluation on deep research benchmarks. Here we evaluate on the BrowseComp full set.
- Tab. 3 — Performance of different test-time scaling methods on BrowseComp300.
- Tab. 4 — Performance of our model before and after SFT.
- Tab. 5 — Performance of o3 on BrowseComp300 with and without the prompt instructing the model to freely use the summary.
- Tab. 6 — Effect of Summarizer on the final performance. Evaluated on BrowseComp300 with 8 rounds.
- Tab. 7 — Hyper-parameters for Supervised Fine-Tuning
- Tab. 8 — Model-specific inference hyper-parameters for evaluation.
- Tab. 9 — Round-by-round evaluation results for o4-mini on BrowseComp300.
- Tab. 10 — Round-by-round evaluation results for o3 on BrowseComp300.
- Tab. 11 — Round-by-round evaluation results for GPT-5 on BrowseComp300.
- Tab. 12 — Round-by-round evaluation results for DeepSeek-V3.2 on BrowseComp300.
- Tab. 13 — Round-by-round evaluation results for GLM-4.7 on BrowseComp300.
