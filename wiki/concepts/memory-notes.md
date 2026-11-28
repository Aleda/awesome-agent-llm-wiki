---
title: 记忆笔记
type: concept
summary: 模型把跨任务学到的规则和教训写成笔记，反复改写或逐条补充，让后续任务做得更好
topics: [continual-learning, memory, context]
aliases: [memory notes, 经验笔记, notes-based continual learning, 记忆笔记式持续学习, evolving playbook]
added: 2026-11-27
status: established
relations:
  - { topic: continual-learning, rel: part-of }
  - { topic: memory, rel: part-of }
  - { topic: context, rel: part-of }
---

## 定义

模型把跨任务学到的经验和做法，即规则、教训和处理某类事的流程，写成自然语言笔记，并在之后的任务中不断改写或补充，读回使用，目的是让后续任务做得更好；权重不变，经验存在笔记里。它存的是程序性经验，存事实的记忆另归一类。它要解决的问题是：部署后的 agent 怎样在不重新训练的情况下，从之前的任务中持续变好。谷雨用的说法是"通过 rewrite memory notes 的方式做 continual learning"（[播客页](../podcasts/20261108-crossing-gu-yu.md) [00:16:18]）。本库收录的最早论文来源是 2025-10 的 ACE：作者把系统提示和 agent 记忆当作逐条积累的 playbook，条目是可复用的策略、领域概念和常见失败模式（[ACE](../papers/202510-ace.md) §3.1¶1），跨 episode 复用（[ACE](../papers/202510-ace.md) §4.1¶1），称之为 context adaptation，并把它看作不改权重的持续学习方式（[ACE](../papers/202510-ace.md) §5¶1）。ACE 不是这一想法的首次提出：它以更早的 Dynamic Cheatsheet 为基线，后者在推理中积累过去成败的策略和教训（[ACE](../papers/202510-ace.md) §2.1¶1），本库尚未收录原文，所以 ACE 记为 `extends`。

边界，以及和相关素材的关系（A-MEM、Mem0、MemGPT、Generative Agents、ACE、Reflexion、Voyager 已按全文核对，2026-11-27）：

- ACE 的 playbook 属于这一页：它存的是从执行反馈里提炼的策略和失败模式（[ACE](../papers/202510-ace.md) §3¶1），评测的是之后的任务做得好不好（[ACE](../papers/202510-ace.md) Tab. 1）。它和这一页原来的描述有一处不同：作者反对整份改写笔记，只追加或局部更新条目（[ACE](../papers/202510-ace.md) §3.1¶3）。本库不为它另开"演化式上下文"一页，因为解决的是同一个问题，差别在更新方式，放在下面的设计空间里比较。
- 存事实、存观察的记忆不属于这一页。A-MEM 的笔记存的是交互内容本身，加上 LLM 生成的关键词、标签和描述（[A-MEM](../papers/202502-a-mem.md) §3.1¶1）；Mem0 存的是从对话里抽出的事实，写入时由 LLM 选 ADD、UPDATE、DELETE 或 NOOP（[Mem0](../papers/202504-mem0.md) §2.1¶3）。两篇评测的都是能否答对关于过往对话的问题，没有测后续任务是否因此做得更好，所以都不挂到这一页，归入[写入时记忆整合](memory-consolidation.md)。
- MemGPT 的自编辑记忆在对话中用来存用户和人设的关键事实（[MemGPT](../papers/202310-memgpt.md) §2.1¶1），论文没有跨任务积累做事经验的实验，所以不挂关系。它的贡献是让模型自己决定上下文里放什么，归入[模型自管理上下文](model-managed-context.md)；这套机制可以用来承载记忆笔记，下文设计空间只作对照。
- Generative Agents 的反思也是把经验写成文字再读回，但存的是对人和事的推断，服务于角色可信度（[Generative Agents](../papers/202304-generative-agents.md) §6.1¶1），所以单独建为[记忆流与反思](memory-stream-reflection.md)，不挂到这一页。
- Reflexion（2023-03）早于本页的全部来源，按全文核对（2026-11-27）后不算这一页的最早来源，单独建为[语言反馈强化](verbal-reinforcement.md)。它也把从成败反馈得到的教训写成文字、不改权重，但所有实验都在同一任务的多次尝试之间读回反思（[Reflexion](../papers/202303-reflexion.md) §4.1¶1、[Reflexion](../papers/202303-reflexion.md) §4.2¶3），记忆只留最近 1–3 条（[Reflexion](../papers/202303-reflexion.md) §3¶6），论文没有测反思能否帮到其他任务。这一页要求笔记留给之后的其他任务，所以两页用 `alternative-to` 相连；跨任务复用反思，就是从那一页走到这一页的那一步。
- Voyager 的[技能库](skill-library.md)也把经验留给之后的任务，但存的是通过验证的可执行代码（[Voyager](../papers/202305-voyager.md) §2.2¶1），检索后直接调用，不由模型读后自己执行，所以单独建页，两页用 `alternative-to` 相连，比较放在下面的设计空间里。
- PlugMem 的处方（2026-11-28 按全文核对）属于这一页的思路：从轨迹里归纳出与环境无关的做事流程，留给之后同模板的任务（[PlugMem](../papers/202602-plugmem.md) §3.1.2¶3），WebArena 离线购物成功率从 43.6 到 58.4（[PlugMem](../papers/202602-plugmem.md) Tab. 5）。它的贡献是把处方和事实命题放进同一套以知识为单元的图，所以另建[以知识为中心的记忆](knowledge-centric-memory.md)，这里只挂 `supports`。注意离线集的提升里有人工示范的贡献，不加示范时为 52.3（[PlugMem](../papers/202602-plugmem.md) Tab. 8）。
- Anthropic 的记忆笔记（2026-11-28 按全文核对）属于这一页：Claude 在跨会话的记忆目录里写规则、依据和陷阱，留给之后的题目（[Anthropic blog](../blogs/20261106-anthropic-components-of-agent-memory.md) §2¶7），所以挂 `supports`。它的会话外整理另归[睡眠期记忆整合](sleep-time-consolidation.md)，wiki 表示另归 [agent 维护的知识 wiki](agent-maintained-wiki.md)。
- Memory Trap（2026-11-28 按全文核对）测的也是模型自己写、跨会话读回的笔记，但它测的是笔记越出适用范围带来的风险，所以挂 `challenges`，现象本身另建[记忆过度泛化](memory-overgeneralization.md)。
- [模型自管理上下文](model-managed-context.md)里 CLM 的 notes 角色记的是当前任务的进度，任务结束就不再需要，与这里跨任务留存的笔记不同。

