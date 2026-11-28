---
title: 前瞻式上下文策略路由
type: concept
summary: 上下文需要处理时并行试几种管理策略，各自前瞻几步，再按真实后果选一条继续，代替全程固定一种策略
topics: [context]
aliases: [lookahead context routing, adaptive parallel context management routing, context management routing, 上下文管理路由, 并行上下文管理, lookahead routing]
added: 2026-11-28
status: emerging
relations:
  - { topic: context, rel: part-of }
  - { concept: frequent-context-compaction, rel: alternative-to, note: 两者都在上下文超过阈值时处理历史；频繁压缩每次用同一种压缩，前瞻路由每次在多种策略的前瞻结果之间选 }
---

## 定义

来源：[AgentSwing](../papers/202603-agentswing.md)

上下文超过阈值时，不立刻用某一种固定策略处理历史，而是把几种策略（保留最近 N 轮、写摘要、全部丢弃）同时作用于同一段历史，每个分支在真实环境里再走 k 步，最后由模型看着这些延续选一条继续（§3¶5）。它要解决的问题是：长程搜索中历史的价值随状态变化，有时该保留新线索，有时该彻底重开，任何单一策略从头用到尾都会在某些状态下出错（§1¶3）。

作者用两个量来描述这个取舍：搜索效率是在资源耗尽前给出答案的概率，终端精度是给出答案时答对的概率，Pass@1 是两者的乘积（§1¶4）。

## 演化

## 设计空间

来源：[AgentSwing](../papers/202603-agentswing.md)

下表按 AgentSwing 论文的效率与精度视角排列几种处理历史的方式，前四行的位置取自论文的对比（Fig. 3、Tab. 2），后三行取自本库其他素材，引用逐条带链接。

| 做法 | 上下文里留下什么 | 搜索效率 | 终端精度 | 代价与疑点 |
|---|---|---|---|---|
| 不管理，历史一直累积 | 全部历史 | 最高 | 最低（§2.2¶4） | 到达上下文上限即失败 |
| Keep-Last-N | 最近 N 轮 | 较高 | 中等 | 早期线索丢失 |
| Summary | 原问题 + 摘要 | 较高 | 中等 | 可能保留错误的主假设，Mando 案例里摘要留下了错误的 Lil Durk 方向（Fig. 7） |
| Discard-All | 只留原问题 | 单次尝试低，靠多次重置补回（§2.2¶5） | 最高 | 轮数最多，难例上平均 297.2 轮（Tab. 2） |
| 前瞻路由 | 三个分支中被选中的一个 | 接近 Keep-Last-N 和 Summary | 接近 Discard-All（§4.3¶3） | 每次触发多跑三个分支各 k 轮；路由依赖模型判断（§7¶2） |
| [频繁上下文压缩](frequent-context-compaction.md) | 原任务 + 交接简报 | — | — | NVIDIA 论文只用一种压缩，阈值压到 16K–48K（[NVIDIA 论文](../papers/202611-you-dont-need-long-context.md) §2.4.1） |
| [结构化执行状态](structured-execution-state.md) | 技能说明 + 结构化状态 + 最新观察 | — | — | 每一步都"丢弃历史"，靠状态模式保住所需事实（[SKILL.state](../papers/202608-skill-state.md) §3.1¶1） |
| [缓存友好的上下文管理](cache-aware-context-management.md) | 稳定前缀 + 仍有残余价值的片段 | — | — | TokenPilot 指出前瞻路由不考虑缓存布局，在 Claw-Eval 连续模式下比它贵（[TokenPilot](../papers/202606-tokenpilot.md) Tab. 2） |

## 共识与分歧

- 收益来自前瞻而不只是候选多：随机选分支和不前瞻直接选都明显更差（[AgentSwing](../papers/202603-agentswing.md) §4.3¶4）；候选策略的多样性也重要，附录里组合优于任一单独策略（[AgentSwing](../papers/202603-agentswing.md) Fig. 8）。
- 小上下文更准这一点与 NVIDIA 的结论方向一致：Discard-All 的预算越小，终端精度越高（[AgentSwing](../papers/202603-agentswing.md) §2.2¶3）；NVIDIA 作者把阈值收紧到 16K/12K 时长程任务准确率大体持平（[NVIDIA 论文](../papers/202611-you-dont-need-long-context.md) §3¶4）。两篇的分歧在要不要固定一种策略。
- 成本口径不同：AgentSwing 作者按累计 token 和轮数认为前瞻开销不大（[AgentSwing](../papers/202603-agentswing.md) §4.3¶6）；TokenPilot 按缓存命中计价，把 AgentSwing 当作改变前缀布局、引起缓存失效的方法之一（[TokenPilot](../papers/202606-tokenpilot.md) Tab. 1、[TokenPilot](../papers/202606-tokenpilot.md) Tab. 2）。两种口径下的结论不能直接比较。
- 截至 2026-11 本库只有 AgentSwing 一份提出该设计的素材，所以 status 为 emerging。

## 开放问题

来源：[AgentSwing](../papers/202603-agentswing.md)

- 路由由 agent 模型自己做（§7¶2），换成专门训练的路由器或验证器能多出多少？
- 候选策略之外，能否把"选哪种策略"直接训练进模型（§7¶1），从而省掉前瞻的并行开销？
- 前瞻分支各自改写了上下文，与缓存复用的冲突怎样计价？论文没有报告墙钟时间和缓存命中。
