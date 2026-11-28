---
title: The components of agent memory
type: blog
summary: Anthropic 把 Claude 记忆分为会话中写笔记和会话外 dreaming：回查记录纠错、建 wiki
topics: [memory, continual-learning]
aliases: [Components of agent memory, Anthropic Dreaming, Claude Dreaming]
added: 2026-11-28
date: 2026-11-06
url: https://www.anthropic.com/research/components-of-agent-memory
source_dir: sources/blogs/anthropic/20261106-the-components-of-agent-memory
venue: Anthropic Research
by:
  - { entity: anthropic, role: org }
relations:
  - { concept: sleep-time-consolidation, rel: extends, note: "离线整合不只做去重合并：dreaming 拿笔记对照原始会话记录纠错，建互相链接的 wiki，把常用线索上提到每次会话自动加载的顶层并把细节下放，还能按任务目标定向整理、跨会话补齐断链" }
  - { concept: memory-notes, rel: supports, note: "CL-Bench 1.0 上新一代 Claude 才把笔记写成「规则 + 验证依据 + 陷阱」并闭合学习回路；规定「只记失败」反而让 Opus 5 和 Opus 4.7 失去大部分记忆收益" }
  - { concept: agent-maintained-wiki, rel: extends, note: "把 Karpathy 的 LLM wiki 用作 agent 记忆表示并由 dreaming 增量维护；Stainless 文档 25 题上 wiki 加搜索从 54% 升到 61%，单用搜索 53%；答案在单篇文档里能搜到时没有收益" }
---

## 新认知

