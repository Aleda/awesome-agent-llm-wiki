---
title: 即时编译式记忆
type: concept
summary: 离线只写轻量备忘并完整保存原始历史，请求到来时再由 agent 在原文上检索整合，现场拼出所需上下文
topics: [memory]
aliases: [just-in-time memory, JIT memory, JIT compilation memory, 即时编译记忆, 运行时研究式记忆, memory via deep research, general agentic memory]
added: 2026-11-28
status: emerging
relations:
  - { topic: memory, rel: part-of }
  - { concept: memory-consolidation, rel: alternative-to, note: 两者都要解决历史太长放不进上下文；写入时记忆整合在写入阶段就用 LLM 改写并合并记忆，即时编译式记忆写入时只加备忘、不动原文，把加工推迟到请求时 }
---

## 定义

来源：[GAM](../papers/202511-gam.md)

把记忆的重计算从写入时挪到读取时：离线阶段只为每段历史写一条轻量备忘，并把原文完整保存（加上补充上下文的页眉，§2.2.1¶2）；请求到来时，由一个 LLM agent 以备忘为导航，在完整历史上多轮规划、检索、整合和反思，直到信息足够，再把整合好的上下文交给下游 agent（§2.2.2）。名字来自编译里的即时编译（JIT），与之相对的是提前编译（AOT）式记忆，即先把历史压成记忆、请求时只用这份记忆（§1）。

它要解决的问题是：提前压缩必然丢信息，而写入时不知道将来会问什么（§1¶4）。作者主张无损记忆只能靠在完整历史上搜索，预先写的记忆用来支持这次搜索（§1¶5）。

## 演化

## 设计空间

下表按"计算花在写入时还是读取时、原文是否保留"比较几种记忆路线。

| 做法 | 写入时做什么 | 原文是否保留 | 读取时做什么 | 代价与疑点 |
|---|---|---|---|---|
| 直接 RAG | 切块、编码 | 保留 | 一次 top-K | 相关信息不显眼时失败，RULER 多跳追踪 0 分（[GAM](../papers/202511-gam.md) Tab. 1） |
| [写入时记忆整合](memory-consolidation.md)（A-MEM、Mem0） | LLM 抽取、改写、合并或删除 | 改写后不保留原版本（[Mem0](../papers/202504-mem0.md) §2.1¶3） | 检索整合后的记忆 | 读取快；GAM 作者认为细节在压缩时丢失（[GAM](../papers/202511-gam.md) §3.2¶4） |
| [多粒度记忆关联](multi-granularity-memory.md)（MemGAS） | LLM 写摘要和关键词，GMM 建关联 | 保留 | 熵加权、图传播、LLM 过滤，一次完成 | 读取阶段有一次 LLM 过滤（[MemGAS](../papers/202505-memgas.md) §2.4¶2） |
| [按检索置信度自适应检索](confidence-adaptive-retrieval.md)（RF-Mem） | 只编码 | 保留 | 不确定时在嵌入空间里多轮扩展（[RF-Mem](../papers/202603-rf-mem.md) §2.3） | 不调用 LLM，毫秒级；提升幅度小 |
| 即时编译式记忆（GAM） | 每段一条备忘 + 加页眉的原文页 | 保留 | LLM 研究者多轮规划、多工具检索、反思 | 在线 12–18 秒（[GAM](../papers/202511-gam.md) Tab. 5）；研究者要强模型（[GAM](../papers/202511-gam.md) Tab. 2） |
| 按需读取文件 | 长输入存成环境里的文件 | 保留 | 执行任务的 agent 自己用 grep 和有界读取取证据（[NVIDIA 论文](../papers/202611-you-dont-need-long-context.md) §1¶8） | 见[频繁上下文压缩](frequent-context-compaction.md#设计空间) |

## 共识与分歧

- 保留原文已是多份素材的共同选择：MemGAS 把摘要和关键词作为附加索引、原文仍在（[MemGAS](../papers/202505-memgas.md) §2.2），RF-Mem 直接检索原始记忆片段（[RF-Mem](../papers/202603-rf-mem.md) §2.2），NVIDIA 作者把长输入存成文件按需读取（[NVIDIA 论文](../papers/202611-you-dont-need-long-context.md) §1¶8）。分歧在读取时花多少计算、由谁来花。
- 读取时的研究由谁做：GAM 拆给一个独立的研究者 agent，下游 client 只拿整合结果（[GAM](../papers/202511-gam.md) §2.2.2）；NVIDIA 论文和 [MemGPT](../papers/202310-memgpt.md) 由执行任务的模型自己检索，见[模型自管理上下文](model-managed-context.md)。
- 讲者的对照：B 站讲者认为 GAM 反对提前压缩，而 RE-TRAC 每轮结束立即压缩，两者场景不同、不互相推翻（[RE-TRAC 讲解](../videos/20260724-agent-deep-research-re-trac.md) [00:08:45]），见[递归轨迹压缩](recursive-trajectory-compression.md)。
- 截至 2026-11 本库只有 GAM 一份提出该设计的素材，所以 status 为 emerging。

## 开放问题

来源：[GAM](../papers/202511-gam.md)

- 在线研究让每次请求多等十几秒（Tab. 5），哪些请求值得走研究，哪些用备忘就够？这与[按检索置信度自适应检索](confidence-adaptive-retrieval.md)要回答的是同一个问题。
- 研究者沿错误方向越查越偏时，怎样发现和止损？论文没有失败案例分析。
- 论文提出用下游答案的奖励训练记忆者和研究者（§2.2.3¶1），但没有给出训练结果；训练后研究者对模型规模的依赖能降多少？
- 页库只增不减，历史里互相矛盾的旧信息由研究者在读取时自己裁决，裁决错了怎么办？
