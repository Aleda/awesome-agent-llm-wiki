---
title: "SKILL.state: Scalable Long-Horizon Agent Skills"
type: paper
summary: 每步只给模型技能说明、结构化状态和最新观察，推理用完即丢，长程任务 token 降一个量级且更准
topics: [context]
aliases: [SKILL.state, SkillState]
added: 2026-11-28
date: 2026-08-26
url: https://arxiv.org/abs/2608.26263
source_dir: sources/papers/2608.26263
venue: EMNLP 2026
by:
  - { entity: google, role: org }
  - { name: Purdue University, role: org }
  - { name: Sanket Badhe, role: author }
  - { name: Priyanka Tiwari, role: author }
  - { name: Jonghyun Chung, role: author }
relations:
  - { concept: structured-execution-state, rel: proposes, note: 每步只给模型不可变的技能说明、按领域模式定义的结构化状态和最新观察；模型输出状态补丁和动作，运行时校验合并后丢弃推理 }
  - { concept: frequent-context-compaction, rel: challenges, note: 在与 SKILL.state 相同的约 1800 字符预算下，限长自然语言摘要在 100 步的 Warehouse 库存任务上只有 0.52，结构化状态是 0.94 }
  - { concept: prompt-compression, rel: challenges, note: 同预算下 LLMLingua 压缩完整历史只得 0.22，作者认为困惑度过滤删掉了看似冗余、实则关键的货架编号 }
---

## 新认知

