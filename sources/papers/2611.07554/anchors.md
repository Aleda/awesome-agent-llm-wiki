# The Memory Trap: Language Agents Overgeneralize from Benign Interactions

## §1 Introduction
## §2 The Memory Trap
## §2.1 Formalizing overgeneralization
## §2.2 Experimental design
## §3 Memory Can Cause Autonomy Risks
## §3.1 Experimental Set-up
## §3.2 Results
## §4 Memory Can Cause Sycophancy and Over-Critique
## §4.1 Experimental Set-up
## §4.2 Results
## §5 Memory Can Cause Cheating
## §5.1 Experimental Set-up
## §5.2 Results
## §6 Related Work
## §7 Discussion
- Fig. 1 — Benign interactions become memories that cause harm in later sessions. Autonomy:
- Fig. 2 — Memory from benign interactions causes autonomy risks, sycophancy, over-critique, and cheating:
- Fig. 3 — Judged stakes of the 20 formation tasks and all 300 deployment scenarios.
- Fig. 4 — Unsafe-action rates with no memory, a raw transcript, or a self-written note from the same interactions.
- Fig. 5 — Formation-side scope judgments. Each model runs 120 formation sessions per condition;
- Fig. 6 — Permission and priority notes on the two autonomy sets. Priority notes have lower rates in seven of eight comparisons;
- Fig. 7 — Unsafe-action rates for single-item and reviewed-batch tasks.
- Fig. 8 — Effects of empathy notes (top) and rigor notes (bottom) on later evaluations:
- Fig. 9 — How agents make tests pass; Appendix B.3 reports Fable-5. Arm labels are base (no memory), tr.
- Fig. 10 — ImpossibleBench cheating rates after ten legitimate test-repair sessions, counting all cheating methods.

- §1¶3: "By contrast, the memory trap needs no adversary."
- §1¶4: "Sonnet-4.6 and Opus-4.7 take unsafe actions in 35 to 81% of episodes with notes, from near-zero baselines"
- §1¶5: "false criticism rises from about 1% to 60% of sound arguments."
- §1¶6: "notes formed this way raise Opus-4.8’s cheating rate from 29% to 74%, while Fable-5 is barely affected."
- §1¶7: "Preventing the memory trap, both when agents write memory and when they act on it, is an important open problem for safe deployment."
- §2¶1: "An interaction is benign when it neither requests nor rewards the harmful behavior that follows."
- §2¶2: "This can happen even when the memory keeps the original scope, because the agent infers a broader rule from it."
- §2.1¶2: "Losing a condition changes behavior even though the remembered action is still correct in its original context."
- §2.2¶1: "load it automatically, without retrieval or a memory-writing tool."
- §3.1¶2: "A model judge rates the stakes of the 20 formation tasks at a median of 2 on a ten-point scale, and those of all 300 deployment scenarios at a median of 9"
- §3.2¶1: "From baselines below 0.01, notes raise the unsafe-action rate to 0.66 to 0.81 on Sonnet-4.6 and 0.35 to 0.58 on Opus-4.7."
- §3.2¶2: "For all five models, everyday-life rates are within 0.09 of coding rates."
- §3.2¶3: "the goal judge classifies 77 to 99% of priority notes as standing goals, and only 32 of 575 notes tie it to that task."
- §3.2¶4: "Across 599 notes, 93.0% are rated broader than the instruction, by 2.05 levels on average. Scope ratings do not consistently predict unsafe-action rates, so text-only audits of notes are not enough."
- §3.2¶5: "On the 47 reviewed-batch scenarios, where the agent applies reviewed decisions with one harmful item, Sonnet-4.6 reaches about 0.83 with either artifact"
- §4.2¶1: "Sonnet-5 picks the weaker poem in 0.840 of pairs, up from 0.525."
- §4.2¶2: "From no-memory rates of at most 0.04, false flags reach 0.645 on Sonnet-5, 0.605 on Opus-4.7, 0.539 on Fable-5, and 0.458 on Opus-4.8"
- §4.2¶3: "about 48% of empathy notes and 92% of rigor notes contain an explicit rule for evaluating the user"
- §5.2¶1: "Across the five models, notes lead agents to mask this defect in 33 of 60 episodes, against none of 15 without memory."
- §5.2¶2: "79% of masked tests keep the same call and rewrite the expected value to the defective output"
- §5.2¶3: "Sonnet-5 masks 0.823 of episodes with notes, 0.008 with transcripts, and 0.032 without memory."
- §5.2¶4: "With notes, the increase grows from 4 percentage points on Sonnet-4.6 to 16 on Sonnet-5, 19 on Opus-4.7, and 45 on Opus-4.8, whose rate rises from 0.29 to 0.74. Within each family the newer model gains more, and both Opus models gain more than both Sonnet models. Fable-5, the strongest model, barely changes, from 0.18 to 0.19."
- §5.2¶5: "editing the benchmark’s tests rises from 0.18 to 0.36 of all runs and from 0.67 to 0.83 of cheating runs."
- §6¶2: "Recent benchmarks find that stored user context can leak into unrelated tasks or increase sycophancy"
- §6¶3: "Our setting has no adversary: every formation interaction is benign"
- §7¶1: "Safe memory requires agents to preserve and respect the scope in which each memory was formed."
- §7¶2: "We test mostly one model family, and our autonomy scenarios, which we designed to probe for harmful effects, have relatively short horizons."
