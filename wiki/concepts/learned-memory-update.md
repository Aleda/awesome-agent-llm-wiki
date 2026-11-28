---
title: 学习式记忆更新
type: concept
summary: 记忆怎样新增、改写、遗忘不再靠手写规则，而是从任务反馈里学出更新准则或训练更新策略
topics: [memory]
aliases: [learned memory update, learned memory evolution, learning to memorize, RL for memory, 记忆更新策略学习, memory policy optimization, guideline-aligned memory policy]
added: 2026-11-28
status: emerging
relations:
  - { topic: memory, rel: part-of }
  - { concept: memory-consolidation, rel: part-of, note: 写入时整合规定了要做哪些更新操作；这一页关心这些操作的规则怎样从数据里学出来 }
---

## 定义

来源：[MemCoE](../papers/202605-memcoe.md)

长期记忆的更新规则（新信息怎样写入、旧条目怎样改写、合并和遗忘）不由人手写成固定提示词或管线，而是根据下游任务的反馈学出来：可以学一份自然语言的更新准则，也可以用强化学习训练执行更新的模型，或两者结合（§3、§4）。它要解决的问题是：手写的更新规则跨用户、跨领域时很脆，而直接用 RL 学自由文本编辑、只拿最终答对与否当奖励，动作空间大、奖励稀疏，长程训练不稳定（§1¶2）。

MemCoE 不是这一想法的首次提出：它在相关工作的 RL for Memory 一段里举了 RMM、MemAgent、MEM1、MemGen 四个用 RL 学记忆操作的例子（§2），这些原文本库尚未收录，所以 MemCoE 记为 `extends`。Mem-α 不在这一段里，只作为实验基线出现（Tab. 1）。

## 演化

## 设计空间

下表按"更新规则从哪里来"比较几种做法。手写规则一行取自 A-MEM、Mem0；只用结果奖励的 RL 一行取自 MemCoE 对 MemAgent 的描述和对 MemAgent、Mem-α 的复现，这两篇本库尚未收录。

| 做法 | 规则从哪里来 | 训练信号 | 优点 | 代价与疑点 |
|---|---|---|---|---|
| 手写规则 | 人写的提示词和固定管线，例如 Mem0 的 ADD/UPDATE/DELETE/NOOP 四选一（[Mem0](../papers/202504-mem0.md) §2.1¶3） | 无 | 可控、不用训练 | 换领域要重写；PersonaMem 32K 上 Mem0 48.53、A-Mem 48.26（[MemCoE](../papers/202605-memcoe.md) Tab. 1） |
| 只用结果奖励的 RL | 模型权重 | 最终答案对错 | 能从反馈里学 | 奖励稀疏、动作空间大（[MemCoE](../papers/202605-memcoe.md) §1¶2）；MemCoE 用同样 300 条数据复现，MemAgent 在 100–140 步收敛到 53.58（[MemCoE](../papers/202605-memcoe.md) Fig. 11） |
| 只优化更新准则 | 由对比轨迹的文本梯度迭代改写的提示词（[MemCoE](../papers/202605-memcoe.md) §4.1¶2） | 答对与否，用来挑正负轨迹 | 不改权重，准则可换模型用（[MemCoE](../papers/202605-memcoe.md) Tab. 3） | 优化步数过多会过拟合后期 batch，作者在附录 E.6 报告性能先升后降 |
| 准则加 RL（MemCoE） | 先学准则，再固定准则训练权重（[MemCoE](../papers/202605-memcoe.md) Fig. 2） | 准则对齐的过程奖励加答案奖励（[MemCoE](../papers/202605-memcoe.md) §4.2¶2） | 过程奖励稠密；PersonaMem 32K 57.06（[MemCoE](../papers/202605-memcoe.md) Tab. 1） | 过程奖励只查格式，靠 LLM 打分（[MemCoE](../papers/202605-memcoe.md) §6¶2） |
| 对照：把更新挪到离线 | 仍是手写规则 | 无 | 不改规则，只改执行时机，见[睡眠期记忆整合](sleep-time-consolidation.md) | 解决的是成本和在线误删，不是规则好坏 |

## 共识与分歧

- 截至 2026-11，本库只有 MemCoE 一个来源，分歧只能来自它对基线的复现。MemCoE 作者认为结果奖励 RL 的瓶颈在奖励设计而非训练不足，依据是 MemAgent 和 Mem-α 在 100–140 步就进入平台（[MemCoE](../papers/202605-memcoe.md) Fig. 11）。这是作者在自己的 300 条数据上的复现，不是两篇原作的设定。
- 本库判断：MemCoE 的消融里去掉准则奖励只掉约 1 个点（[MemCoE](../papers/202605-memcoe.md) Tab. 2），去掉整个第一阶段掉得多。证据更支持"有一份好准则"比"有稠密过程奖励"重要。

## 开放问题

- 过程奖励只看格式，不看内容是否正确（[MemCoE](../papers/202605-memcoe.md) §4.2¶2）。怎样构造检查内容的过程奖励，又不需要逐条标注？
- 学出来的准则是对话个性化场景的（[MemCoE](../papers/202605-memcoe.md) Fig. 19），能否迁移到 agent 执行任务时的经验记忆？
- 更新规则学错时，错误会写进记忆并一直留存。MemCoE 的错误分析里，进化失败后生成也失败占 15.6%（[MemCoE](../papers/202605-memcoe.md) Fig. 8），怎样在线发现并回滚？
