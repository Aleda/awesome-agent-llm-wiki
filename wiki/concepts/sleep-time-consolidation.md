---
title: 睡眠期记忆整合
type: concept
summary: 交互时只把新记忆带时间戳追加，去重、合并、消解冲突等整合工作推到离线或后台批量进行
topics: [memory]
aliases: [sleep-time consolidation, sleep-time update, sleep-time memory update, offline memory consolidation, 离线记忆整合, background memory consolidation, 后台记忆整合, soft update, 软更新]
added: 2026-11-28
status: emerging
relations:
  - { topic: memory, rel: part-of }
  - { concept: memory-consolidation, rel: alternative-to, note: 两者做的是同一类增删改合并；写入时整合在每条新记忆写入的当下完成，睡眠期整合在线只追加、把整合推迟到离线批量执行 }
---

## 定义

来源：[LightMem](../papers/202510-lightmem.md)

把长期记忆的维护拆成两段：交互时只把新条目带上时间戳直接追加（软更新），不做冲突判断；到指定的离线时段（"睡眠"）再统一去重、合并、抽象、消解矛盾（§1¶5）。它要解决的问题有两个：在线逐条更新让推理时的延迟随交互轮数累积（§2.2¶4）；LLM 在实时更新时可能把相关但不矛盾的新旧信息误判为冲突，删掉旧条目后无法恢复（§5.6¶1）。

和[写入时记忆整合](memory-consolidation.md)的区别只在时机：整合要做的操作相同，都是新增、改写、合并或删除，这里把它们从在线路径上挪走。

## 演化

## 设计空间

下表按"整合什么时候做、在线路径上剩下什么"比较几种做法。LightMem 一行取自本页来源，其余逐条带链接。

| 做法 | 在线做什么 | 整合什么时候做 | 代价与疑点 |
|---|---|---|---|
| 写入时整合（[Mem0](../papers/202504-mem0.md)、[A-MEM](../papers/202502-a-mem.md)） | 每条新记忆检索近邻并由 LLM 决定增删改（[Mem0](../papers/202504-mem0.md) §2.1¶3） | 当下，串行 | LongMemEval-S 上 A-MEM 构建阶段 986.55 次调用、5,132 秒（[LightMem](../papers/202510-lightmem.md) Tab. 2）；误删无法找回 |
| 睡眠期整合（LightMem） | 压缩、按主题总结，带时间戳追加（§3.3） | 离线；每条记忆一个更新队列，队列间并行，只许更晚的条目更新更早的（§3.3¶1、§3.3¶2） | 离线更新后准确率多数配置下降，GPT 68.64 → 67.07（Tab. 2）；整合收益只有案例（§5.6¶1） |
| 写入时决策 + 版本链（[MAGE](../papers/202608-mage.md)） | 四选一决策，但 UPDATE 留旧版本、DELETE 只标失效（[MAGE](../papers/202608-mage.md) §4.3¶3） | 写入时决策，另有写读之间的维护轮次做去重、衰减和回收（[MAGE](../papers/202608-mage.md) §4.5） | 不删原始记录，靠生命周期状态把旧条目挤出候选 |
| 对照：不整合，读取时研究（[即时编译式记忆](just-in-time-memory.md)） | 每段会话写一条备忘，原文完整保留 | 不做；请求来时由研究者 agent 在原文上检索整合 | 在线 12–18 秒（[GAM](../papers/202511-gam.md) Tab. 5） |

## 共识与分歧

- LightMem 与 GAM 都反对在线整合，但理由相反。LightMem 作者嫌在线整合太贵、会误删，于是推迟到离线但仍然做（[LightMem](../papers/202510-lightmem.md) §5.6¶1）；GAM 作者认为提前把历史压成记忆本身就会丢信息（[GAM](../papers/202511-gam.md) §1¶4），干脆不做。
- 本库判断：LightMem 的实验没有单独证明"推迟整合"提高了准确率。它在线软更新的版本已经领先基线，加上离线更新后六组里四组下降（[LightMem](../papers/202510-lightmem.md) Tab. 2）。目前能确定的收益是在线成本，准确率上的收益待更多来源。
- 截至 2026-11-28，本库只有 LightMem 一个来源把这件事作为主设计。

## 开放问题

- 离线整合多久跑一次、由什么触发？LightMem 只说"所有条目插入后或更新触发到来时"（[LightMem](../papers/202510-lightmem.md) §3.3），没有比较触发策略。
- 在线软更新阶段，新旧冲突的条目会同时被检索到。在整合完成之前，回答时怎样处理这段窗口里的矛盾？
- 离线整合改错了怎么办？在线删错有用户在场、可能被纠正，离线批量改写没人看着，更需要像 MAGE 那样保留版本链。
