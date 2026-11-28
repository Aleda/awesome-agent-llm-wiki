# SKILL.state: Scalable Long-Horizon Agent Skills

## §1 Introduction
## §2 Related Work
## §2.1 Procedural Skills for LLM Agents
## §2.2 Memory Architectures for Long-Horizon Agents
## §2.3 Dialogue State Tracking
## §2.4 Context Management and Long-Context Reasoning
## §3 SKILL.state
## §3.1 Execution State and Schema Authoring
## §3.2 Reasoning and State Transitions
## §3.3 Complexity Analysis
## §4 Evaluation Benchmarks
## §4.1 SkillExecBench (Controlled Diagnostic Testbed)
## §4.2 Public Interactive Benchmarks
## §4.3 Evaluation Metrics
## §5 Experiments and Results
## §5.1 Experimental Setup
## §5.2 Experiment 1: Long-Horizon Execution Scaling
## §5.3 Experiment 2: Context Corruption (Noise Robustness)
## §5.4 Experiment 3: State Recovery
## §5.5 Experiment 4: Public Interactive Benchmarks
## §5.6 Experiment 5: Budget-Matched Controls and Statistical Compression
## §5.7 Error Taxonomy for Open-Weight Models
## §6 Conclusion
## §7 Limitations
- Fig. 1 — Overview of the SKILL.state architecture.
- Tab. 1 — Warehouse Management Long-Horizon Scaling using Gemini-3-Flash.
- Tab. 2 — Warehouse Noise Robustness (T=50, Gemini-3-Flash).
- Tab. 3 — Warehouse State Recovery (Gemini-3-Flash).
- Tab. 4 — Evaluation on Public Interactive Benchmarks using Gemini-3-Flash. SKILL.
- Tab. 5 — Budget-Matched Controls on Warehouse (T=100, Gemini-3-Flash, Budget \sim1,800 tokens).
- Tab. 6 — Software Repository Long-Horizon Execution Scaling using using Gemini-3-Flash.
- Tab. 7 — Gemma-4-31b-it Warehouse Scaling.
- Tab. 8 — Qwen 3-8b-it Warehouse Scaling.
- Tab. 9 — Software Repository Experiment 2 i.e. Noise Robustness.
- Tab. 10 — Software Repository State Recovery (Env 2, Exp 3).
- Tab. 11 — Extended Budget-Matched Scaling on Warehouse across Horizons (Gemini-3-Flash, Target Budget \sim1,800 tokens, Score \pm
- §1¶2: "Modern agent runtimes almost universally adopt a conversational execution model."
- §1¶3: "Historical observations and obsolete reasoning remain embedded in the context long after they cease to be relevant, requiring the model to continually distinguish current facts from historical artifacts."
- §2.2¶1: "However, these systems still rely on conversational transcripts as the primary reasoning substrate."
- §2.3¶1: "SKILL.state treats the structured state as a sufficient statistic, discarding conversational history to execute autonomous skills in dynamic environments with bounded prompt footprints."
- §3.1¶1: "The state contains only information required for future execution and is represented using a structured schema defined for the domain. Schemas are authored once per domain rather than per task"
- §3.2¶1: "once the state transition has been validated and applied, the reasoning trace R_{t} is discarded permanently and never appears in subsequent prompts."
- §3.3¶1: "cumulative prompt complexity grows strictly linearly with the execution horizon"
- §4.3¶1: "Average Prompt Size: The mean string character length per LLM invocation."
- §5.1¶1: "Maintains a rolling 3-step conversational window alongside a periodically updated natural language summary of past interactions."
- §5.1¶2: "Injects a structured state block into the context window alongside the full rolling conversational transcript."
- §5.2¶1: "At T=100, the Stateful baseline consumes 1,062,387 tokens, whereas SKILL.state consumes only 65,408 tokens"
- §5.3¶1: "because distractors are filtered out during state patch generation and never enter subsequent prompts."
- §5.4¶1: "history-based baselines hallucinate for 5 to 8 consecutive turns because obsolete facts in their prompt history overpower contradictory new observations."
- §5.5¶1: "increasing pass@1 to 54.2% (+7.8 points over the strongest baseline and +12.4 points over Stateful)"
- §5.6¶1: "we evaluate budget-matched baselines on Warehouse (T=100, Gemini-3-Flash) pinned to the token budget of SKILL.state (\sim1,800 characters)."
- §5.6¶2: "LLMLingua drops to 0.22 because statistical entropy filtering removes seemingly redundant slot identifiers that are semantically vital."
- §5.7¶1: "The model accidentally omits existing keys during state update rather than merging in-place."
- §5.7¶2: "This error distribution shows that small-model degradation stems from structured output adherence rather than reasoning capacity"
- §7¶1: "SKILL.state assumes that the execution state can be made a sufficient statistic for future execution: that everything in the past bearing on future actions can be projected into the structured state as soon as it becomes known."
- §7¶2: "multi-agent environments introduce concurrent writes, requiring deterministic conflict-resolution semantics in the merge operator"
- §7¶3: "malformed outputs cannot corrupt persistent state \Sigma_{t}; an invalid patch triggers a rollback-retry cycle."