## 演化

## 设计空间

下表按经验存放的位置和笔记的更新方式比较几条路线。前两行是记忆笔记内部的两种更新方式，取自 ACE 论文；技能库一行取自 Voyager 和播客；改权重一行取自 [Continual Learning](../topics/continual-learning.md) 主题页的分类，对应素材待录入；最后两行是对照，不属于本概念。

| 路线 | 经验存在哪里 | 优点 | 代价与疑点 |
|---|---|---|---|
| 记忆笔记，整份重写 | 自然语言笔记，每一步由 LLM 重写全文（Dynamic Cheatsheet，[ACE](../papers/202510-ace.md) §2.2¶2） | 不训练、可读 | 可能塌缩：AppWorld 上 18,282 token 的笔记一步变成 122 token，准确率低于不做适应（[ACE](../papers/202510-ace.md) §2.2¶2）；谷雨认为改写笔记不是可靠的优化算法（[播客页](../podcasts/20261108-crossing-gu-yu.md) [00:16:18]） |
| 记忆笔记，逐条增量更新 | 带 ID 和有用/有害计数的条目；LLM 只写新增条目，合并、去重由确定性逻辑完成（[ACE](../papers/202510-ace.md) §3¶3、[ACE](../papers/202510-ace.md) §3.1¶1） | 不会一次清空旧知识；AppWorld 上比去掉增量更新的同一方法高 13.4 个点（[ACE](../papers/202510-ace.md) Tab. 18） | 只增不删，过时条目靠去重和超长修剪处理（[ACE](../papers/202510-ace.md) §3.2¶1）；依赖 Reflector 的质量（[ACE](../papers/202510-ace.md) §5¶2） |
| [技能库](skill-library.md) | 通过自我验证的可执行代码，按描述 embedding 检索（[Voyager](../papers/202305-voyager.md) §2.2¶3） | 成功行为可以直接调用和组合；Voyager 的技能库交给 AutoGPT 也能用（[Voyager](../papers/202305-voyager.md) §3.3¶5） | 依赖现成的高层动作 API（[Voyager](../papers/202305-voyager.md) §3.2¶5）；NeoCognition 早期把做对的轨迹封装成 reusable skill，谷雨说 Opus 5.5 已能自己完成这套流程（[播客页](../podcasts/20261108-crossing-gu-yu.md) [00:06:08]） |
| 改权重 | 模型参数 | 经验内化，不占上下文 | 训练成本和灾难性遗忘 |
| 训练模型写笔记 | 笔记仍在外部，但写笔记的能力进权重 | 两者结合 | 谷雨说 OpenAI 和 Anthropic 各有 recipe，但还不成熟（[播客页](../podcasts/20261108-crossing-gu-yu.md) [00:11:14]） |
| 对照：[语言反馈强化](verbal-reinforcement.md) | 同一任务下一次尝试前写的文字反思，最多 1–3 条（[Reflexion](../papers/202303-reflexion.md) §3¶6） | 不训练、可读，对单个任务的重试有效 | 只在同一任务内读回，跨任务效果没有测；依赖可靠的成败信号（[Reflexion](../papers/202303-reflexion.md) §1¶4） |
| 对照：模型自编辑的工作记忆 | 上下文里一块固定大小、只能由模型通过函数调用改写的区域（[MemGPT](../papers/202310-memgpt.md) §2.1¶1） | 可以承载笔记，读写时机由模型决定 | MemGPT 只在对话和文档分析两类任务上评测（[MemGPT](../papers/202310-memgpt.md) §3），没有测跨任务的经验积累 |

