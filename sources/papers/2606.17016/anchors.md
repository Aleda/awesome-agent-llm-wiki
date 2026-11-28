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
- §1¶3: "while aggressively truncating or shifting context pages minimizes per-turn token counts, this constant layout mutation shatters prompt prefix continuity."
- §1¶4: "We argue that an effective framework must fundamentally reconcile text-level sparsity with hardware cache alignment."
- §3.2¶3: "TokenPilot implements a canonicalization operator to secure a byte-identical prompt prefix from the first turn"
- §3.2¶4: "If the compressed message lacks critical signals during execution, the agent harness invokes a lightweight recovery tool to dynamically recall the full payload"
- §3.3¶1: "a segment that has concluded its execution path is not immediately truncated; it transitions to a conservative completed state, retaining its physical cache slots as long as its residual relevance to ongoing interactions remains non-zero"
- §3.3¶2: "its total operational cost across the continuous PinchBench stream is less than $0.03"
- §4.1¶1: "all cache hit and miss token counts are gathered directly from the explicit metadata fields returned by the provider APIs"
- §4.1¶2: "All evaluated methods utilize GPT-5.4-mini as the agent backbone."
- §4.2¶1: "Text-level compression methods lower expenditures but consistently degrade task performance due to aggressive semantic pruning."
- §4.3¶2: "This component triggers a 65.0% reduction in cache hit tokens from 26.716M to 8.551M"
- §4.4¶2: "the macro cache hit rate rises from 38.7% to 79.2% on PinchBench , and from 67.2% to 83.1% on Claw-Eval"
- §4.4¶3: "stabilization preserves the invariant core prefix, but cannot recover task-specific cache reuse after the retained history window shifts."
- §4.4¶5: "Completely disabling it triggers a capability drop from 80.9 to 77.1 while inflating expenditures to $4.03 ."
- §4.5¶1: "a hyperactive schedule (B=1) triggers premature truncation that disrupts layout consistency and inflates cache misses."
- §4.5¶3: "The narrower margin is expected because frequent task and tool-schema changes leave less residual utility to exploit."
- §6¶2: "The prefix stabilization component additionally relies on backend support for prefix caching, providing no benefit to providers without this feature."
- §6¶3: "heavily shuffled or highly heterogeneous mixed-category task streams may naturally exhibit lower prefix reuse rates due to persistent tool schema mutations"
