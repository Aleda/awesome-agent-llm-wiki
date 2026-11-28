# LightMem: Lightweight and Efficient Memory-Augmented Generation

## §1 Introduction
## §2 Preliminary
## §2.1 Conventional Memory Systems for LLMs
## §2.2 Limitations of Existing LLM Memory Systems
## §3 lightmem architecture
## §3.1 Light1: Cognitive-inspired sensory memory
## §3.2 Light2: Topic-aware short-term memory
## §3.3 Light3: Long-term Memory with Sleep-time Update
## §4 Complexity analysis about LightMem
## §5 experiments
## §5.1 experimental setup
## §5.2 main results
## §5.3 Analysis of Pre-Compressing Submodule
## §5.4 Analysis of Topic Segmentation Submodule
## §5.5 Analysis of the STM Threshold’s Impact
## §5.6 Analysis of Sleep-Time Update
## §6 related work
## §7 conclusion
- Fig. 1 — Comparison of previous works and LightMem .
- Fig. 2 — The LightMem architecture. LightMem consists of three modules:
- Fig. 3 — Analysis and Ablation Study of Key Modules. Fig.
- Fig. 4 — Impact of the STM buffer threshold (th) on performance and efficiency across different compression ratios (r).
- Fig. 5 — Example of Topic Segment Attention Matrix.
- Tab. 1 — Complexity comparison between LightMem and other memory systems.
- Tab. 2 — Effectiveness and efficiency comparison on LongMemEval-S . The token usage is in thousands.
- Tab. 3 — Effectiveness and efficiency comparison on LoCoMo .
- Tab. 4 — The mainstream memory architectures and the LightMem pipeline of memory bank construction stage.
- Tab. 5 — Mapping between functions, their roles, and the concrete models used in this paper.
- Tab. 6 — Notation used in complexity analysis (§Section 4 ).
- Tab. 7 — Category-wise Accuracy . Accuracy (%) by method across question types.
- Tab. 8 — The impact of LightMem compression ratio r and STM buffer threshold th is reported here.
- Tab. 9 — The impact of LightMem’s compression ratio (r) and STM buffer threshold (th).
