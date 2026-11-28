---
title: 缓存友好的上下文管理
type: concept
summary: 把前缀缓存命中当作上下文管理的设计目标：稳定前缀、入口处精简、少动布局，按实际花费而非 token 数评价
topics: [context]
aliases: [cache-aware context management, cache-efficient context management, prefix stabilization, 前缀稳定化, prompt cache alignment, 缓存对齐]
added: 2026-11-28
status: emerging
relations:
  - { topic: context, rel: part-of }
  - { concept: suffix-cache-reuse, rel: alternative-to, note: 两者都处理改写上下文导致的前缀缓存失效；后缀缓存复用在推理服务端复用编辑后的旧缓存，缓存友好的上下文管理在 harness 一侧尽量不改布局 }
---

## 定义

来源：[TokenPilot](../papers/202606-tokenpilot.md)

设计上下文管理时，把推理服务的前缀缓存命中当作和"删掉多少 token"同等的目标：在内容进入上下文之前就把布局定下来，让提示词前缀逐字节一致，之后尽量少改动，必须删除时等片段价值耗尽再成批删（§1¶4）。它要解决的问题是：删减、总结、换页一类的上下文管理会改变布局、打碎前缀连续性（§1¶3），未命中的 token 按全价重新预填，命中部分只按很低的折扣计费（§2），所以 token 变少不等于花费变少。

## 演化

## 设计空间

下表按"改动发生在哪里、怎样避免缓存失效"排列几种做法，引用逐条带链接。

| 做法 | 改动位置 | 对缓存的影响 | 代表 | 代价与疑点 |
|---|---|---|---|---|
| 不管理，只追加 | 只在末尾追加 | 前缀一直命中 | 原始 agent 循环（[TokenPilot](../papers/202606-tokenpilot.md) Fig. 1） | 上下文无限增长，Claw-Eval 连续模式花费 81.52 美元（[TokenPilot](../papers/202606-tokenpilot.md) Tab. 2） |
| 文本压缩、摘要、换页 | 历史中段 | 每次改写后的内容都要重新预填（[TokenPilot](../papers/202606-tokenpilot.md) §1¶3） | LLMLingua-2、Summary、MemoBrain 等 | 省 token 不省钱，见[提示词压缩](prompt-compression.md) |
| 阈值压缩后重开对话 | 整段换成交接摘要 | 重开处之前的缓存作废，缓存命中的输入减少（[NVIDIA 论文](../papers/202611-you-dont-need-long-context.md) Tab. 3） | EoCC，见[频繁上下文压缩](frequent-context-compaction.md) | 要靠服务方按窗口大小定价才省钱 |
| 前缀稳定化 | 系统提示里的易变字段换成占位符，工具定义后移（[TokenPilot](../papers/202606-tokenpilot.md) §3.2¶3） | 跨任务的前缀从第一轮起一致，命中率 38.7% 升到 79.2%（[TokenPilot](../papers/202606-tokenpilot.md) §4.4¶2） | TokenPilot | 依赖后端支持前缀缓存（[TokenPilot](../papers/202606-tokenpilot.md) §6¶2） |
| 入口处精简 + 可取回 | 工具输出进入上下文之前 | 被删的内容从未进入缓存 | TokenPilot（[TokenPilot](../papers/202606-tokenpilot.md) §3.2¶4） | 需要取回工具兜底，否则 agent 反复重试（[TokenPilot](../papers/202606-tokenpilot.md) §4.4¶5） |
| 按残余价值成批清理 | 历史片段，每 B 轮一次 | 改动次数少，布局稳定 | TokenPilot（[TokenPilot](../papers/202606-tokenpilot.md) §3.3¶1） | 每轮都清会使未命中上升（[TokenPilot](../papers/202606-tokenpilot.md) §4.5¶1） |
| 服务端复用编辑后的缓存 | 推理服务 | 留存后缀复用旧缓存，属近似复用 | [后缀缓存复用](suffix-cache-reuse.md)（[CLM](../papers/202609-context-language-models.md) §4.3¶1） | 要改推理框架 |
| 只留不可变前缀，每步重建其余部分 | 状态和观察每步都换 | 技能说明可作稳定前缀，状态部分每步都要预填 | [结构化执行状态](structured-execution-state.md) | SKILL.state 没有报告缓存命中，只报告 token 数（[SKILL.state](../papers/202608-skill-state.md) §4.3） |

## 共识与分歧

- 三份素材都认为上下文变短不等于更省：CLM 用 prefix-reuse FLOPs 把中段编辑后的重预填算进成本（[CLM](../papers/202609-context-language-models.md) §4.1¶5），NVIDIA 论文按现行标价发现压缩后 GPT 5.6 Sol 反而更贵（[NVIDIA 论文](../papers/202611-you-dont-need-long-context.md) Tab. 3），TokenPilot 用服务商返回的缓存命中数据计价（[TokenPilot](../papers/202606-tokenpilot.md) §4.1¶1）。
- 解决的位置不同：CLM 改推理服务（[CLM](../papers/202609-context-language-models.md) §4.3¶1），TokenPilot 只改 harness。TokenPilot 作者也承认，前缀稳定化救不回固定窗口截断后移位的那部分历史（[TokenPilot](../papers/202606-tokenpilot.md) §4.4¶3），这正是后缀缓存复用想复用的部分，两者可以叠加，没有素材测过。
- 收益依赖任务流的形态：按类别分组的连续流里前缀复用多，打乱顺序后可复用的前缀和残余价值都变少（[TokenPilot](../papers/202606-tokenpilot.md) §4.5¶3）。
- 截至 2026-11 本库只有 TokenPilot 一份提出该设计的素材，status 为 emerging。

## 开放问题

来源：[TokenPilot](../papers/202606-tokenpilot.md)

- 前缀稳定化依赖服务商的前缀缓存和价格结构（§6¶2）；命中折扣变化或换成自建推理服务时，这套设计的收益还剩多少？
- 任务类别频繁切换时可复用的前缀变短（§6¶3），工具模式能否按需加载而不进入前缀？
- 残余价值估计器会在交互模式模糊时误判（§6），误删的代价是重读文件，怎样把这一代价计入清理决策？
- 前瞻路由（[AgentSwing](../papers/202603-agentswing.md) §3¶5）每次触发都改写上下文，能否设计成缓存友好的版本？
