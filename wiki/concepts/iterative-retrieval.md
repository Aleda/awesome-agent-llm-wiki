---
title: 迭代式检索
type: concept
summary: 检索一轮、读结果、判断够不够，再据此生成下一轮查询，直到证据充分或到达轮数上限，用于下一跳查什么取决于上一跳结果的问题
topics: [rag]
aliases: [iterative retrieval, iterative RAG, multi-round retrieval, multi-step retrieval, 多轮检索, 迭代检索, iterative orchestrator, 迭代式编排, iterative retrieval-augmented generation]
added: 2026-11-28
status: established
relations:
  - { topic: rag, rel: part-of }
---

## 定义

一次检索只能按原问题去查；多跳问题里，第二跳该查什么要等第一跳查到了才知道。迭代式检索把"检索、阅读、判断是否足够、改写下一轮查询"做成循环，直到证据够回答或到达轮数上限（[XRAG](../papers/202412-xrag.md) §5.3¶1）。它要解决的问题是：一次 top-k 检索在多跳、组合条件的问题上召回不全，而且缺的那部分无法从原问题直接推出。

XRAG 把它称为迭代式编排，与顺序、条件、并行、混合并列（[XRAG](../papers/202412-xrag.md) §3.2¶1）。下一轮查询从哪来、何时停，是这一类方法的主要差别。

## 演化

## 设计空间

下表按"下一轮查什么由什么决定"比较几种多轮检索。

| 做法 | 下一轮查询从哪来 | 何时停 | 代价与疑点 |
|---|---|---|---|
| 一次检索（顺序流水线） | 不迭代 | 一次 | HotpotQA 上 ChrF 26.06（[XRAG](../papers/202412-xrag.md) Tab. 11） |
| 条件式，先判断要不要检索 | 由反思或分类器决定是否检索、走哪条路 | 一次决策 | Self-RAG 在 HotpotQA 上 17.26，低于顺序流水线；作者认为启发式分类器换数据集就失灵（[XRAG](../papers/202412-xrag.md) Tab. 11、[XRAG](../papers/202412-xrag.md) §5.3¶2） |
| LLM 迭代改写查询（SIM-RAG、RFM-RAG） | LLM 读当前证据后改写查询或针对缺口发问 | LLM 判断够了，或到轮数上限 | HotpotQA 上 SIM-RAG 62.30，但 CER、WER 也最高（[XRAG](../papers/202412-xrag.md) Tab. 11）；延迟和 token 都更高（[XRAG](../papers/202412-xrag.md) §5.4¶4） |
| 子问题加记忆子图（FoG） | LLM 读记忆子图和新候选，提出未解决部分的子问题（[FoG](../papers/202610-fog.md) §3.3¶3） | 给出答案或到轮数上限 | 每题约 R+1 次 LLM 调用，图上扩展交给训练过的打分器（[FoG](../papers/202610-fog.md) §4.4¶1） |
| 候选分歧写成查询（MA-RAG） | 每轮采样 8 个候选，LLM 把候选之间的矛盾写成 4 条查询（[MA-RAG](../papers/202602-ma-rag.md) §3.3¶2） | 候选全部一致，或到 8 轮上限（[MA-RAG](../papers/202602-ma-rag.md) §3.2¶2） | 每题约 70.7 s，是 TC-RAG 的约 1.6 倍（[MA-RAG](../papers/202602-ma-rag.md) §4.5¶4），见[候选分歧驱动检索](conflict-guided-retrieval.md) |
| token 信号触发多轮（FLARE、TC-RAG） | 生成中的低置信 token，或状态变量（[MA-RAG](../papers/202602-ma-rag.md) §2¶1） | 由生成过程或状态变量决定 | 在 MA-RAG 的医学设置里平均只比骨干高 0.7 和 1.5 个点（[MA-RAG](../papers/202602-ma-rag.md) Tab. 1） |
| 嵌入空间里多轮扩展 | 候选聚类后用簇中心混合出新查询，不调用 LLM | 凑够 K 条或到轮数上限 | 只在相似度信号不确定时触发，见[按检索置信度自适应检索](confidence-adaptive-retrieval.md)；用于记忆检索 |
| 研究者 agent 在原始历史上多轮检索 | LLM 规划、检索、反思 | LLM 反思认为信息足够 | 用于记忆检索，在线服务十几秒，见[即时编译式记忆](just-in-time-memory.md) |

## 共识与分歧

- XRAG 和 FoG 都认为多跳问题需要多轮：XRAG 的迭代式编排在多跳为主的 HotpotQA 上领先最多（[XRAG](../papers/202412-xrag.md) §5.3¶1），FoG 在组合条件更多的 CWQ 上去掉记忆子图后 Hit@1 掉 13.09（[FoG](../papers/202610-fog.md) Tab. 2）。
- 轮数不是越多越好：XRAG 里跑满 5 轮上限的问题答案质量明显变差，困难子集跑满的有 52 个、简单子集 34 个，作者认为这些是系统本就答不出的题（[XRAG](../papers/202412-xrag.md) §6¶6）。FoG 则把多轮的成本压在图侧，只给 LLM 看筛过的事实（[FoG](../papers/202610-fog.md) §4.4¶1）。
- 多轮的收益取决于下一轮查询从哪来，而不在轮数本身。MA-RAG 作者发现 FLARE、TC-RAG 做了多轮检索也只是小幅提升，认为只加轮数不够（[MA-RAG](../papers/202602-ma-rag.md) §4.1¶4）；按候选分歧写查询时，第二轮平均涨 4.0 个点，四轮后饱和（[MA-RAG](../papers/202602-ma-rag.md) §4.3¶2）。这与 XRAG 的观察一致：跑满轮数上限的题答案质量反而差（[XRAG](../papers/202412-xrag.md) §6¶6）。
- 跨轮保留什么不同：FoG 保留事实三元组组成的记忆子图，每轮整体覆盖（[FoG](../papers/202610-fog.md) §3.3¶3），这样下一轮还能从具体实体继续查；SIM-RAG 一类在文本层面改写提示；MA-RAG 保留上一轮的全部候选回答，按评分降序带分数放回（[MA-RAG](../papers/202602-ma-rag.md) §3.4¶2）。还没有素材在同一任务上比较这几种跨轮状态。

## 开放问题

- 停止条件怎么定？LLM 自判"够了"会过早停或停不下来；固定上限又把难题的失败藏在上限里。XRAG 视频的讲者建议监控跑满上限的比例，把它当作失败队列（[视频页](../videos/20260801-agent-deep-research-xrag.md) [00:09:24]）。
- 多轮带来的延迟能否只花在需要的问题上？条件式编排想做这件事，但在 XRAG 里迁移性差（[XRAG](../papers/202412-xrag.md) §5.3¶2）。
- 第 n 轮查错了方向时，前几轮已被筛掉的证据能否找回？FoG 的回答是阈值以下的事实只是暂时隐藏，被 LLM 明确拒绝的才永久屏蔽（[FoG](../papers/202610-fog.md) §3.3¶4）。
