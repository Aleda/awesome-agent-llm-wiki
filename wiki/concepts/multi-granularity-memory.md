---
title: 多粒度记忆关联
type: concept
summary: 同一段对话同时按会话、轮次、摘要、关键词存成多种粒度，并在粒度之间建关联，检索时不再只依赖一种切分
topics: [memory]
aliases: [multi-granularity memory, multi-granularity memory association, 多粒度记忆, 多粒度关联, cross-granularity memory association, 跨粒度记忆关联]
added: 2026-11-28
status: emerging
relations:
  - { topic: memory, rel: part-of }
---

## 定义

来源：[MemGAS](../papers/202505-memgas.md)

把一段对话历史同时存成几种粒度的检索单元，即整段会话、单个轮次、LLM 写的摘要和关键词，组成一个记忆单元，并在不同记忆单元、不同粒度之间建立关联边；检索时综合各粒度的匹配，沿关联把相关记忆一起带出来（§2.2、§2.4¶1）。它要解决的问题是：只按一种粒度切分和组织记忆时，跨粒度的关系建不起来，跨会话的问题只能取回部分证据（§1¶4）；而粗粒度带噪声、细粒度丢上下文，哪种粒度合适又随查询变化（Tab. 7）。

和 RAG 里调检索块大小不同，这里几种粒度同时保留，摘要和关键词是附加在原文上的索引，原文不丢。

## 演化

## 设计空间

下表按"记忆按什么粒度建索引、单元之间怎么连"比较几种做法。MemGAS 一行取自本页来源，其余逐条带链接。

| 做法 | 检索单元 | 单元之间怎么连 | 检索时怎么用 | 代价与疑点 |
|---|---|---|---|---|
| 单一粒度向量检索 | 会话或轮次，二选一 | 不连 | top-K 相似度 | 粒度选错就带噪声或丢上下文；LongMemEval-s 上轮次级 F1 14.94，会话级 13.78（[MemGAS](../papers/202505-memgas.md) Tab. 5） |
| 多粒度简单拼接 | 四种粒度并列 | 不连 | 合并各粒度结果 | 已比任一单粒度好，LongMemEval-s F1 14.59（[MemGAS](../papers/202505-memgas.md) Tab. 5） |
| 多粒度 + GMM 关联 + 熵路由 | 会话、轮次、摘要、关键词 | GMM 把相似度分成接受集和拒绝集，只连接受集（§1¶5） | 熵加权选种子，PPR 传播，LLM 过滤（§2.4） | 写入时每段多一次 LLM 调用；LLM 过滤没有单独消融 |
| 笔记 + 近邻建链 | 一条交互一条笔记，附关键词、标签、描述 | 取 top-k 近邻，由 LLM 判断是否建链（[A-MEM](../papers/202502-a-mem.md) §3.2¶1） | 向量检索并带出相连笔记 | 单一粒度；近邻的描述会被改写，见[写入时记忆整合](memory-consolidation.md) |
| 原文分页 + 轻量备忘 | 原文页（加上下文页眉）和每段一条备忘 | 不显式建边，靠页眉补上下文（[GAM](../papers/202511-gam.md) §2.2.1¶2） | 研究者按备忘规划，多工具检索原文页 | 见[即时编译式记忆](just-in-time-memory.md) |
| 按主题切分后总结 | 一个主题段的摘要加原始轮次（[LightMem](../papers/202510-lightmem.md) §3.2） | 不连 | 向量检索 | 只有主题一种粒度；去掉主题切分准确率掉 5–6 个百分点（[LightMem](../papers/202510-lightmem.md) §5.4¶2） |
| 抽成知识单元 | 原子命题和处方，原文退为溯源层（[PlugMem](../papers/202602-plugmem.md) §1¶5） | 概念、意图节点连到命题、处方 | 抽象与具体交替多跳检索（[PlugMem](../papers/202602-plugmem.md) §3.2¶3） | 见[以知识为中心的记忆](knowledge-centric-memory.md) |

## 共识与分歧

- MemGAS 作者和 A-MEM 都认为记忆之间要显式建链；分歧在由谁决定连哪些：A-MEM 交给 LLM 判断（[A-MEM](../papers/202502-a-mem.md) §3.2¶1），MemGAS 用 GMM 按相似度分布自动分组（[MemGAS](../papers/202505-memgas.md) §1¶5），不调用 LLM。
- 关联图的作用说法不一。MemGAS 正文把 PPR 图传播列为核心组件并做了消融（[MemGAS](../papers/202505-memgas.md) Tab. 3），附录的理论分析又说图传播"不是本方法的贡献"。
- RF-Mem 的作者把 MemGAS 这类做法归为"索引构建"，认为它们仍假设检索是静态的（[RF-Mem](../papers/202603-rf-mem.md) §4¶3），并主张检索层和索引层可以叠加（[RF-Mem](../papers/202603-rf-mem.md) §3.4.1¶1）。
- 截至 2026-11 本库只有 MemGAS 一份提出该设计的素材，所以 status 为 emerging。

## 开放问题

来源：[MemGAS](../papers/202505-memgas.md)

- 摘要和关键词由 LLM 生成，情绪、隐含意图这类非事实内容提取是否稳定？论文的案例只展示了成功的例子（Fig. 13、Fig. 14）。
- 记忆持续增长时，关联图要不要剪枝或遗忘？GMM 每次只看新记忆与历史的相似度分布，旧边不会失效。
- 收益里有多少来自多粒度，多少来自最后的 LLM 过滤？消融里"全部去掉"等于 Contriever 基线（Tab. 3），两者没有拆开。
