# Experience Retrieval-Augmentation with Electronic Health Records Enables Accurate Discharge QA

## §1 Introduction
## §2 Related Work
## §3 ExpRAG Framework
## §3.1 Task Formulation
## §3.2 Coarse-to-Fine Retrieval Framework
## §3.3 EHR-Based Report Ranker f_{\text{Ranker}}
## §4 DischargeQA Dataset
## §4.1 Dataset Introduction
## §4.2 Dataset Construction
## §5 Experiments
## §5.1 Comparison of LLMs
## §5.2 Comparison of Report Ranker
## §5.3 Further Analysis
## §5.4 Case Study
## §6 Conclusion
- Fig. 1 — An illustrative example of utilizing experience from relevant clinical cases to support medical decision:
- Fig. 2 — The overview of ExpRAG :
- Fig. 3 — Inference pipeline of DischargeQA .
- Fig. 4 — Comparison of Similar Patients.
- Fig. 5 — DischargeQA generation workflow.
- Fig. 6 — Text-Based Ranker vs EHR-Based Ranker workflow.
- Fig. 7 — An example of discharge report, which can be split into 3 sections and 7 subsections:
- Fig. 8 — Prompt design example for Diagnosis tasks
- Tab. 1 — Comparison of DischargeQA and the previous EHR-related QA benchmarks.
- Tab. 2 — Performance Comparison Across Multiple LLMs using DischargeQA
- Tab. 3 — Performance Comparison with Embedding Models as Reranker vs EHR-based Reranker.
- Tab. 4 — Retrieval Performance Comparison of Rerankers using Pearson and Spearman Correlation.
- Tab. 5 — Performance Comparison for Coefficients Distributions DischargeQA
- Tab. 6 — GPT-3.5 performance with different k.
- Tab. 7 — Performance Comparison of Retrievers.
- Tab. 8 — Performance from Biomedical Model, with 5% invalid answer on Text-based and EHR-based
- §1¶2: "adjusting a patient’s warfarin dosage requires reasoning based on the specific clinical context, whereas conventional retrieval can only provide the standard dosage for warfarin, which is irrelevant in this case"
- §1¶3: "we argue that, in addition to general factual concepts, clinical case-based knowledge is also crucial for effective medical reasoning"
- §1¶3: "an experienced clinician often relies on past cases with similar conditions to guide diagnosis, treatment decisions, and discharge planning"
- §1¶6: "outperforms the text-based ranker with an average relative improvement of 5.2%"
- §2¶1: "existing benchmarks primarily focus on isolated information retrieval"
- §3.1¶2: "These two approaches rely on different reasoning procedures and knowledge sources, making them complementary to each other."
- §3.2¶1: "a standard EHR cohort typically contains millions of hospital visits, making it impractical to exhaustively search over all reports"
- §3.2¶3: "an intuitive assumption is that only patients with similar clinical histories, e.g., similar diseases or medications, can potentially provide meaningful guidance"
- §3.2¶4: "We here apply existing text retrievers, such as auto-merging or BM25, during this phase."
- §3.3¶2: "where f_{\text{similarity}}(\cdot,\cdot) is a set similarity metric, with the Jaccard Index applied in this study"
- §3.3¶3: "indexing medical entities from tabular data enables fast lookups, further reducing computational overhead"
- §4.1¶2: "a question is considered answered correctly only when all correct options are selected"
- §4.2¶2: "we present the summarized sections preceding the questions as context"
- §4.2¶3: "For all tasks, the correct options are directly extracted from the discharge reports."
- §5.1¶2: "The default balancing coefficients \lambda_{1/2/3} are set to 1/3 each and auto-merging Liu (2022) is used as the retriever. The number of similar patients is set as 15."
- §5.1¶4: "most LLMs achieve accuracy below 20%"
- §5.2¶1: "we embed queries (question, options, background) to be computed similarity with each discharge report embedding"
- §5.2¶2: "the EHR-based ranker leverages structured EHR data for ranking, eliminating the need for an embedding process"
- §5.2¶4: "Each target–candidate pair is scored by GPT4o-mini on the three modalities (diagnoses, procedures, prescriptions) with a single “overall” similarity."
- §5.3¶2: "We can find that complementary weighting can achieve the best performance in most cases"
- §5.3¶3: "excessive retrieval may introduce irrelevant or conflicting information, leading to slight declines in accuracy"
- §5.4¶1: "similar patients exhibiting C6-C7 disc herniations and spinal stenosis provided critical evidence"
- §6¶2: "our proposed ExpRAG currently utilizes only diagnosis, medication, and procedures as an initial exploration"
- §6¶2: "DischargeQA currently consists solely of multi-option questions"
- §5.1¶3: "Note that for multi-select problems, a question is considered answered correctly only when all correct options are selected."
- §4.1¶2: "diagnosis and medication inference adopt a multi-select setup"
- §5.3¶2: "We apply an equal distribution by default"
- §5.1¶1: "We evaluated the performance of 4 state-of-the-art LLMs of varying scales"
- §5¶1: "In this section, we evaluate ExpRAG on DischargeQA with five LLMs"
- §3.3¶1: "In this study, we focus on measuring the similarity between patients using the following three medical entities"
