---
title: "[Agent记忆] Anthropic公开Claude记忆架构：用Dreaming回查记录，修正笔记并整理知识页"
type: video
summary: B 站对 Anthropic 记忆 blog 的 12 分钟问答式讲解，把记忆讲成四层，并补了几组正文里没有的图中数字
topics: [memory]
aliases: []
added: 2026-11-28
date: 2026-11-11
url: https://www.bilibili.com/video/BV1KoW16NEBf/
source_dir: sources/videos/agent-deep-research/20261111-BV1KoW16NEBf
venue: Bilibili
duration: 12
by:
  - { name: Agent智能体深度研究院, role: speaker }
relations:
  - { source: blogs/20261106-anthropic-components-of-agent-memory, rel: explains }
---

## 新认知

- **讲者把文中的记忆材料归纳成四层：可搜索的完整会话记录、Claude 写的笔记、互相链接的 wiki、每次新会话自动加载的少量上下文，模型可以从上层的提示一路回查到原始记录（[00:02:09]）**，见[睡眠期记忆整合](../concepts/sleep-time-consolidation.md#设计空间)。
- **讲者强调 dreaming 不是把记录一层层往上搬，而是在各层之间来回整理：冲突时回查记录改写笔记，重复时合并，常用线索上提，细节下放只留链接（[00:02:09]）。**
- 讲者认为"少给强模型加死规则"和"合同任务靠改指令解决"并不矛盾：指令应说明任务需要什么、什么信息丢了会出事，其余怎样保留交给模型（[00:08:30]–[00:09:34]），见 [agent 维护的知识 wiki](../concepts/agent-maintained-wiki.md#共识与分歧)。
- **讲者认为给自己的 agent 加这套记忆，最该算的是总账：在线写笔记占注意力、后台整理要调用模型，查询时省下的 token 要和建 wiki 的成本放在一起比（[00:10:34]）。**
- 讲者建议先只保留可搜索的原始记录和一个短索引，再根据实际出现的错误决定哪些笔记要回查、哪些主题值得建 wiki（[00:10:34]）。
- 讲者给出的评判标准：记忆变好不看文件变多，而看过去的经验能否改善下一次行动、旧笔记错了能否找到依据改正（[00:11:35]）。

## 讲者的增量与偏差

### 增量

- "四层"的归纳是讲者的整理（[00:02:09]）。原文分别讲了原始会话记录（[blog 页](../blogs/20261106-anthropic-components-of-agent-memory.md) §5¶2）、记忆笔记（[blog 页](../blogs/20261106-anthropic-components-of-agent-memory.md) §1¶3）、wiki（[blog 页](../blogs/20261106-anthropic-components-of-agent-memory.md) §6¶1）和自动加载的顶层（[blog 页](../blogs/20261106-anthropic-components-of-agent-memory.md) §7¶1），但正文没有用"四层"这个说法。
- 讲者把本期和系列里的 GAM、LLM wiki、ChatGPT Dreaming 三期放在一起：GAM 讲接到问题后回完整历史里研究，LLM wiki 讲持续整理知识页，ChatGPT Dreaming 讲偏好和长期项目的更新，本期把任务经验怎样进入这些材料讲得更具体（[00:09:34]–[00:10:34]），见 [GAM](../papers/202511-gam.md)、[OpenAI Dreaming](../blogs/20260604-openai-dreaming.md)。

### 与原文不符或无法核实之处

- 讲者报了几组平均奖励：CL-Bench 上 Opus 5 从无记忆的 0.564 升到有记忆的 0.828（[00:03:12]），Sonnet 4.6 在被要求先读记忆、检验猜想后从 0.364 升到 0.641（[00:04:15]–[00:05:20]）。这些数字在原文的图里，本库缓存的正文只说"接近翻倍"（[blog 页](../blogs/20261106-anthropic-components-of-agent-memory.md) §4¶4），无法核实。0.641/0.364 约为 1.76 倍，与"接近翻倍"大致相符。
- 讲者说某项任务的 wiki 文字量长到原始文档的 1.77 倍（[00:07:26]）。原文正文只说 wiki 比文档本身还大（[blog 页](../blogs/20261106-anthropic-components-of-agent-memory.md) §6¶7），倍数无法核实。
- 讲者说 Fable 5 "总共 10 个文件"（[00:04:15]）。原文是 9 个文件加一个顶层的 `global.md`（[blog 页](../blogs/20261106-anthropic-components-of-agent-memory.md) §3¶3），合计 10 个，与原文一致。
- 讲者说未经修正的记忆和完全没有记忆的两组都没有到达下一座城市（[00:05:20]）。原文正文只报告了未修正笔记的那次运行没有到达 Cerulean City（[blog 页](../blogs/20261106-anthropic-components-of-agent-memory.md) §5¶6），"无记忆组"的结果正文里没有，无法核实。
- 讲者说 Mt. Moon 的修正是 dreaming "重新读取产生这条笔记时的会话记录"（[00:05:20]），与原文一致（[blog 页](../blogs/20261106-anthropic-components-of-agent-memory.md) §5¶5）。
- 讲者报的 Stainless 实验数字（约 35 万文件、约 4.2 亿 token、128 个会话、54% → 61%、单用搜索 53%、每题省约 2 万 token）和合同任务数字（57 项里留下 41 项，重建后全部满足），都与原文一致（[blog 页](../blogs/20261106-anthropic-components-of-agent-memory.md) §6¶2、§6¶4、§8¶4、§8¶6）。
- 转录稿由 mlx-whisper 自动生成、未校对，专名有误识别："Cloud" 应为 Claude，"绘画" 应为会话，"网上" 应为往上，"Sonet" 应为 Sonnet，"墙模型" 应为强模型，"越剑山" 应为月见山（Mt. Moon），"调回" 应为掉回，"原始记忆内组" 应为原始记忆那组，"追命" 应为 Dreaming，"番" 应为翻，"预料" 应为语料，"寄过" 应为记过，"强膜型" 应为强模型，"只计失败" 应为只记失败，"逐自" 应为逐字，"建议" 应为建 wiki（[00:00:00]–[00:10:34]）。

## 时间线

- （[00:00:00]）问题：笔记可能一开始就错、环境变化后过时；文章主旨和 dreaming 的作用。
- （[00:01:05]）dreaming 改什么：对照会话记录纠错、写成互链知识页、上提重要线索；文章身份与范围。
- （[00:02:09]）讲者归纳的四层记忆；dreaming 在层之间来回整理。
- （[00:03:12]）CL-Bench 数据库问答：每题新会话、只靠记忆目录；不同模型笔记质量的差别。
- （[00:04:15]）宝可梦：413 个文件对 10 个文件；规定只记失败反而失去收益；旧模型需要引导。
- （[00:05:20]）Mt. Moon 的错误笔记和 dreaming 的修正。
- （[00:06:25]）保留原始观察才能纠错；Stainless 文档的 wiki 实验。
- （[00:07:26]）wiki 加搜索最好；wiki 何时没用、过大；顶层只放少量线索。
- （[00:08:30]）合同条款：多 agent 互相覆盖，改指令后全部保留；指令与模型自主怎样分工。
- （[00:09:34]）第二轮整理修断链、补索引；与系列其他几期的关系。
- （[00:10:34]）落地时要算总账；先留原始记录和短索引。
- （[00:11:35]）怎样判断记忆真的在变好。
