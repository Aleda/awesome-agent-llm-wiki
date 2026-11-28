---
title: agent 维护的知识 wiki
type: concept
summary: agent 把原始材料持续整理成按主题组织、互相链接并与来源核对的页面，作为查找记忆时的导航图
topics: [memory, rag]
aliases: [LLM wiki, LLM Wiki, knowledge wiki, memory wiki, wiki as memory representation, agent-maintained wiki, 知识 wiki, 知识页, 记忆 wiki]
added: 2026-11-28
status: emerging
relations:
  - { topic: memory, rel: part-of }
  - { topic: rag, rel: part-of }
  - { concept: knowledge-centric-memory, rel: alternative-to, note: "两者都在原始材料之上加一层整理过的知识；以知识为中心的记忆把内容拆成命题和处方作为检索单元，wiki 按主题成页、页间互链，主要用来给搜索指路，答题时仍回到原文" }
---

## 定义

来源：[Anthropic / The components of agent memory](../blogs/20261106-anthropic-components-of-agent-memory.md)

agent 把它掌握的材料整理成一组页面，每页汇集关于一个主题的已知内容，并链接到其他笔记；这些链接给 agent 一张在记忆里查找的地图（§6¶1）。页面由 agent 在多轮会话里增量地写、改、合并和删减，并和来源核对（§6¶2、§6¶4）。它要解决的问题是：记忆和文档越积越多，只靠搜索原文时，agent 不知道某个问题涉及哪些材料，跨文档的问题尤其难答（§6¶6）。

Anthropic 的做法直接引用了 Karpathy 的 LLM wiki 模式（§6¶1），本库自身也按这一模式维护。本库收录的最早来源是 Anthropic 2026-11 的 blog，它把 wiki 用作 agent 的记忆表示，并由离线的 dreaming 维护，见[睡眠期记忆整合](sleep-time-consolidation.md)。

## 演化

## 设计空间

下表比较在原始材料之上回答问题的几种做法。前三行取自本页来源的 Stainless 文档实验（25 题，按评分条件的满足比例计分），后两行逐条带链接。

| 做法 | 存什么 | 回答时怎么用 | 代价与疑点 |
|---|---|---|---|
| 只搜原文 | 原始文档或会话记录 | 每次现场搜索 | Stainless 53%（§6¶4）；并购文档跨文档题 73%（§6¶6） |
| 只用 wiki | 主题页 | 只读 wiki | 最高 48%（§6¶4）；wiki 可能长得比原文还大，等于什么都没抽象（§6¶7） |
| wiki 加搜索 | 两者都留 | wiki 指出该去哪查，搜索补具体证据 | 随 wiki 变大从 54% 升到 61%，每题省约 20,000 token（§6¶4）；建 wiki 用的 128 次会话的成本没有报告 |
| [以知识为中心的记忆](knowledge-centric-memory.md) | 命题和处方，原文只作溯源 | 检索知识单元 | 结构化的代价在写入时；去掉结构化、改用原文分块后 LongMemEval 从 75.1 降到 62.8（[PlugMem](../papers/202602-plugmem.md) Tab. 6） |
| [即时编译式记忆](just-in-time-memory.md) | 原文加轻量备忘，不提前整理 | 请求时由研究者 agent 在原文上检索整合 | 在线 12–18 秒（[GAM](../papers/202511-gam.md) Tab. 5） |

## 共识与分歧

来源：[Anthropic / The components of agent memory](../blogs/20261106-anthropic-components-of-agent-memory.md)

- wiki 什么时候有用：需要把几份文档的信息组合起来时，Anthropic 报告并购文档 24 题用 wiki 得 87%，单用搜索 73%（§6¶6）；答案能在单篇文档里直接搜到时，wiki 没有明显收益（§6¶7）。
- 建 wiki 的指令决定它有没有用。合同任务里几个 agent 同时往一张共享条款表里写，互相覆盖，57 项关键事实只留下 41 项（§8¶4）；Claude 反思失败后改写指令，改成每份合同一页、由一个 agent 负责、逐字引用条款，重建后评分条件全部满足（§8¶5、§8¶6）。多个 agent 并发写同一份记忆的问题，另见[多 agent 共享记忆](multi-agent-shared-memory.md)。
- 本库判断：合同任务的修正方向是"少概括、多保留原文"（§8¶6），这和 [GAM](../papers/202511-gam.md) 作者"提前抽象注定丢信息"的看法（[GAM](../papers/202511-gam.md) §1¶4）一致，和以知识为中心的记忆主张的高度抽象方向相反。wiki 在这两端之间：页面组织是抽象的，关键内容可以原样保留。
- Anthropic 认为表示层要花算力维护，还要防止它积累错误和幻觉，所以把只用原文搜索也列为合理的记忆基础（§10¶3）。

## 开放问题

- 建和维护 wiki 的成本什么时候能被查询时省下的 token 抵回来？Anthropic 只报了查询一侧的节省（§6¶4）。
- wiki 页写错了怎么发现？第二轮 dreaming 能修断链、补页面（§9¶2），但没有测它能否找出页面里的事实错误。
- 来源更新后，wiki 多久重建一次、只重建哪些页？
