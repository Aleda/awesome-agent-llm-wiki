---
title: "Claude的记忆系统有多先进？Memory、Dreaming如何让AI真正拥有长期记忆？（AI变局，英文演讲）"
type: video
summary: Anthropic 的 Lance 讲千个 agent 靠 Git 和数据库协作，以及 dreaming 如何整理记忆
topics: [memory, agent]
aliases: [Claude 的记忆系统有多先进]
added: 2026-12-07
date: 2026-11-27
url: https://www.bilibili.com/video/BV1orsv6tEyK/
source_dir: sources/videos/ai-bianju/20261127-BV1orsv6tEyK
venue: Bilibili
duration: 18
by:
  - { entity: anthropic, role: org }
  - { name: Lance, role: speaker }
relations:
  - { source: blogs/20261106-anthropic-components-of-agent-memory, rel: explains }
---

## 新认知

- **讲者认为 agent 写记忆时是短视的：只顾眼前任务里什么要紧，而记忆要成为一份前后一致、不冗余的整体，这个矛盾靠会话外的 dreaming 来解（[00:07:22]）**，见[睡眠期记忆整合](../concepts/sleep-time-consolidation.md#设计空间)。
- **讲者认为越强的模型越知道什么值得记：CL-Bench 上 Sonnet 4.6 带记忆几乎没有收益，模型越新收益越大，而且实验只告诉模型有一个记忆目录、没有任何记忆提示（[00:09:34]–[00:10:38]）**，见[记忆笔记](../concepts/memory-notes.md#共识与分歧)。
- **讲者把 dreaming 的作用归为三种：改正错误记忆、补上知识里的缺口、建 wiki 这类新的表示（[00:17:11]）**，见 [agent 维护的知识 wiki](../concepts/agent-maintained-wiki.md)。
- **讲者认为一千个 agent 只靠 Git 和一个 SQL 数据库就能分工完成长程任务：主 agent 在运行 5 分钟后自己建了几张用来公告、分工、留笔记和登记进度的表，全程约 30 小时（[00:03:08]–[00:04:14]、[00:04:14]）**。
- 讲者认为强模型写的记忆质量更高，是经过验证的陈述或对数据库状态的预测，早期模型写的记忆质量较低（[00:10:38]）。
- 讲者用宝可梦的例子说明记得多不等于记得好：Sonnet 3.7 的记忆目录很大、不分轻重，游戏进度远不如目录更紧凑的 Fable 5（[00:10:38]–[00:11:41]），见[记忆笔记](../concepts/memory-notes.md#设计空间)。

## 讲者的增量与偏差


### 增量

- **多 agent 形式化证明**。视频前约 6 分钟讲的内容 blog 里没有：9 月 Anthropic 用十几个 agent、专门的证明编排平台和一位研究者的支持，把 FLT 的证明形式化；这次改用约一千个 Fable 2 agent，不给专门的编排平台，也不靠人引导方向（[00:02:05]）。每个 agent 有独立的沙箱，只能访问 Git 和一个 SQL 数据库，另有实时和每 10 分钟一次离线的监控（[00:03:08]）。提示只指定一个主 agent 和 999 个辅助 agent，并告诉它们 Git、数据库和题目（[00:03:08]）。证明共 60 条陈述，主 agent 随进展把 agent 重新分配到不同部分（[00:05:16]）。讲者由此认为，agent 已经能在很少的脚手架下完成很长程的任务（[00:05:16]）。
- **记忆材料由低到高的排列**。讲者把会话记录排在最底层，说其中真正要紧的信息只占很小一部分，所以才有记忆笔记；dreaming 则在记录和笔记之上再加工（[00:12:47]）。blog 也讲了这几类材料，但没有用这种从低到高的讲法（[blog 页](../blogs/20261106-anthropic-components-of-agent-memory.md) §5¶2、§1¶3、§6¶1、§7¶1）。
- **讲者把问题归结为显著性判断**：更好的模型对"什么值得记"有更好的直觉，写下的东西更紧凑，也更会读回记忆（[00:11:41]）。

### 与原文不符或无法核实之处

- 讲者说这个形式化"原本预计要很多年"（[00:06:20]）。这句话在 blog 里没有对应，本库也没有其他来源可以核对。
- 讲者说 Stainless 语料只用搜索时得分约 53%（[00:16:02]），与 blog 一致（[blog 页](../blogs/20261106-anthropic-components-of-agent-memory.md) §6¶4）。讲者只说"加的 dreaming 越多，wiki 越好"，没有给出具体数字；blog 给出的是会话数从 2 增加到 128 时，25 题的得分率从 13% 升到 48%（[blog 页](../blogs/20261106-anthropic-components-of-agent-memory.md) §6¶3）。
- 讲者说 Fable 5 在宝可梦里比 Sonnet 3.7 走得远得多（[00:11:41]）。blog 报告的是 Fable 5 拿到 4 枚徽章、Sonnet 3.7 拿到 1 枚（[blog 页](../blogs/20261106-anthropic-components-of-agent-memory.md) §3¶2、§3¶3），没有说明"走得远"对应游戏里的哪一处进度。
- 讲者说 CL-Bench 的任务是关于一个数据库的 40 道题（[00:08:27]）。blog 只说每道题在新的会话里开始，没有写题数（[blog 页](../blogs/20261106-anthropic-components-of-agent-memory.md) §2¶4），题数无法核实。
- 讲者说主 agent 在运行 5 分钟后建了那几张表（[00:03:08]）、整个运行约 30 小时（[00:04:14]）。这些来自 blog 之外的那部分演讲，本库没有书面来源可以核对。
- 视频标题和简介只讲了记忆这一半，没有提前半段的多 agent 内容。
- 转录稿由 mlx-whisper 自动生成、未校对，专名有误识别："Anthropoc" 应为 Anthropic，"Fable 5.2""Fable 2""Fable 5" 是讲者口中的模型名，转录未必准确，"Matz-Latheorem" 应为 Fermat's Last Theorem，"ProofToMe""prove to me" 是那个证明编排平台的名字，拼写无法核实，"Lagrange tunnel" 是证明里一条较难陈述的名字，拼写无法核实，"Cloud""Claw" 应为 Claude，"Cloud Pay Pokemon" 应为 Claude plays Pokémon，"domain civic" 应为 domain-specific（[00:00:00]–[00:17:11]）。

## 时间线

- （[00:00:00]）开场；用 FLT 的形式化引出多 agent：Andrew Wiles 用 7 年给出证明，之后有人用 Lean 逐步验证。
- （[00:01:00]）9 月的结果：十几个 agent，加专门的编排平台和一位研究者的支持。
- （[00:02:05]）这次的问题：换成约一千个 agent，不用专门的编排平台，也不靠人引导。
- （[00:03:08]）环境：每个 agent 一个沙箱，只能访问 Git 和一个 SQL 数据库；提示只定一个主 agent 和 999 个辅助 agent；主 agent 5 分钟后自己建了几张表。
- （[00:04:14]）agent 如何用这几张表协作；运行约 30 小时；较难的陈述由 agent 自己拆出任务树。
- （[00:05:16]）60 条陈述逐步完成，agent 随进展重新分工；讲者的结论。
- （[00:06:20]）从多 agent 转到记忆。
- （[00:07:22]）记忆的矛盾：写的时候只顾眼前，用的时候需要一份一致的整体；引用 blog 开头的 Kierkegaard。
- （[00:08:27]）人脑的类比：海马体在睡眠时回放，把经验整理成长期知识；CL-Bench 的设置。
- （[00:09:34]）不同模型带记忆的收益：Sonnet 4.6 几乎没有收益；实验没有任何记忆提示。
- （[00:10:38]）强模型的记忆质量更高；宝可梦里两个模型的记忆目录对比。
- （[00:11:41]）更好的模型更知道什么值得记；引出 dreaming。
- （[00:12:47]）会话记录、记忆笔记和 dreaming 的关系；dreaming 能把某些记忆提到每次会话自动加载的位置。
- （[00:13:53]）宝可梦里一条记错位置的笔记让 Claude 反复退回，dreaming 改正后得以继续。
- （[00:14:57]）Stainless 公司语料：25 道题，让 Claude 建 wiki 来回答。
- （[00:16:02]）只搜索约 53%；dreaming 越多 wiki 越好；wiki 和搜索一起用更好。
- （[00:17:11]）dreaming 补上 wiki 里缺失的页面并建索引；总结三种作用。
- （[00:18:17]）结尾。这一段转录是重复的无意义句子，应为片尾音乐或掌声。
