# TokenPilot: Cache-Efficient Context Management for LLM Agents

## §1 Introduction
## §2 Background
## §3 TokenPilot
## §3.1 Overall
## §3.2 Global Ingestion-Aware Compaction
## §3.3 Local Lifecycle-Aware Eviction
## §4 Experiments
## §4.1 Experimental Setup
## §4.2 Overall Performance
## §4.3 Ablation Study
## §4.4 Analysis of Ingestion-Aware Compaction
## §4.5 Analysis of Lifecycle-Aware Eviction
## §5 Related Work
## §6 Conclusion
- Fig. 1 — Comparison of cache alignment behaviors.
- Fig. 2 — The system architecture of TokenPilot, featuring Ingestion-Aware Compaction at the global framework harness level and
- Fig. 3 — Per-call context token volume across a continuous Meeting Analysis session.
- Fig. 4 — Per-Task Cache Hit Rate on PinchBench and Claw-Eval.
- Fig. 5 — Per-Task Character Savings from Reduction Passes.
- Fig. 6 — Average per-task Cache Miss, Cache Hit, Context Window, and Equal Input tokens, alongside Cache Hit Rate, across turn
- Fig. 7 — Tool call patterns across a four-task session on transcript.
- Fig. 8 — System prompt template for TokenPilot’s Primary Estimator, featuring joint tracking of completion evidence and explicit
- Fig. 9 — System prompt template for the Estimator without Residual Utility Estimation, configured to strip out the caching
- Tab. 1 — Performance and resource consumption comparison on PinchBench under isolated and continuous modes. \uparrow:
- Tab. 2 — Performance and resource consumption comparison on Claw-Eval under isolated and continuous modes. \uparrow:
- Tab. 3 — Progressive ablation of TokenPilot components on PinchBench in continuous mode.
- Tab. 4 — Component-level analysis of Ingestion-Aware Compaction on PinchBench in isolated mode.
- Tab. 5 — Distribution of warm-start cache hit tokens at the first inference call of each task across benchmarks.
- Tab. 6 — Prefix stabilization applied to other baselines on PinchBench in continuous mode.
- Tab. 7 — Controlled comparison of lifecycle retention signals on PinchBench in category-grouped and mixed-category continuous
- Tab. 8 — Statistics for PinchBench and Claw-Eval .
- Tab. 9 — Performance and resource consumption on mixed-category PinchBench streams.
- Tab. 10 — Prefix-stabilized context-management baselines on mixed-category PinchBench streams.
