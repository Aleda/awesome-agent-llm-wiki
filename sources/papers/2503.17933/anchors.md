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
