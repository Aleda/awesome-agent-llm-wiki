# Learning How and What to Memorize: Cognition-Inspired Two-Stage Optimization for Evolving Memory

## §1 Introduction
## §2 Related Work
## §3 Preliminary
## §4 Methodology
## §4.1 Memory Guideline Induction
## §4.2 Guideline-Aligned Memory Policy Optimization
## §5 Experiments
## §5.1 Experimental Settings
## §5.2 Overall Evaluation
## §5.3 Ablation Study
## §5.4 Efficiency Analysis
## §5.5 Cross-LLM Transferability of Guidelines
## §5.6 Comparison on Different Retrieval
## §5.7 Impact of Per-Round Token Budget on Memory Evolution
## §5.8 Effect of Guideline Quality
## §6 Conclusion
- Fig. 1 — Top: With a limited context window, the agent fails to capture preferences. Bottom:
- Fig. 2 — Overview of our proposed MemCoE . It performs two-stage optimization for evolving user memory:
- Fig. 3 — Efficiency analysis on PersonaMem.
- Fig. 4 — Retrieval Top-K on PersonaMem (32K).
- Fig. 5 — Effect of tokens per evolve round on PersonaMem (32K).
- Fig. 6 — Impact of prompt quality on PersonaMem, averaged over three random runs with different seeds;
- Fig. 7 — Preference retention during multi-round memory evolution on PrefEval (Explicit).
- Fig. 8 — Error analysis decomposing failures into the memory evolution stage and the response generation stage.
- Fig. 9 — Scaling analysis on PersonaMem (128K).
- Fig. 10 — Hyperparameter analysis of optimization steps. The relative gains (+\Delta\%) are computed w.r.t.
- Fig. 11 — Test set Accuracy of RL-based baselines across RL training steps.
- Fig. 12 — PersonaMem case study (MCQ).
- Fig. 13 — PersonaMem case study (MCQ).
- Fig. 14 — PersonaBench case study (open-form QA). Our method outputs the correct age ( 39 );
- Fig. 15 — PersonaBench case study (open-form QA).
- Fig. 16 — Meta prompt for generating contrastive feedback by comparing a correct and an incorrect memory-update case, and for
- Fig. 17 — Meta prompt for synthesizing multiple analysis outputs into a single consolidated feedback summary (TEMPLATE_AGGR).
- Fig. 18 — Meta prompt for updating template_evolve using aggregated feedback while strictly preserving required placeholders and
- Fig. 19 — Meta prompt for updating the user memory profile from a newly observed dialogue chunk with evidence-bounded extraction
- Fig. 20 — Shared prompt for final answer generation on multiple-choice benchmarks (PersonaMem, and PrefEval).
- Fig. 21 — Shared prompt for final answer generation on PersonaBench, constraining outputs to only the relevant entity name(s).
- Tab. 1 — Overall comparison across eight evaluation settings.
- Tab. 2 — Ablation Study. CF : a contrastive feedback for textual-gradient guideline induction. GR :
- Tab. 3 — Cross-LLM transferability of MGI optimized guidelines (without RL).
- Tab. 4 — Hyperparameter settings used for training and inference.
- Tab. 5 — Statistics of the PersonaMem dataset at different context lengths.
- Tab. 6 — Dataset statistics for PrefEval multiple-choice classification.
- Tab. 7 — Statistics of the PersonaBench subset across six users. Corpus is the sum of Conv. , AI , and E-com. .
- Tab. 8 — Category-wise accuracy (%) on PersonaMem under 32K and 128K interaction histories.
- Tab. 9 — Domain-wise accuracy (%) on PrefEval multiple-choice classification under Explicit vs. Implicit preference.
- Tab. 10 — Category-wise macro F1 (%) on PersonaBench for the six-user subset under different noise rates injected into the memory
- Tab. 11 — Comparison with different post-training methods on PersonaMem 32K memory corpus data.
- Tab. 12 — Comparison with prompt optimization methods on PersonaMem (32K).
- §1¶2: "When guided by only simple instructions and optimized with sparse and delayed outcome-level rewards, the policy is weakly constrained and faces a large action space, making exploration and long-horizon optimization challenging."
- §1¶4: "Crucially, the first stage induces a guideline that defines a stable set of memory operations, effectively constraining the action space explored by the policy."
- §4.1¶2: "The resulting natural-language contrastive reflection serves as a textual gradient"
- §4.1¶3: "that identifies common failure patterns and consolidates them into a guideline-level modification proposal"
- §4.2¶2: "we parse the model output and prompt LLM to score whether the update strictly follows the prescribed output format (e.g., required fields, tags, and structure)"
- §5.1¶3: "During training, we use retrieved dialogues as context to reduce computation when learning memory evolution; during inference, we feed the full dialogue history as context."
- §5.1¶2: "All baselines are implemented on top of the same backbone and evaluated under the same data split and hyperparameter setup for a fair comparison."
- §5.4¶1: "our approach internalizes extraction, update, and forgetting behaviors into the model’s memory evolution process"
- §5.5¶1: "indicating that the learned guideline captures model-agnostic memory-update principles rather than overfitting to a specific LLM"
- §5.6¶1: "vanilla RAG degrades as K increases and even drop below Empty Memory"
- §5.7¶1: "effective memory evolution requires a moderate per-round token budget that avoids both excessive update frequency and overly complex single-step contexts"
- §5.8¶1: "reaching 53.28 on 32K and 43.76 on 128K, which corresponds to relative improvements of +10.4% and +11.3% over the manual prompt"
- §6¶2: "the second-stage optimization relies on an LLM-based scorer to provide guideline-aligned process rewards, which makes performance sensitive to scorer reliability"
- §6¶3: "persistent memory could be used to over-collect user information or to enable unwanted profiling"
- §1¶3: "Prefrontal regions dynamically select and configure an appropriate schema based on the current context"
