---
title: 递归轨迹压缩
type: concept
summary: 每轮尝试结束后把整条轨迹压成结构化状态，作为同一任务下一轮的起点，把独立重试变成递进搜索
topics: [context]
aliases: [recursive trajectory compression, cross-trajectory state, 跨轨迹状态, trajectory-level compression, 轨迹压缩, sequential test-time scaling]
added: 2026-11-28
status: emerging
relations:
  - { topic: context, rel: part-of }
  - { concept: verbal-reinforcement, rel: alternative-to, note: 两者都在同一任务的多次尝试之间传递文字；语言反馈强化依赖成败信号写纠错反思，递归轨迹压缩不需要信号，传的是证据库和未探索分支 }
  - { concept: structured-execution-state, rel: alternative-to, note: 两者都把下一次需要的信息写成结构化状态；结构化执行状态每一步都只带状态并由运行时校验，递归轨迹压缩每轮结束写一次、轮内仍保留完整历史 }
---

## 定义

来源：[RE-TRAC](../papers/202602-re-trac.md)

同一任务做多轮尝试，每轮结束后按固定规范把这一轮的轨迹和上一份状态合成一份结构化状态，作为下一轮的起始输入（§4.1）。状态记录当前最可能的答案和结论、证据与来源核验情况、未决问题和被遗漏的分支（§4.1）。它要解决的问题是：线性 ReAct 轨迹拉长后早期计划被淹没，失败轨迹大多有计划过却没查完的分支（§3¶2）；而多次独立尝试彼此隔绝，既重复搜索，也无法共享经验（§3¶5）。

作者把它定位为测试时扩展的一个串行维度，区别于投票和辩论一类的并行方法（§2.3¶3）。

## 演化

## 设计空间

下表比较几种"同一任务多次尝试"的做法，前四行取自 RE-TRAC 的对比（Tab. 3），后两行取自本库其他素材，引用逐条带链接。

| 做法 | 尝试之间传递什么 | 需要成败信号吗 | 资源随次数增长 | 代表 |
|---|---|---|---|---|
| 多数投票 | 不传递，最后按答案频次选 | 不需要 | 近似线性（[RE-TRAC](../papers/202602-re-trac.md) Fig. 5） | MV@n |
| 加权投票 / Best-of-N | 不传递，最后按模型自评的置信度选 | 不需要，但依赖模型的自我判断（[RE-TRAC](../papers/202602-re-trac.md) Tab. 3） | 近似线性 | WV@n、Best@n |
| 递归轨迹压缩 | 答案、证据、未决方向三部分的结构化状态 | 不需要 | 每轮 token 和工具调用递减（[RE-TRAC](../papers/202602-re-trac.md) Fig. 5） | RE-TRAC |
| [语言反馈强化](verbal-reinforcement.md) | 失败后写的文字反思，最多 1–3 条 | 需要评估器（[Reflexion](../papers/202303-reflexion.md) §3¶4） | — | Reflexion |
| [记忆笔记](memory-notes.md) | 跨任务积累的规则和教训 | 视设计而定 | — | 读回的是其他任务，不属于本概念 |
| 单条轨迹内的策略路由 | 不跨尝试，在同一轨迹内选怎样处理历史 | 不需要 | 每次触发多跑几个分支 | [前瞻式上下文策略路由](lookahead-context-routing.md)（[AgentSwing](../papers/202603-agentswing.md) §3¶5） |

## 共识与分歧

- 传过去的东西会不会把下一轮带偏：RE-TRAC 作者发现模型会过度依赖上一轮总结、困在旧路径里（[RE-TRAC](../papers/202602-re-trac.md) §5.3¶2），所以明确告诉下一轮可以推翻它（[RE-TRAC](../papers/202602-re-trac.md) Fig. 11）。Reflexion 的反思本来就是"上次错在哪"，没有这个问题，但它依赖评估信号可靠（[Reflexion](../papers/202303-reflexion.md) Tab. 3）。
- 写状态的能力决定上限：RE-TRAC-4B 换更强的总结者后提升 8.5 个点，30B 没有提升（[RE-TRAC](../papers/202602-re-trac.md) Tab. 6）；Reflexion 在 starchat-beta 上也没有任何提升（[Reflexion](../papers/202303-reflexion.md) Tab. 4）。两篇都说明弱模型写不出有用的跨尝试信息。
- 截至 2026-11 本库只有 RE-TRAC 一份提出该设计的素材，status 为 emerging。

## 开放问题

来源：[RE-TRAC](../papers/202602-re-trac.md)

- 串行 8 轮比并行投票慢多少？论文只统计 token 和工具调用（Fig. 5），没有延迟。
- 最后一轮的答案不总是最好（Tab. 10），轮与轮之间的答案该怎样选？
- 小模型怎样学会写好状态（§5.3¶4）？结合强化学习优化经验生成是作者提出的方向（§6¶1）。
- 跨尝试的状态能否再提炼成跨任务可用的笔记，与[记忆笔记](memory-notes.md)接上？
