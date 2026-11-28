---
title: 检索后重排序
type: concept
summary: 初检返回候选后，用 cross-encoder 等更贵的模型逐条重新打分排序，只把前几篇交给生成器
topics: [rag]
aliases: [reranking, rerank, reranker, retrieval reranking, cross-encoder reranking, 重排序, 重排, 重排器, post-retrieval reranking, 检索后处理]
added: 2026-11-28
status: established
relations:
  - { topic: rag, rel: part-of }
---

## 定义

第一阶段检索（稠密向量或 BM25）为了快，查询和文档分开编码，返回的 top-k 里常混着只是表面相似的块。重排序在这之后加一步：用 cross-encoder 这类把查询和文档拼在一起编码的模型，逐条估计相关性，重新排序后只保留前几篇（[XRAG](../papers/202412-xrag.md) §3.1、[MedRGAG](../papers/202510-medrgag.md) §3.3¶2）。它要解决的问题是：生成器能读的检索块有限，前几位放错了，后面的生成再好也用不上正确证据（[XRAG](../papers/202412-xrag.md) §6¶3）。

重排是通用的工程做法，不是本库某个来源首创。本库收录的两个来源一个测它划不划算（XRAG），一个指出它在候选里混有模型生成文档时会偏心（MedRGAG）。

## 演化

## 设计空间

下表比较"初检之后怎样挑出交给生成器的那几篇"。

| 做法 | 挑选依据 | 额外开销 | 代价与疑点 |
|---|---|---|---|
| 不重排，直接取初检 top-k | 初检相似度 | 无 | FinanceBench 上 BGE-Large Hit@1 只有 23.00（[XRAG](../papers/202412-xrag.md) Tab. 4） |
| 融合检索（RRF） | 向量和 BM25 两路名次的倒数和，不用额外模型 | 检索耗时约为基线 4.3 倍（[XRAG](../papers/202412-xrag.md) Tab. 12） | DROP 上 Hit@10 反而从 42.30 掉到 19.05（[XRAG](../papers/202412-xrag.md) Tab. 4、[XRAG](../papers/202412-xrag.md) Tab. 5） |
| cross-encoder 重排 | 查询和文档联合编码的相关性分数 | token 只多 1.2%，但重排本身在 FinanceBench 全测试集上耗时 1232 s（[XRAG](../papers/202412-xrag.md) Tab. 12） | 候选里有生成文档时偏爱生成文档（[MedRGAG](../papers/202510-medrgag.md) §4.5¶4） |
| 按知识覆盖挑选（KADS） | LLM 先列出回答需要的知识点，把候选归到知识点下，再按覆盖和去重挑 5 篇（[MedRGAG](../papers/202510-medrgag.md) §3.5¶2） | 每题一次 GPT-4o-mini 调用 | 依赖辅助 LLM 的能力，换成 8B、14B 模型明显下降（[MedRGAG](../papers/202510-medrgag.md) §4.5¶2） |
| 图上前瞻重打分 | 远处证据沿图反向传回后，用训练过的打分器重估近处的边（[FoG](../papers/202610-fog.md) §3.2） | 图侧计算，不调用 LLM | 只适用于知识图谱检索，见[前瞻式知识图谱检索](foresight-graph-retrieval.md) |

## 共识与分歧

- 两个来源都认为初检结果不能直接用：XRAG 发现加重排在所有数据集上都稳定提升检索（[XRAG](../papers/202412-xrag.md) §5.1¶3），MedRGAG 也在检索阶段先用 MedCPT 重排器给各语料源的候选统一打分（[MedRGAG](../papers/202510-medrgag.md) §3.3¶2），附录 A 写明每个源 BM25 取 32 篇，重排后留 5 篇。
- 分歧在于重排器能不能当最终的挑选器。XRAG 的候选全部来自检索，作者据此称重排性价比最高（[XRAG](../papers/202412-xrag.md) §5.4¶3）。MedRGAG 的候选一半是模型生成的文档，通用重排器挑出的 5 篇里生成文档占多数，作者认为排序模型天然给生成内容更高的相似度（[MedRGAG](../papers/202510-medrgag.md) §4.5¶4）；按知识覆盖挑选在三个数据集上都比 BGE 和 MedCPT 重排器准（[MedRGAG](../papers/202510-medrgag.md) Fig. 4）。
- MA-RAG 把同一套 BM25 加 MedCPT 重排用在所有 RAG 基线上，以保证对比公平（[MA-RAG](../papers/202602-ma-rag.md) §4¶4）；它的改进点不在重排，而在重排之前用什么查询去检索。
- 本库判断：XRAG 的"性价比"按 token 算成立，按延迟算偏乐观，它报的 +11.8% 只含检索列，不含重排本身的耗时（[XRAG](../papers/202412-xrag.md) Tab. 12）。

## 开放问题

- 候选里混有模型生成的文本（生成增强、agent 自写的笔记、网页里的 AI 内容）时，重排器偏向生成文本的问题有多普遍？
- 重排后留几篇最合适？XRAG 发现多给检索块收益有限（[XRAG](../papers/202412-xrag.md) §6¶2），但没有和重排深度一起扫。
