---
title: 按检索置信度自适应检索
type: concept
summary: 用一次检索的相似度分布（均值、熵）判断匹配是否可靠，据此调整粒度权重或检索深度，不靠 LLM 判断
topics: [memory, rag]
aliases: [confidence-adaptive retrieval, uncertainty-guided retrieval, entropy-based retrieval routing, 熵路由, 检索路由, familiarity-gated retrieval, 熟悉度门控检索, dual-path memory retrieval, 快慢双路径检索, adaptive retrieval depth]
added: 2026-11-28
status: established
relations:
  - { topic: memory, rel: part-of }
  - { topic: rag, rel: part-of }
---

## 定义

记忆检索先跑一次便宜的向量检索，把返回的相似度分数当作置信度信号：分数整体高、分布集中，说明匹配可靠；分数低、分布分散，说明不确定。再按这个信号调整检索方式，例如给更可靠的粒度更高权重，或只在不确定时启动更深、更贵的检索。它要解决的问题是：固定的一次 top-K 检索对所有查询一视同仁，简单问题浪费不了多少，难问题却召回不足（[RF-Mem](../papers/202603-rf-mem.md) §1¶4）；而固定的多轮检索又让简单问题白付延迟（[RF-Mem](../papers/202603-rf-mem.md) §3.2¶4）。

这个信号只来自相似度分数，不调用 LLM，所以几乎不增加延迟。本库收录的最早来源是 2025-05 的 MemGAS，它用熵的倒数给四种记忆粒度加权（[MemGAS](../papers/202505-memgas.md) §2.3¶3）；同一研究组 2026-03 的 RF-Mem 把同一类信号用来决定检索深度（[RF-Mem](../papers/202603-rf-mem.md) §2.1¶3）。

## 演化

## 设计空间

下表按"信号从哪来、用来调什么"比较几种检索调度方式。

| 做法 | 置信度信号 | 调的是什么 | 额外开销 | 代价与疑点 |
|---|---|---|---|---|
| 固定 top-K | 无 | 不调 | 无 | 对所有查询同样深；RF-Mem 作者认为它只对应快而浅的熟悉感（[RF-Mem](../papers/202603-rf-mem.md) §1¶4） |
| 固定打分取回 | 无，近因、重要性、相关性等权相加（[Generative Agents](../papers/202304-generative-agents.md) §4.1¶7） | 不调 | 无 | 权重固定，见[记忆流与反思](memory-stream-reflection.md#开放问题) |
| 熵加权选粒度 | 每种粒度相似度分布的熵（[MemGAS](../papers/202505-memgas.md) §2.3¶3） | 各粒度的权重 | 几乎为零 | 离逐题最优粒度仍有距离，LongMemEval-m 知识更新题 51.39 对 72.22（[MemGAS](../papers/202505-memgas.md) Tab. 7） |
| 均值加熵决定快慢路径 | 探针检索的相似度均值和熵（[RF-Mem](../papers/202603-rf-mem.md) §2.1¶3） | 是否进入多轮聚类扩展 | 慢路径约多几毫秒（[RF-Mem](../papers/202603-rf-mem.md) Tab. 1） | 阈值随数据集和嵌入模型调；提升幅度小 |
| 候选回答之间的分歧 | 多个完整回答在结论上是否一致（[MA-RAG](../papers/202602-ma-rag.md) §3.3¶2） | 是否再查一轮、查什么 | 每轮采样 8 个候选（[MA-RAG](../papers/202602-ma-rag.md) Tab. 3） | 不属于本概念，见[候选分歧驱动检索](conflict-guided-retrieval.md)；信号来自回答而不是检索分数 |
| LLM 反思决定是否继续 | LLM 判断信息是否足够（[GAM](../papers/202511-gam.md) Fig. 1） | 是否再做一轮研究 | 每轮一次 LLM 调用，在线服务十几秒（[GAM](../papers/202511-gam.md) Tab. 5） | 不属于本概念，见[即时编译式记忆](just-in-time-memory.md)；信号更准但贵得多 |

## 共识与分歧

- 两篇来源都认为相似度分布越集中，匹配越可信，并都把熵作为主要信号（[MemGAS](../papers/202505-memgas.md) §2.3¶3、[RF-Mem](../papers/202603-rf-mem.md) §2.1¶3）。两篇作者有重叠（香港城市大学和华为），这一点不算独立印证。
- 信号用在哪里不同：MemGAS 调的是"看哪种粒度"，检索深度不变；RF-Mem 调的是"查多深"，粒度只有一种。还没有素材把两者放在一起用。
- 慢路径由谁驱动有分歧：RF-Mem 坚持只在嵌入空间里聚类、混合查询，不调用 LLM（[RF-Mem](../papers/202603-rf-mem.md) §1¶5）；GAM 让 LLM 研究者每次都规划、检索、反思（[GAM](../papers/202511-gam.md) §2.2.2¶1）。前者便宜但提升小，后者在多跳任务上提升大但在线服务慢。
- 熵是否可靠：RF-Mem 作者在附录的局限一节承认，列表熵只是轻量代理，可能抓不到语义歧义；他们的路由比例在不同嵌入模型下差别很大（[RF-Mem](../papers/202603-rf-mem.md) Tab. 17）。

## 开放问题

- 阈值能否不随数据集手调？RF-Mem 用 MLP 学出来的门控在数据多时接近手调效果（[RF-Mem](../papers/202603-rf-mem.md) Tab. 14），但需要标注"哪条路径更好"的样本。
- 便宜的分数信号和昂贵的 LLM 判断能否组合，先用前者挡掉简单问题，只把真正不确定的交给 LLM 研究？
- 置信度高但取回的内容其实过时或互相矛盾时怎么办？RF-Mem 作者在附录的局限一节承认，没有处理记忆的时间更新和跨会话冲突。
