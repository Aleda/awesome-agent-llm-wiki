---
title: 结构化执行状态
type: concept
summary: 每步只给模型技能说明、按模式定义的结构化状态和最新观察，模型提补丁、运行时校验合并，不保留对话历史
topics: [context]
aliases: [structured execution state, explicit execution state, explicit mutable execution state, 显式执行状态, state-centric execution, 状态补丁]
added: 2026-11-28
status: emerging
relations:
  - { topic: context, rel: part-of }
  - { concept: frequent-context-compaction, rel: alternative-to, note: 两者都不让完整历史留在上下文里；频繁压缩让模型写自然语言交接摘要，结构化执行状态只允许按固定模式提补丁、由运行时校验合并 }
  - { concept: semantic-state-space-model, rel: alternative-to, note: 两者都每步只带一份状态；SSSM 的状态是模型改写的自然语言，并设想后训练进模型，结构化执行状态的状态是运行时校验的 JSON，不改模型 }
---

## 定义

来源：[SKILL.state](../papers/202608-skill-state.md)

agent 运行时在每一步只给模型三样东西：不可变的技能说明、按领域模式定义的结构化执行状态、最新的环境观察；模型输出推理、状态补丁和动作，运行时校验补丁后合并进状态，推理随即丢弃（§3.2¶1）。它要解决的问题是：按对话追加历史的运行时让旧观察和过时推理一直留在上下文里，模型每一步都要从中分辨哪些仍是当前事实（§1¶3），累计 token 随步数平方增长（§3.3¶1）。

前提是状态能成为后续执行的充分统计量，即对未来动作有影响的信息在出现时就写进状态（§7¶1）。

## 演化

## 设计空间

下表比较几种"用一份状态代替历史"的做法。前三行取自 SKILL.state 的基线（§5.1¶1、§5.1¶2），后几行取自本库其他素材，引用逐条带链接。

| 做法 | 每步上下文里有什么 | 状态的形式 | 谁保证状态正确 | 代表 |
|---|---|---|---|---|
| 对话追加 | 全部历史 | 隐含在文字里 | 模型每步重建 | ReAct（[SKILL.state](../papers/202608-skill-state.md) §5.1） |
| 摘要 + 最近窗口 | 自然语言摘要 + 最近 3 步（[SKILL.state](../papers/202608-skill-state.md) §5.1¶1） | 自然语言 | 写摘要的模型 | Memory 基线 |
| 结构化状态 + 完整对话 | 状态块和完整对话记录并存（[SKILL.state](../papers/202608-skill-state.md) §5.1¶2） | JSON | 模型，仍以对话为主要依据（[SKILL.state](../papers/202608-skill-state.md) §2.2¶1） | LangGraph 式 |
| 结构化执行状态 | 技能说明 + 状态 + 最新观察 | 按领域模式定义的 JSON，模式一次写好、跨任务复用（[SKILL.state](../papers/202608-skill-state.md) §3.1¶1） | 运行时确定性校验，非法补丁回滚重试（[SKILL.state](../papers/202608-skill-state.md) §7¶3） | SKILL.state |
| 单动作压缩 | 原任务 + 语义状态，每个动作后重开对话 | 模型改写的自然语言 | 模型 | NVIDIA 的 SAC（[NVIDIA 论文](../papers/202611-you-dont-need-long-context.md) §5¶2），见[频繁上下文压缩](frequent-context-compaction.md) |
| 语义状态空间模型 | 同上，但能力后训练进模型 | 自然语言 | 模型 | 设想（[NVIDIA 论文](../papers/202611-you-dont-need-long-context.md) §5.1¶2），见[语义状态空间模型](semantic-state-space-model.md) |
| 跨尝试的结构化状态 | 每轮尝试内部仍是完整 ReAct 历史，轮与轮之间只传状态 | 答案与结论、证据与来源、未决方向三部分（[RE-TRAC](../papers/202602-re-trac.md) §4.1） | 写状态的模型；下一轮被告知可以怀疑它 | RE-TRAC，见[语言反馈强化](verbal-reinforcement.md#设计空间) |

## 共识与分歧

- 只看输入长度解释不了差别。SKILL.state 把基线压到同样的预算，滑动窗口、LLMLingua 和限长摘要都明显低于结构化状态（[SKILL.state](../papers/202608-skill-state.md) Tab. 5）；作者认为困惑度过滤删掉了看似冗余、实则关键的编号（[SKILL.state](../papers/202608-skill-state.md) §5.6¶2）。NVIDIA 作者则报告自然语言的单动作压缩在 SWE-bench Verified 和 Terminal-Bench 上接近完整历史（[NVIDIA 论文](../papers/202611-you-dont-need-long-context.md) §5¶2）。两篇任务不同：Warehouse 有 500 个互不相关的货架要记，代码修复每步需要的事实少得多。
- 丢掉历史的风险两篇都承认。SKILL.state 列出早期观察的重要性事后才显现、任务目标就是历史轨迹等失效情形（[SKILL.state](../papers/202608-skill-state.md) §7¶1）；NVIDIA 作者举了回看第 i 次掷硬币结果的例子，并建议存档历史、配选择性读取工具（[NVIDIA 论文](../papers/202611-you-dont-need-long-context.md) §3.1¶4）。
- 环境漂移时状态优于历史：历史型运行时在外部改动后连续 5–8 步依据旧记录出错（[SKILL.state](../papers/202608-skill-state.md) §5.4¶1）。这依赖环境发出纠正性观察，没有提示时状态同样会过时。
- 截至 2026-11 本库只有 SKILL.state 一份提出该设计的素材，status 为 emerging。

## 开放问题

来源：[SKILL.state](../papers/202608-skill-state.md)

- 状态模式能否在执行中动态发现，而不是事先按领域写好（§7¶1）？
- 多 agent 共享一份状态时，合并算子怎样处理并发写入（§7¶2）？
- 校验只能挡住非法补丁，挡不住模型漏写一个本该保存的事实；小模型 68% 的错误正是漏掉已有字段（§5.7¶1），这类遗漏怎样检测？
- 需要审计或复盘时，完整轨迹该存在哪里、以什么方式按需取回？
