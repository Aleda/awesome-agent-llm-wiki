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
- §1¶3: "memory updates and forgetting are usually performed directly during inference and task execution"
- §1¶5: "Crucially, this decouples expensive memory maintenance from real-time inference, enabling reflective, high-fidelity updates without introducing latency."
- §2.2¶4: "enforcing strict real-time updates at test time incurs significant latency"
- §3.1¶2: "we treat the compression process as a binary token classification task"
- §3.1¶3: "We define the final segmentation boundaries as the intersection of attention-based boundaries"
- §3.2¶1: "topic-constrained input granularity minimizes API calls to the greatest extent while preserving summarization accuracy and maintaining stable system performance"
- §3.3¶1: "we further impose the constraint that only entries with later timestamps are allowed to update earlier ones"
- §3.3¶2: "Since the update targets are independent across queues, updates can be executed in parallel, thereby greatly reducing the total latency."
- §5.1¶1: "the entire dialogue history is fed and processed at the turn level, one turn at a time"
- §5.1¶3: "The retrieval and usage stage is not our focus"
- §5.2¶1: "For a fair comparison, all efficiency metrics for LightMem in the following analysis refer to the combined online and offline costs."
- §5.3¶1: "When compression ratio r ranges from 50%–80%, compressed and uncompressed performance are comparable"
- §5.4¶2: "removing the topic segmentation submodule slightly improves efficiency but significantly harms accuracy, causing a 6.3% drop for GPT and 5.4% for Qwen"
- §5.5¶1: "the ideal setting for maximizing task accuracy requires careful tuning"
- §5.6¶1: "an LLM might incorrectly interpret them as a conflict and delete the older memory entry, leading to irreversible information loss"
- §7¶1: "we plan to accelerate LightMem’s update phase via offline pre-computed KV caches"
