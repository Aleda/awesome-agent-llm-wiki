---
title: 知识检索
type: topic
summary: 从模型之外的语料、知识库或图谱里找出回答所需的证据，挑选后交给模型作答
aliases: [RAG, retrieval-augmented generation, 检索增强生成, knowledge retrieval, 知识增强, knowledge-grounded QA]
added: 2026-11-28
order: 5
---

## 这个方向在解决什么

模型参数里的知识有截止日期，专业领域覆盖不全，还会编造。检索增强生成（RAG）的做法是先从外部语料、知识库或知识图谱里查出相关材料，再让模型依据这些材料作答。难点在流水线的每一段：查询怎样改写才查得准，初检结果怎样筛选和排序，一次查不全时下一轮查什么，查不到的知识能不能由模型自己补，以及怎样公平地衡量每个组件的贡献。

它和相邻两个方向的边界：context 方向关心当前这一步的窗口里放什么、怎样压缩；memory 方向关心 agent 自己的交互历史怎样跨会话保存和取回。本方向关心的是 agent 之外、事先存在的知识源，例如文档库、百科、领域语料和知识图谱。检索 agent 自己的过往对话或笔记的概念仍归 memory；检索机制本身两边通用的，同时挂在两个方向下。

## 概念地图

### 怎样衡量组件

- [RAG 组件级对照评测](../concepts/rag-component-evaluation.md)：固定检索器、生成器、提示和数据，每次只换一个组件或编排方式，检索和生成同时评（[XRAG](../papers/202412-xrag.md)）。

### 初检之后挑哪几篇

- [检索后重排序](../concepts/retrieval-reranking.md)：用 cross-encoder 重新给候选打分，只留前几篇。XRAG 测出它的 token 开销最小（[XRAG](../papers/202412-xrag.md) §5.4¶3）；MedRGAG 指出候选里混有生成文档时它会偏心（[MedRGAG](../papers/202510-medrgag.md) §4.5¶4）。
- [按检索置信度自适应检索](../concepts/confidence-adaptive-retrieval.md)：用一次检索的相似度分布判断要不要查得更深。它的两个来源都用在对话记忆上，主页面在 memory 方向，机制本身与知识源无关。

### 一次查不全时

- [迭代式检索](../concepts/iterative-retrieval.md)：检索、阅读、判断够不够，再生成下一轮查询。XRAG 发现它最适合多跳问答（[XRAG](../papers/202412-xrag.md) §5.3¶1），FoG 在知识图谱上用子问题加记忆子图做多轮（[FoG](../papers/202610-fog.md) §3.3¶3）。
- [候选分歧驱动检索](../concepts/conflict-guided-retrieval.md)：对同一问题采样多个回答，把它们的矛盾写成下一轮查询，全部一致就停（[MA-RAG](../papers/202602-ma-rag.md)）。它同时回答了迭代式检索的两个问题：要不要再查、查什么。
- [前瞻式知识图谱检索](../concepts/foresight-graph-retrieval.md)：在图上剪枝前先多扩几跳，把远处证据反向传回近处重估每条边（[FoG](../papers/202610-fog.md)）。

### 检索不到的知识怎么补

- [检索与生成互补增强](../concepts/retrieval-generation-augmentation.md)：先检索，再让模型找出缺失的知识点、针对缺口生成背景文档，最后按知识覆盖挑选（[MedRGAG](../papers/202510-medrgag.md)）。

### 检索什么样的知识

- [相似病例经验检索](../concepts/case-based-experience-retrieval.md)：先按诊断、药物、操作编码的重合度找出可比的历史患者，再只在他们的出院报告里检索相关段落（[ExpRAG](../papers/202503-exprag.md)）。知识源从教科书、PubMed 一类的事实语料换成了别的患者的病历。

### 给检索指路的整理层