- **Anthropic 把 agent 记忆分成两步：会话中由 Claude 按显著性当场写笔记（§1¶3），会话外用 dreaming 回看日志，纠错并产出新的笔记和表示（§0¶4）**，见[睡眠期记忆整合](../concepts/sleep-time-consolidation.md#设计空间)。
- **Anthropic 认为写下一条记忆就是对未来的一次预测（§2¶1），新一代 Claude 预测得更好：CL-Bench 上 Opus 5 第一个把笔记写成带验证依据的规则，闭合了学习回路（§2¶7）**，见[记忆笔记](../concepts/memory-notes.md#共识与分歧)。
- **Anthropic 认为对强模型应当只说明记忆用来做什么、不规定怎么记，规定"只记失败"让 Opus 5 和 Opus 4.7 失去了大部分记忆收益（§4¶2）**，见[记忆笔记](../concepts/memory-notes.md#共识与分歧)。
- 记得多不等于记得好：宝可梦里 Sonnet 3.7 写了 413 个文件、拿到 1 枚徽章，Fable 5 只写了 9 个文件加一个 `global.md`、拿到 4 枚（§3¶2、§3¶3），见[记忆笔记](../concepts/memory-notes.md#设计空间)。
- **当场写下的笔记可能一开始就是错的，dreaming 拿笔记和原始会话记录对照来改正，前提是原始记录还留着（§5¶1、§5¶5）**，见[睡眠期记忆整合](../concepts/sleep-time-consolidation.md#共识与分歧)。
- Anthropic 认为 wiki 是记忆的导航图，和搜索一起用时最有效，Stainless 文档问答上从 54% 升到 61%、单用搜索是 53%（§6¶4），但答案能在单篇文档里搜到时 wiki 没有收益，还可能长得比原文还大（§6¶7），见 [agent 维护的知识 wiki](../concepts/agent-maintained-wiki.md)。
- 每次会话自动加载的顶层记忆必须小，因为注入的记忆占 token、错的一条会被带进每一次会话（§7¶2），Claude Code 的自动记忆只加载 `MEMORY.md` 的前 200 行或 25 KB（§7¶3）。
- 本库判断：文中的实验都是 Anthropic 用自家模型和自建任务做的少量运行，宝可梦对比各只取一次运行（§3¶2），读作方向性证据更合适。

## 核心论点

Anthropic 想让读者接受：Claude 在会话中凭显著性写下的笔记无法预知之后真正需要什么（§10¶4），所以 agent 记忆还需要一个会话外的组件，即 dreaming，用算力回看原始记录、改正错误、维护 wiki 这类表示，并控制每次会话自动加载的内容（§5¶2、§6¶1、§7¶2）。

文中说的 agent 记忆，是 Claude 从经验中获得、跨会话保留、存成之后能读回的上下文的知识；改权重、单次对话内的上下文学习和 compaction 都不算（§1¶1）。按正文的描述，记忆材料有四类：可搜索的原始会话记录（§5¶2）、Claude 写的笔记（§1¶3）、wiki 一类的表示（§6¶1）、每次会话开头自动加载的顶层（§7¶1）。dreaming 一词沿用 Letta 与 UC Berkeley 提出的 sleep-time compute 的思路，即利用交互之间的空闲时间重组上下文（§0¶4）。

## 论证与证据

| 断言 | 数字 | 证据类型 | 锚点 |
|---|---|---|---|
| 人脑的记忆整合多在离线时进行 | — | 推理（引神经科学文献作类比） | （§0¶3） |
| 更强的模型写出更好的笔记 | [CL-Bench](../glossary.md#cl-bench) 1.0：Sonnet 4.6 只留下未验证的猜测；Opus 4.7 合并成一份参考文档并标出已核实与未核实；Opus 5 写出规则、依据和陷阱 | 内部数据（笔记内容） | （§2¶5、§2¶6、§2¶7） |
| 更新的模型带记忆与 Opus 5 相当 | Opus 5.5、Sonnet 5.5 带记忆得分与 Opus 5 相近，无记忆基线略高 | 内部数据 | （§2¶8） |
| 挑什么记比记多少重要 | 约 10,000 步时，Sonnet 3.7 写了 413 个文件、225 个文件夹、1 枚徽章；Fable 5 写了 9 个文件加 `global.md`、4 枚徽章 | 内部数据（各一次运行） | （§3¶2、§3¶3） |
| 记得太多会挤掉行动 | Sonnet 3.7 在 17 步里建 6 个、删 9 个文件，游戏里没有任何动作 | 轶事 | （§3¶4） |
| 屏幕上每回合能读到的信息不必记 | — | 推理 | （§3¶5） |
| 只说明记忆用途对强模型就够 | Opus 4.7、Opus 5 带记忆后明显提升，数值只在图中 | 内部数据 | （§4¶1） |
| 固定写入规则会削弱强模型 | "只记失败"让 Opus 5 和 Opus 4.7 失去大部分记忆收益 | 内部数据 | （§4¶2） |
| 弱模型需要引导 | 要求 Sonnet 4.6 先读记忆、再检验猜想后，分数接近翻倍 | 内部数据 | （§4¶4） |
| dreaming 能改正错误笔记 | 对照原始记录改正 PokéCenter 位置后到达 Cerulean City；未改正的一次运行三次掉回原路，始终没到 | 轶事（单次对照） | （§5¶5、§5¶6） |
| dreaming 次数越多，wiki 越有用 | 会话数从 2 增加到 128，25 题得分率从 13% 到 48% | 内部数据 | （§6¶3） |
| wiki 配合搜索最好 | wiki 加搜索 54% → 61%，单用搜索 53%，只用 wiki 最高 48%；每题省约 20,000 token | 内部数据 | （§6¶4） |
| 跨文档问题上 wiki 更有用 | 并购文档 24 题，用 wiki 87%，单用搜索 73% | 内部数据 | （§6¶6） |
| wiki 并不总有用 | [Harvey LAB](../glossary.md#harvey-lab) 一项任务的答案在单篇文档里可搜到，wiki 无明显收益；另一项任务的 wiki 比原文还大 | 内部数据 | （§6¶7） |
| 自动加载的顶层要小 | Claude Code 自动记忆只加载 `MEMORY.md` 前 200 行或 25 KB | 推理（产品设计） | （§7¶2、§7¶3） |
| 整合要围绕任务目标 | 合同条款共 57 项，最初只保留 41 项（72%）；Claude 反思后改写建 wiki 的指令，重建后 100% | 内部数据 | （§8¶4、§8¶5、§8¶6） |
| 跨会话整理能补上单次会话留下的缺口 | 9 个指向不存在页面的链接改指到已有页面，新增 3 个页面，含一个索引 | 轶事 | （§9¶2） |

### 本库判断：这些证据说明不了什么

以下各条是本库的判断。

- 宝可梦的对比各取一次运行（§3¶2），模型能力的差别和记忆策略的差别分不开；Opus 5.5 通关（§3¶7）同样是单次结果。
- CL-Bench 的分数只在图里，本库缓存的正文没有数值，"接近翻倍"（§4¶4）的基数也不知道。B 站讲解视频报了几个平均奖励数字，本库无法从正文核实，见[视频页](../videos/20261111-agent-deep-research-claude-memory.md)。
- Stainless 文档 25 题、并购文档 24 题都是 Anthropic 自建的小评测集（§6¶2、§6¶6），百分比之间的差距要谨慎看。§6¶3 的 13% → 48% 终点与只用 wiki 的最高分 48% 相同，应是只用 wiki 的成绩（本库推断），§6¶4 的 54% → 61% 是 wiki 加搜索，两组数字口径不同。
- 维护成本没有量化。文章报了每题省约 20,000 token（§6¶4），但没有报 128 次 dreaming 会话建 wiki 花了多少，作者也承认 dreaming 要算力（§10¶2）。
- Mt. Moon 的修正（§5¶5）说明 dreaming 能改对一条笔记，没有说明它多常把对的笔记改错。
- 文章测的是记忆带来的收益，没有测笔记越界带来的风险。Anthropic 主张让强模型自己判断该记什么（§4¶2）；同一时期的 Memory Trap 发现 Claude 自己写的笔记常把一次性的请求写成长期规则（[Memory Trap](../papers/202611-memory-trap.md) §3.2¶4），见[记忆过度泛化](../concepts/memory-overgeneralization.md)。

## 立场

说话的是 Anthropic，Claude 的开发方。文中所有实验都用 Claude 模型和 [Claude Managed Agents](../glossary.md#claude-managed-agents)（§2¶4），结尾推荐了 Anthropic 自己的 dreaming 和 knowledge wiki cookbook（§10¶5）。文章没有署名作者。

- Anthropic 认为 dreaming 一直是让 Claude 拥有有效记忆的有用工具（§0¶5）。
- Anthropic 认为对前沿模型只需给出简单指引，例如用户要求时或明显值得记时写笔记，具体判断交给 Claude（§4¶5）。
- Anthropic 认为记忆何时写仍是开放问题：当场写会分走主任务的注意力（§10¶1），dreaming 放到后台则产出不能马上用上（§10¶1）。
- Anthropic 认为让 Claude 持续检查全部记忆不现实，可能应当只对容易变化的信息做 dreaming，或按记忆被访问的频率调节节奏（§10¶2）。
- Anthropic 认为把原始记录搜索当作记忆的基础也合理，表示层要花算力维护，并防止它积累错误和幻觉（§10¶3）。

本库判断：这篇文章既是研究分享，也在介绍 Anthropic 自己的 Managed Agents 记忆和 dreaming 功能，证据都来自 Anthropic 自己选择和发布的实验。文章对 dreaming 的态度相对克制：它把"只靠记录搜索"列为合理选项（§10¶3），也报告了 wiki 无用甚至过大的情形（§6¶7）。

## 可验证的预测

原文没有带时间的预测，所以本节不列表。下面几条没有时间或只给了方向：

- 记忆系统会随着 Claude 变强而演化（§10¶4）。
- 可能需要把 dreaming 集中到容易变化的信息上，或按访问频率调节 dreaming 的节奏（§10¶2）。