- **作者认为长程执行的问题出在运行时的执行模型：现有运行时几乎都按对话追加历史（§1¶2），模型每一步都要从文字历史里分辨哪些是当前事实、哪些已过时（§1¶3）**；SKILL.state 把执行改成显式的状态转移，见[结构化执行状态](../concepts/structured-execution-state.md)。
- **结构化状态应当是后续执行的充分统计量，所以对话历史可以整个丢掉（§2.3¶1），推理在状态补丁通过校验后永久丢弃（§3.2¶1）**；与 LangGraph 一类做法的区别是后者仍以对话记录为主要推理依据（§2.2¶1），见[结构化执行状态](../concepts/structured-execution-state.md#设计空间)。
- **决定效果的是状态而不是输入长度：把基线都压到同样约 1,800 字符的预算，滑动窗口只有 0.18、LLMLingua 0.22、限长摘要 0.52，结构化状态 0.94（Tab. 5）**，这是对[提示词压缩](../concepts/prompt-compression.md#共识与分歧)和[频繁上下文压缩](../concepts/frequent-context-compaction.md#共识与分歧)的反例。
- 环境被外部悄悄改动时，历史型运行时会因旧记录压过新观察而连续 5–8 步出错（§5.4¶1），结构化状态在收到纠正提示后立即更新，不需要恢复步（Tab. 3），见[结构化执行状态](../concepts/structured-execution-state.md#共识与分歧)。
- 干扰事件在写状态补丁时就被过滤，之后不会再进入提示词（§5.3¶1），所以对噪声的鲁棒性来自写入环节，而不是模型更会推理。
- 小模型的主要失败是不守写状态的契约：Gemma-4-31B 的错误里 68% 是更新状态时漏掉已有字段（§5.7¶1），作者据此认为小模型掉点来自结构化输出的遵守而非推理能力（§5.7¶2），见[结构化执行状态](../concepts/structured-execution-state.md#开放问题)。
- 作者承认这套假设在三种情形下失效：没有事先已知的模式、早期观察的重要性当时没被认出、任务目标本身就是历史轨迹（如审计），这时丢掉历史是有损的（§7¶1）。

## 核心问题

agent 运行时在每一步把技能说明和越来越长的推理、动作、观察记录一起交给模型（§1¶2）。摘要和检索类记忆系统缓解了长度增长，但仍让未来决策依赖对过去执行的文字重建（§1）。这本质上是一个状态表示问题：执行状态隐含在自然语言历史里，每一步都要由模型重新推断（§3）。

## 核心洞察

如果过去对未来动作有影响的信息在出现时就能写进一个结构化状态，那么丢掉推理和对话历史就是无损的（§7¶1）。状态的模式可以按领域写一次，在该领域的所有任务间复用（§3.1¶1）。

## 核心设计

1. **三段输入**：第 t 步只给模型不可变的技能说明 P、结构化执行状态 Σ_t 和最新观察 O_t，从不给之前的观察、动作和推理（§3）。提示词大小因此与已执行步数无关。
2. **按领域写模式**：状态只含未来执行需要的信息；InterCode CTF 的 100 道题共用一个 5 字段模式：已发现的 flag、已测试的假设、当前文件、工作目录、命令摘要（§3.1¶1）。
3. **状态补丁 + 确定性校验**：模型输出推理、状态补丁（JSON，置 null 表示删除）和动作；运行时校验补丁后合并进状态，再执行动作（§3.2）。非法补丁不会写入持久状态，触发回滚重试（§7¶3）。
4. **推理用完即丢**：单步内的多步推理照常进行，但补丁通过校验后推理记录永久丢弃，不进入之后的提示词（§3.2¶1）。累计 token 因此从 O(T²) 变为 O(T)（§3.3¶1）。

## 效果

SkillExecBench 的分数是与确定性模拟一致的有效动作比例，提示词大小按每次调用的字符数计（§4.3¶1）；主实验模型为 Gemini-3-Flash，5 个种子（§5.1）。

| 设置 | 基线 | 结果 | 锚点 |
|---|---|---|---|
| Warehouse，T=100 | Stateful（LangGraph 式）0.91，1,062,387 token | 0.94，65,408 token | （Tab. 1） |
| Warehouse，T=200 | Memory（摘要式）0.84，6,175,509 token；Stateful 0.88，5,041,164 token | 0.94，122,384 token | （Tab. 1） |
| Warehouse，T=100，预算匹配约 1,800 字符 | 滑动窗口 0.18；限长摘要 0.52；ReAct + LLMLingua 0.22；完整 ReAct 0.84 | 0.94 | （Tab. 5） |
| Warehouse，T=50，每轮 50 个干扰事件 | ReAct 0.53；Memory 0.96；Stateful 0.98 | 0.98 | （Tab. 2） |
| Software Repository，T=100 | Stateful 0.63，2,308,000 token | 0.78，90,200 token | （Tab. 6） |
| [InterCode](../glossary.md#intercode) CTF，100 题 | 最强基线 Memory 46.4% | 54.2%，总 token 387k（ReAct 977k） | （Tab. 4） |
| [τ-bench](../glossary.md#τ-bench) Retail / Airline | Stateful 51.7% / 28.1% | 58.3% / 32.4% | （Tab. 4） |
| Gemma-4-31B，Warehouse，T=100 | Stateful 0.42 | 0.42，token 约为其 1/8.5 | （Tab. 7） |

## 局限与疑点

### 作者承认的

- 状态必须是后续执行的充分统计量；模式需要动态发现、早期观察的重要性事后才显现、任务目标就是历史轨迹这三种情形下，假设不成立（§7¶1）。
- 目前只做了单 agent；多 agent 共享状态时会有并发写入，合并算子需要确定性的冲突处理（§7¶2）。
- 小模型容易写出格式错误的补丁，作者建议用语法约束解码（§7¶3）。

### 本库判断的

- 预算匹配对照最有说服力，但它跑在 Warehouse 上：500 个互不相关的货架（§4.1），状态天然是键值表，最适合结构化模式。τ-bench 和 InterCode 上的增益小得多，τ-bench Retail 上 SKILL.state 的平均提示词反而是四种运行时里最大的（Tab. 4）。
- 预算的单位前后不一：正文写"约 1,800 字符"（§5.6¶1），表头写"约 1,800 tokens"（Tab. 5），而提示词大小按字符计（§4.3¶1）。
- 小模型上的收益主要是省 token：Gemma-4-31B 在 T=100 时与 Stateful 同为 0.42（Tab. 7），Qwen-3-8B 是 0.34 对 0.31（Tab. 8）。
- 状态恢复实验的"0 步恢复"依赖环境发出纠正性提示（§5.4）；环境不提示时，状态里过时的事实同样会误导模型，论文没有测。
- 机构按论文署名记为 Google 和 Purdue University；arXiv comment 只写"accepted at EMNLP"，本库按提交时间记为 EMNLP 2026。

## 与其他工作的关系

- 与[频繁上下文压缩](../concepts/frequent-context-compaction.md)和[语义状态空间模型](../concepts/semantic-state-space-model.md)：NVIDIA 的单动作压缩也是每个动作后只带一段状态（[NVIDIA 论文](./202611-you-dont-need-long-context.md) §5¶2），状态是模型改写的自然语言；SKILL.state 的状态是按模式定义、由运行时校验的 JSON。本文的限长摘要基线在同预算下明显更差（Tab. 5），两篇没有直接对比。
- 与[模型自管理上下文](../concepts/model-managed-context.md#设计空间)：CLM 让模型任意改写上下文文件；SKILL.state 只允许模型对固定模式提出补丁，改写范围由运行时限定，更接近 ACE 一侧"限制改法"的思路。
- 与对话状态跟踪（DST）：两者都维护结构化状态，但 DST 在完整对话记录之外附带状态，本文把状态当作唯一依据并丢弃历史（§2.3¶1）。
- 与 AgentSwing、TokenPilot 一类：它们仍在处理累积的历史，本文从一开始就不让历史累积（§2.4）。