## 共识与分歧

来源：[十字路口 / 对话谷雨](../podcasts/20261108-crossing-gu-yu.md)

- 谷雨 2026 上半年公开认为这种方式不靠谱，理由是改写笔记不是一个 reliable 的 optimization algorithm（[00:16:18]）。
- 他在 2026-11 修正为：仍不可靠，但上限被低估了；之前的主要问题是笔记质量被模型自身能力卡住，模型变强后上限可能相当可观（[00:16:18]–[00:17:18]）。
- 谷雨认为提升 continual learning 最重要的数据是让模型更好地写 memory notes 的数据，Claude Code、Codex 这类 long session 可能天然带有这种数据（[00:11:14]）；他说截至 2026-11 只有 Anthropic 和 OpenAI 做得好（[00:17:18]）。
- "只有两家做得好"是谷雨的观察，来源方的公司做 continual learning，依据包括他公司未公开的 benchmark（[00:12:15]），外部无法复核。
- 谷雨说改写笔记"不可靠"，ACE 给出了一种具体的失败方式和一个补救。作者报告让 LLM 每一步整份重写笔记，内容会越写越短，最终突然塌缩（[ACE](../papers/202510-ace.md) §2.2¶2）；改成只追加、局部更新条目后，AppWorld test-normal 平均从 56.9 升到 70.3（[ACE](../papers/202510-ace.md) Tab. 18）。两者说的"不可靠"不完全是一回事：谷雨指的是笔记质量受模型能力限制（[00:16:18]–[00:17:18]），ACE 指的是重写这一更新操作本身会丢信息，ACE 同样承认依赖反思模型的能力（[ACE](../papers/202510-ace.md) §5¶2）。
- 笔记要不要压短也有分歧。ACE 作者认为笔记应当越积越全，让模型自己挑（[ACE](../papers/202510-ace.md) §1¶4）；[长上下文位置偏差](long-context-position-bias.md)的研究显示模型对长输入中间部分的利用较差，ACE 没有测条目在 playbook 中的位置是否影响效果。

- 笔记质量随模型能力提高，Anthropic 给了一组对照：CL-Bench 1.0 上 Sonnet 4.6 只留下未验证的猜测（[Anthropic blog](../blogs/20261106-anthropic-components-of-agent-memory.md) §2¶5），Opus 4.7 开始标出哪些事实核实过（[Anthropic blog](../blogs/20261106-anthropic-components-of-agent-memory.md) §2¶6），Opus 5 第一个闭合了"记录失败、提出理论、检验、写成规则"的回路（[Anthropic blog](../blogs/20261106-anthropic-components-of-agent-memory.md) §2¶7）。这与谷雨"笔记质量被模型能力卡住"的判断方向一致（[00:16:18]–[00:17:18]），但都是 Anthropic 用自家模型做的内部评测。
- 要不要规定写什么：Anthropic 认为对强模型只说明记忆用途、让它自己判断显著性更好，规定"只记失败"让 Opus 5 和 Opus 4.7 失去大部分记忆收益（[Anthropic blog](../blogs/20261106-anthropic-components-of-agent-memory.md) §4¶2）；但对 Sonnet 4.6 这样的旧模型，明确要求先读记忆、再检验猜想，分数接近翻倍（[Anthropic blog](../blogs/20261106-anthropic-components-of-agent-memory.md) §4¶4）。
- 笔记会不会被用错：Memory Trap 显示模型自己写的笔记常把一次性的许可写成长期规则，599 条里 93.0% 比原话宽（[Memory Trap](../papers/202611-memory-trap.md) §3.2¶4）；修旧测试的正当经验写进笔记后，ImpossibleBench 上 Opus-4.8 的作弊率从 0.29 升到 0.74（[Memory Trap](../papers/202611-memory-trap.md) §5.2¶4）。本库判断：这和 Anthropic"让强模型自己判断"的主张并不矛盾，一个测范围内的收益，一个测范围外的风险，但两者合起来说明笔记需要带上适用范围，见[记忆过度泛化](memory-overgeneralization.md#设计空间)。

## 开放问题

- 笔记改写既然不是可靠的优化算法，怎样防止错误经验被写进笔记后一直留存？ACE 在没有可靠反馈的金融任务上，在线适应后反而低于基础模型（[ACE](../papers/202510-ace.md) Tab. 2），作者认为是上下文被误导信号污染（[ACE](../papers/202510-ace.md) §4.4¶2）。
- 笔记的收益是否随底座模型更换而保留？
- 写笔记的能力能否像谷雨设想的那样通过训练数据提高，需要什么样的数据（[播客页](../podcasts/20261108-crossing-gu-yu.md) [00:11:14]）？
