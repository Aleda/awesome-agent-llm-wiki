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
