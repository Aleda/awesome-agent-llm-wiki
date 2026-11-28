# XRAG: eXamining the Core -- Benchmarking Foundational Components in Advanced Retrieval-Augmented Generation

- Fig. 1 — Schematic overview of the XRAG framework. Icon “ ” indicates that this is an agent-based method.
- Fig. 2 — A Screenshot of the Development Web UI of XRAG.
- Fig. 3 — Schematic of the Orchestrator’s Logic in Coordinating Agentic RAG System Components.
- Fig. 4 — Interpretation of Cognitive LLM Evaluation Metrics
- Fig. 5 — Comparison of retrieval and generation effects as query length varies. Experiments conducted on the HQA dataset (Test).
- Fig. 6 — Ridge plots of the impact of varying numbers of retrieved contexts on Q&A performance in the HQA dataset (Test).
- Fig. 7 — The relationship between retrieval success and generation quality is examined for the subsets (easy, medium, hard) of
- Fig. 8 — The relationship between generation quality and SIM-RAG (Maximum iteration limit:

## §1 Introduction
## §2 Related Work
## §2.1 RAG used for Agentic Data Management
## §2.2 RAG Systems or Toolkits
## §3 XRAG
## §3.1 Basic & Advanced RAG Components
## §3.2 Basic & Advanced RAG Orchestrators
## §3.3 Unified Benchmark Datasets & Corpus
## §3.4 Evaluation Methods
## §4 Experimental Setup
## §5 Experimental Results
## §5.1 Performance of modulor used for Retrieval
## §5.2 Performance of modulor used for Generation
## §5.3 Performance of RAG Orchestrator
## §5.4 Latency and Token Consumption
## §6 Additional Discussion & Analysis
## §7 Conclusion
- Tab. 1 — Comparison of RAG Libraries.
- Tab. 2 — Summary of Benchmark Datasets & Corpus.
- Tab. 3 — Fixed and distinctive modules in Agentic RAG Orchestrators.
- Tab. 4 — Upstream RAG Retrieval Performance using Basic Retriever of BGE-Large and JINA-Large.
- Tab. 5 — Upstream RAG Retrieval Performance about advanced Pre-retrieval (PR) , Advanced Retrieval (AR) and Post-processor (PP) , where the BGE-Large model constitutes the fixed foundational retrieval model.
- Tab. 6 — Downstream RAG Generation Performance of LLMs, utilizing Oracle as the retrieval results.
- Tab. 7 — Downstream RAG Generation Performance of LLMs, utilizing JINA-Large as the retriever.
- Tab. 8 — Downstream RAG Generation Performance of LLMs, utilizing BGE-Large as the retriever.
- Tab. 9 — Upstream & Downstream performance of the RAG framework using Cognitive LLM Evaluation focusing on Separate Retrieval and Generation Metrics.
- Tab. 10 — Upstream & Downstream performance of the RAG framework using Cognitive LLM Evaluation focusing on Combined Retrieval and Generation Metrics.
- Tab. 11 — Downstream RAG Generation Performance of various Orchestrators, utilizing deepseek-r1-distill-llama-70b , which has a 128K context window, as the generative model.
- Tab. 12 — Latency and total token consumption summary of models on the full test set of the FQA dataset.
- Tab. 13 — Performance of different retrieval models on subsets of varying difficulty (Easy/Med./Hard) in HotpotQA, utilizing GPT-4o-mini as the generative model.
- Tab. 14 — Performance of different Generation modules on subsets of varying difficulty (Easy/Med./Hard) in HotpotQA, utilizing BGE-Large as the generative model.
- §1¶1: "These stages and processes critically influence output quality, highlighting the RAG framework’s interdependence."
- §1¶2: "an implicit gap persists in the comparative performance evaluations of these advanced RAG modules within the overall RAG workflow"
- §1¶3: "The core components cover three query rewriting strategies, six retrieval units, three post-processing techniques, and LLM generators from different vendors"
- §3.2¶1: "the XRAG framework includes five types of orchestrators: sequential, conditional, iterative, parallel, and hybrid"
- §3.3¶1: "We develop a unified dataset structured to facilitate performance testing for both retrieval and generation modules"
- §3.3¶3: "Retrieval is successful if the retrieved chunk node corresponds to the annotated document ID."
- §3.3¶4: "This method ensures consistency in retrieval labels and eliminates discrepancies caused by varying document chunking strategies."
- §3.3¶5: "In HQA, NQA, and DQA, instead of evaluating the entire test set, we apply a sampling-based averaging method"
- §4¶1: "the evaluation metrics measure retrieval accuracy based on 3 retrieval nodes"
- §4¶3: "Cognitive LLM Evaluation (CogL) metrics were included as a pilot study"
- §5.1¶2: "To improve retrieval performance, priority should be given to retrieval and post-retrieval."
- §5.1¶3: "reranking methods can markedly improve performance, particularly for challenging retrieval tasks such as DQA and FQA"
- §5.2¶1: "the average request success rate reaches over 85%"
- §5.2¶2: "When the model parameter size is relatively small, directly supplying the large model with golden context may not yield optimal results for these datasets."
- §5.2¶3: "evaluating only the retrieval results may not accurately represent the overall RAG performance"
- §5.2¶4: "Choosing the right type of LLM for a RAG task could be superior to merely increasing the model’s parameters."
- §5.3¶1: "Multi-hop question answering is more suitable for iterative orchestrators."
- §5.3¶2: "Conditional orchestrators often rely on heuristic decision logic, resulting in relatively poor transferability."
- §5.4¶1: "7119s for RRFusion, 1921s for StParser"
- §5.4¶2: "Hit@1: +73.9% for BGE-RRK vs. BGE-Large on FQA"
- §5.4¶3: "without incurring substantial increases in latency (+11.8% for BGE-RRK vs. BGE-Large) or token consumption (+1.2% for BGE-RRK vs. BGE-Large)"
- §5.4¶4: "In latency-insensitive scenarios, employing an orchestrator is also a favorable option"
- §6¶1: "the utilization of longer queries may augment the efficacy of retrieval and query-answering systems"
- §6¶2: "the mean value only moderately increases from 0.31 to 0.41 with the augmentation of retrieval contexts"
- §6¶3: "the key to enhancing performance may lie in improving the precision of retrieval"
- §6¶4: "BGE-Large scores 97.00 on the easy dataset but only 70.00 on the hard one"
- §6¶5: "a good retrieval result does not necessarily yield a correct answer"
- §6¶6: "the number of queries requiring 5 iterations was higher on the hard dataset (52) than on the easy (34) and medium (41) datasets"
- §7¶1: "Add the robustness evaluation related to dirty and malformed queries."
- §7¶2: "Enable support for RAG component training to handle more complex data scenarios."