- [agent 维护的知识 wiki](../concepts/agent-maintained-wiki.md)：agent 把一批文档整理成按主题成页、互相链接的 wiki，回答时先看 wiki 再去搜原文。Anthropic 在约 35 万个文件的文档问答上测过它（[Anthropic blog](../blogs/20261106-anthropic-components-of-agent-memory.md) §6¶2）。主页面在 memory 方向，因为 Anthropic 把它当作记忆表示。

## 关键争论

- 重排是不是最划算的一步：XRAG 作者认为重排在所有数据集上稳定提升、token 只多 1.2%（[XRAG](../papers/202412-xrag.md) §5.4¶3）；本库核对表格后发现它报的延迟只含检索列，重排本身另需 1232 s（[XRAG](../papers/202412-xrag.md) Tab. 12）。MedRGAG 则显示当候选一半来自模型生成时，重排器挑出的多是生成文档，按知识覆盖挑选更准（[MedRGAG](../papers/202510-medrgag.md) Fig. 4），见[检索后重排序](../concepts/retrieval-reranking.md#共识与分歧)。
- 多给证据还是精选证据：XRAG 发现检索块从少到多，ROUGE-1 均值只从 0.31 升到 0.41（[XRAG](../papers/202412-xrag.md) §6¶2）；MedRGAG 给 5 篇精选与给全部 10 篇相当甚至更好（[MedRGAG](../papers/202510-medrgag.md) §4.5¶3）；FoG 用较高的阈值只把少量三元组交给 LLM（[FoG](../papers/202610-fog.md) §3.3¶2）。ExpRAG 召回的相似病例超过 20 个后，诊断和用药题的表现开始波动（[ExpRAG](../papers/202503-exprag.md) §5.3¶3）。这几篇都站在精选一边，代价是一轮内拿不全证据的概率上升（[FoG](../papers/202610-fog.md) §4.5¶1）。
- 查不到时多查几轮还是让模型自己补：i-MedRAG 多轮追问检索，在 MedRGAG 的设置里平均 63.89，按缺口生成的 MedRGAG 是 71.14（[MedRGAG](../papers/202510-medrgag.md) Tab. 1）；作者认为医学语料本身覆盖不全（[MedRGAG](../papers/202510-medrgag.md) §4.3¶3）。但生成能补的只是模型已经知道的东西，生成器越大效果越好（[MedRGAG](../papers/202510-medrgag.md) §4.5¶1），见[检索与生成互补增强](../concepts/retrieval-generation-augmentation.md#共识与分歧)。
- 用什么信号判断缺知识：MA-RAG 作者认为 token 置信度会被自信的幻觉骗过，按 token 信号多轮检索的 FLARE、TC-RAG 只比骨干高 0.7 和 1.5 个点，改用候选分歧后高 6.8 个点（[MA-RAG](../papers/202602-ma-rag.md) Tab. 1）；MedRGAG 让 LLM 读检索结果找缺口（[MedRGAG](../papers/202510-medrgag.md) §3.4¶3）。分歧信号的盲区是候选一致地答错，这时不会触发检索（[视频页](../videos/20260730-agent-deep-research-ma-rag.md) [00:09:29]）。
- 交给 LLM 还是交给训练过的小模块：FoG 把图上的扩展和筛选交给训练过的打分器，LLM 调用从 PoG 的每题 13.3 次降到 2.8 次（[FoG](../papers/202610-fog.md) Tab. 4），代价是要有推理路径标注来训练；MedRGAG 全程免训练，靠 GPT-4o-mini 做总结、找缺口和挑选，换成小模型就明显变差（[MedRGAG](../papers/202510-medrgag.md) §4.5¶2）。
- 只评检索还是联合评：XRAG 发现小模型拿检索 top-3 比拿人工标注的标准段落答得更好，只看检索命中率会误判系统（[XRAG](../papers/202412-xrag.md) §5.2¶3）。本方向已收录的论文多数只报最终答案准确率，FoG 是例外，它单独扫了证据召回和噪声剪除（[FoG](../papers/202610-fog.md) Fig. 5）。

## 最近进展
