---
title: 以知识为中心的记忆
type: concept
summary: 把交互历史抽成事实命题和做事处方作为记忆单元建图，原始情景只作溯源证据，检索取回知识而非原文
topics: [memory]
aliases: [knowledge-centric memory, knowledge-centric memory graph, memory-to-knowledge abstraction, 记忆到知识的抽象, propositional and prescriptive memory, 命题与处方记忆, knowledge as memory unit]
added: 2026-11-28
status: emerging
relations:
  - { topic: memory, rel: part-of }
  - { concept: multi-granularity-memory, rel: alternative-to, note: 两者都在回答记忆该以什么为检索单元；多粒度关联保留原文的几种切分并加摘要索引，这一页把原文抽成知识、原文退为溯源层 }
---

## 定义

来源：[PlugMem](../papers/202602-plugmem.md)

记忆系统不直接存储和检索原始交互，而是先把交互抽象成知识：事实类的原子命题（knowing that，对应语义记忆）和做事类的处方（knowing how，对应程序记忆），以这些知识为节点建图并按知识检索；原始情景保留为一层，通过溯源边供核对（§1¶5、§3.1¶2）。它要解决的问题是"知识稀疏"：对决策有用的是浓缩、抽象的知识，原始记忆冗长、以低层细节为主（§1¶2），按原文检索会把大量噪声和 token 塞进上下文。

## 演化

## 设计空间

下表按"记忆的存取单元是什么"比较几种做法。PlugMem 一行取自本页来源，其余逐条带链接。

| 做法 | 存取单元 | 原文怎样处理 | 代价与疑点 |
|---|---|---|---|
| 原文检索 | 对话轮次或文本块 | 就是单元 | HotpotQA EM 51.7，记忆 659 token（[PlugMem](../papers/202602-plugmem.md) Tab. 4） |
| [多粒度记忆关联](multi-granularity-memory.md)（[MemGAS](../papers/202505-memgas.md)） | 会话、轮次、摘要、关键词并存 | 原文保留为单元，摘要和关键词是附加索引（[MemGAS](../papers/202505-memgas.md) §2.2） | 每段会话多一次 LLM 调用 |
| 笔记加演化（[A-MEM](../papers/202502-a-mem.md)） | 一条交互写成一张带标签的笔记（[A-MEM](../papers/202502-a-mem.md) §3.1¶1） | 原文在笔记里 | HotpotQA EM 43.8，低于原文检索（[PlugMem](../papers/202602-plugmem.md) Tab. 4） |
| 以知识为中心（PlugMem） | 原子命题、处方；概念和意图节点只作路由（§3.2¶3） | 退为溯源层，需要时回查（Fig. 4） | 建图全靠 LLM 抽取，构建 token 与 HippoRAG 2 同一量级（Tab. 17）；交给 agent 的记忆 81.6 token（Tab. 4） |
| [技能库](skill-library.md)（[Voyager](../papers/202305-voyager.md)） | 验证过的可执行代码 | 不存 | 只覆盖程序知识；依赖高层动作 API（[Voyager](../papers/202305-voyager.md) §3.2¶5） |
| 对照：[即时编译式记忆](just-in-time-memory.md)（[GAM](../papers/202511-gam.md)） | 原文页加轻量备忘 | 完整保留，读取时研究 | 立场相反：认为提前抽象注定丢信息（[GAM](../papers/202511-gam.md) §1¶4） |

## 共识与分歧

- 与[记忆笔记](memory-notes.md)的关系：PlugMem 的处方是跨任务复用的程序性经验，和记忆笔记、ACE 的 playbook 解决的是同一件事；这一页的贡献在于把事实和处方放进同一套以知识为单元的结构，并保留原文做溯源。PlugMem 在 WebArena 上的跨任务复用结果因此也挂到记忆笔记页。
- 分歧在"提前抽象"本身。PlugMem 作者认为原始情景只该作证据（[PlugMem](../papers/202602-plugmem.md) §3.1¶2）；GAM 作者认为把历史提前压成记忆注定丢信息（[GAM](../papers/202511-gam.md) §1¶4）。PlugMem 的折中是保留原文并在需要时沿溯源边回查，例如数婚礼场次时命题互相重叠，只有回到原始对话才数得清，见附录 A.1 的案例（[PlugMem](../papers/202602-plugmem.md) Tab. 9）。
- 截至 2026-11-28，本库只有 PlugMem 一个来源。

## 开放问题

- 抽错的知识怎样发现？PlugMem 的状态、子目标、命题和处方全由 LLM 抽取（[PlugMem](../papers/202602-plugmem.md) §3.1），论文没有报告抽取错误率。
- 原文要不要永远保留？PlugMem 的删除操作会压缩旧的情景节点（[PlugMem](../papers/202602-plugmem.md) Tab. 13），压缩之后溯源核对还能不能做？
- 命题之间互相矛盾时以哪条为准？附录里的合并提示规定冲突时偏向较新的信息，但只在 HotpotQA 这类静态事实上试过，见论文附录 C.5。
