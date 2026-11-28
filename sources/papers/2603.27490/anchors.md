# AgentSwing: Adaptive Parallel Context Management Routing for Long-Horizon Web Agents

## §1 Introduction
## §2 A Complementary Probabilistic View of Long-Horizon Web Agents
## §2.1 Two Perspectives on Success: Search Efficiency and Terminal Precision
## §2.2 Discard-All vs. Baseline
## §2.3 Static Context Management Strategies in the Efficiency-Precision Plane
## §3 AgentSwing
## §4 Experiments
## §4.1 Setup
## §4.2 Overall Performance
## §4.3 Analysis and Ablation
## §4.4 Case Study
## §5 Related Work
## §6 Conclusion
## §7 Limitations and Future Work
- Fig. 1 — Performance on BrowseComp under different interaction budgets.
- Fig. 2 — Performance on BrowseComp under Discard-All with different context budgets.
- Fig. 3 — Comparison of context management strategies through the efficiency-precision lens. (a) Pass@1 on BrowseComp.
- Fig. 4 — Overview of AgentSwing.
- Fig. 5 — Performance of different context management strategies on BrowseComp over maximum interaction turns.
- Fig. 6 — Token efficiency on the aligned cases used in Table 2 .
- Fig. 7 — Case Study.
- Fig. 8 — Performance of Tongyi-DR-30B-A3B on BrowseComp under AgentSwing with different context management combinations.
- Fig. 9 — Statistical analysis of strategy transitions under AgentSwing.
- Tab. 1 — Overall performance on long-horizon agentic benchmarks.
- Tab. 2 — Performance comparison of different context management methods on aligned cases that trigger context management under
- Tab. 3 — Ablation on lookahead strategy.
- Tab. 4 — Main-branch trajectory for the "Mando" case (Part I).
- Tab. 5 — Main-branch trajectory for the "Mando" case (Part II).
- Tab. 6 — Lookahead branches triggered by context management in the "Mando" case.
- Tab. 7 — Main-branch trajectory for the "live-crickets" case (Part I).
- Tab. 8 — Main-branch trajectory for the "live-crickets" case (Part II).
- Tab. 9 — Lookahead branches triggered by context management in the "live-crickets" case.
- §1¶3: "Most existing context management approaches rely on a single fixed strategy that is repeatedly applied throughout the entire trajectory."
- §1¶4: "Search efficiency measures whether an agent can reach a stopping point before exhausting available resources, while terminal precision measures whether the final answer is correct conditioned on reaching such a stopping point."
- §2.2¶3: "This indicates that larger working contexts lead to more severe context rot at termination"
- §2.2¶4: "In other words, it reaches stopping points on more tasks, yet the resulting terminal states are less reliable."
- §2.2¶5: "Although each individual attempt is less likely to finish than the baseline, increasing N provides more chances to reach a stopping point."
- §3¶5: "This design allows branch selection to depend not only on the managed context itself, but also on its short-term downstream behavior under real environment feedback."
- §4.1¶1: "we use sampled subsets for the larger benchmarks: 200 randomly selected tasks from BrowseComp and 500 text-only tasks from HLE"
- §4.1¶5: "Specifically, we use r=0.2 for GPT-OSS-120B and r=0.4 for both Tongyi-DR-30B-A3B and DeepSeek-v3.2."
- §4.3¶3: "This shows that its gains do not come from simply paying a larger interaction cost, but from adaptively selecting the most suitable context management decision according to the current trajectory state."
- §4.3¶4: "Both variants consistently underperform AgentSwing, showing that the gains do not come merely from maintaining multiple candidate strategies, but from using short-horizon lookahead to evaluate their downstream consequences before routing."
- §4.3¶5: "larger lookahead such as k=5 does not always improve performance further, since it may risk exceeding maximum length constraints of agent models."
- §4.3¶6: "Although AgentSwing introduces additional token usage due to lookahead routing, the overhead remains modest in practice."
- §4.4¶3: "It treats context management as a state-dependent routing problem over future continuations rather than as a fixed compression heuristic."
- §7¶1: "A more fundamental direction is to translate these principles into model-level competence"
- §7¶2: "In addition, the current routing mechanism is still performed by the agent model itself."
