---
title: "[上下文管理] EMNLP26-浙大爆火论文TokenPilot-缓存友好的上下文管理，长会话成本降87%"
type: video
summary: B 站对 TokenPilot 的 12 分钟中文讲解，强调"看花了多少钱而不是省了多少 token"
topics: [context]
aliases: []
added: 2026-11-28
date: 2026-09-04
url: https://www.bilibili.com/video/BV19Btf6bEUa/
source_dir: sources/videos/agent-deep-research/20260904-BV19Btf6bEUa
venue: Bilibili
duration: 12
by:
  - { name: Agent智能体深度研究院, role: speaker }
relations:
  - { source: papers/202606-tokenpilot, rel: explains }
---

## 新认知

- **讲者给出一条评价上下文管理的检查项：除了问删了什么、留了什么，还要问它动没动布局、缓存还在不在，因为 token 数只是账面，缓存命中率才是结算（[00:10:18]–[00:11:19]）**；这与论文"按实际花费评价"的主张一致（[论文页](../papers/202606-tokenpilot.md) §1¶3），见[缓存友好的上下文管理](../concepts/cache-aware-context-management.md)。
- **讲者把 TokenPilot 放在几项工作中间：AgentSwing 管运行时选哪种压缩策略、LightMem 管长期记忆、Helium 在服务层做缓存复用，TokenPilot 补的是让 agent 的上下文管理本身对缓存友好（[00:09:16]–[00:10:18]）**；这一分工是讲者的归纳，见[前瞻式上下文策略路由](../concepts/lookahead-context-routing.md#共识与分歧)。
- 讲者强调 Claw-Eval 连续模式下的分数下降要看参照系：花费差近 8 倍，而其他管理基线的分数大多也在 57 到 62 之间（[00:08:13]–[00:09:16]）；论文表格支持这一读法（[论文页](../papers/202606-tokenpilot.md) Tab. 2）。
- 讲者指出真实用户"东一榔头西一棒子"，主题和工具模式频繁切换，实验里同类任务排在一起跑的连续模式会高估缓存复用（[00:10:18]）；论文附录的混合类别实验印证了这一点（[论文页](../papers/202606-tokenpilot.md) Tab. 9），讲者没有提到这组实验。

## 讲者的增量与偏差

### 增量

- 用"已完成"状态的例子解释为什么做完不该立刻清：刚读完一份会议记录写摘要，下一个任务要提取其中的问答，清掉历史就得从头再读（[00:05:07]）。论文用同一类四任务会话做案例（[论文页](../papers/202606-tokenpilot.md) Fig. 7），讲者的说法更口语化。
- 补充了背景：作者团队即做 LightMem 的浙大课题组，TokenPilot 已集成进他们的开源项目（[00:01:00]）。论文脚注写的是集成进 LightRSI（[论文页](../papers/202606-tokenpilot.md) §1），见下一节。

### 与原文不符或无法核实之处

- 讲者说 TokenPilot 已集成进"LightMap 二"（[00:01:00]）。论文脚注写的是 LightRSI（github.com/zjunlp/LightRSI），"LightMap 二"可能是转录误识别，也可能是讲者记错。
- 讲者说命中缓存的 token 价格"大概只有全价的十分之一"（[00:01:00]）。这对论文所用的 GPT-5.4-mini 定价成立（命中 0.075、未命中 0.75 美元每百万 token，论文附录 A.2），换服务商后比例会变。
- 讲者介绍消融时说"Cash Miss 从 590 万 Token 砍到 159 万"（[00:09:16]），与论文 Tab. 3 的 5.943M 到 1.589M 一致；接着说"Cash Read 也少了 65%"，论文原文是缓存命中 token 从 26.716M 降到 8.551M（[论文页](../papers/202606-tokenpilot.md) §4.3¶2），"Read"指的就是命中部分。
- 讲者列的基线里有 "R"（[00:07:11]），论文的 10 个基线里没有这一项，可能是 LLMLingua-2 与 SelectiveContext 之间的误识别。
- 转录稿由 mlx-whisper 自动生成、未校对，专名有误识别："Token Pilots" 应为 TokenPilot，"prompt cash" 应为 prompt cache，"AirlMlingua2" 和 "LLM Alingua" 应为 LLMLingua-2，"Cloud Eval"、"Claude Eval" 应为 Claw-Eval，"Memories" 应为 MemOS 一类方法（[00:00:00]、[00:01:00]、[00:03:06]、[00:07:11]）。

## 时间线

- （[00:00:00]）问题：压缩省了 token 为什么成本没降；论文主张与 61%、87% 两个数字。
- （[00:01:00]）前缀缓存的计价；作者机构；静态压缩与动态记忆两类方法的盲区。
- （[00:02:05]）双粒度框架：入口的 Ingestion-Aware Compaction 和退出的 Lifecycle-Aware Eviction；前缀稳定化。
- （[00:03:06]）占位符与工具定义后移；观察精简；缓存命中率 38.7% 升到 79.2%。
- （[00:04:07]）工具模式抖动；按哈希存原文的取回机制；去掉取回工具的消融；三态生命周期。
- （[00:05:07]）"已完成"状态的必要性；估计器的两类信号。
- （[00:06:07]）每 3 轮成批判断；Qwen3.5-35B-A3B 零样本估计器；transcript.md 四任务案例。
- （[00:07:11]）对照组每次重读；两个 benchmark 与两种模式；10 个基线。
- （[00:08:13]）连续模式花费 7.24 到 2.79 美元、81.52 到 10.58 美元；Claw-Eval 分数下降。
- （[00:09:16]）逐级消融；与 Context Rot、AgentSwing、LightMem、Helium 的关系。
- （[00:10:18]）与 AgentSwing 对照；三条限制；总结。
- （[00:11:19]）评价标准从省了多少 token 换成实际花了多少钱。
