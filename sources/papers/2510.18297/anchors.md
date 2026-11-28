# From Retrieval to Generation: Unifying External and Parametric Knowledge for Medical Question Answering

## §1 Introduction
## §2 Related Work
## §2.1 Medical Question Answering
## §2.2 Medical Retrieval-Augmented Generation
## §2.3 Medical Generation-Augmented Generation
## §3 Methodology
## §3.1 Problem Formulation
## §3.2 MedRGAG
## §3.3 Source-Balanced Evidence Retrieval
## §3.4 Knowledge-Guided Context Completion
## §3.5 Knowledge-Aware Document Selection
## §4 Experiments
## §4.1 Datasets
## §4.2 Baselines
## §4.3 Main Results
## §4.4 Ablation Study
## §4.5 Performance Analysis
## §4.6 Case Study
## §5 Conclusion
- Fig. 1 — Comparison of MedRGAG with standard RAG and GAG.
- Fig. 2 — Framework of MedRGAG , which comprises three stages:
- Fig. 3 — Results of different model scales on the Qwen2.5-7B-Instruct reader.
- Fig. 4 — Results of different document selection strategies on the Qwen2.5-7B-Instruct reader.
- Tab. 1 — Main experiment results. Best results are in bold and second-best ones are underlined .
- Tab. 2 — The statistics of datasets. #A.: numbers of options; Avg. L: average token counts in each question.
- Tab. 3 — Ablation result on Qwen2.5-7B-Instruct reader.
- Tab. 4 — Case study showing how generated knowledge complements retrieved evidence in MedRGAG .
- Tab. 5 — Case study showing how generated knowledge complements retrieved evidence in MedRGAG .
- §1¶1: "In clinical settings, even minor hallucinations can compromise medical validity"
- §1¶3: "retrieval alone may fail to provide sufficient knowledge coverage, leaving critical information gaps that hinder accurate medical QA"
- §1¶4: "it remains susceptible to hallucinated or inaccurate content within those contexts"
- §1¶4: "fully addressing the intrinsic limitations of each paradigm, including the restricted knowledge coverage of RAG and the potential overreliance on generation-based contexts in GAG, remains a challenging and unresolved problem"
- §2.3¶1: "GRG ( Abdallah and Jatowt, 2023 ) and COMBO ( Zhang et al., 2023c ) further combine generated and retrieved contexts through simple fusion strategies."
- §3.3¶1: "retrieving from an overly aggregated corpus can bias the retriever toward dominant data sources or frequently occurring information"
- §3.3¶2: "We employ MedCPT-Reranker ( Jin et al., 2023 ) , an off-the-shelf cross-encoder model that jointly encodes the question and each candidate document to estimate fine-grained relevance scores."
- §3.4¶2: "If a document contains no relevant information, the model explicitly outputs “No useful information.”"
- §3.4¶3: "An explorer model \mathcal{M}_{e} is introduced to identify the most critical missing knowledge points that are necessary yet absent from the current summaries"
- §3.4¶4: "When m<k, additional documents are generated directly from the question q to ensure a complete set of k background documents"
- §3.5¶1: "irrelevant or low-quality documents are retained, diluting the useful information and distracting the reasoning process"
- §3.5¶2: "Finally, the model evaluates each knowledge group and selects the top-k documents that collectively maximize knowledge coverage while minimizing redundancy."
- §4.2¶2: "For fair comparison, all retrieval, generation, and fusion stages are standardized to produce a final top-5 set of documents delivered to the reader."
- §4.3¶3: "This modest improvement reflects the insufficient knowledge coverage of existing medical corpora"
- §4.4¶2: "The decline is more pronounced when removing generation, suggesting that generated documents capture question-specific knowledge more effectively than retrieved evidence."
- §4.5¶1: "accuracy consistently rises with larger generator models"
- §4.5¶2: "Their weaker instruction-following and reasoning capabilities tend to accumulate subtle but compounding errors across stages"
- §4.5¶3: "MedRGAG attains comparable or even higher accuracy than the Merge All setting while feeding the reader with only half as many documents"
- §4.5¶4: "generated documents are more favored, aligning with prior findings that ranking models tend to assign higher similarity scores to generative content"
- §4.5¶4: "This is likely because its lengthy and complex question stems cause the retrieved passages to be only partially relevant, rather than directly informative."
- §4.5¶4: "it successfully recovers valuable retrieval-based evidence that would otherwise be overshadowed by high-similarity generated passages"
