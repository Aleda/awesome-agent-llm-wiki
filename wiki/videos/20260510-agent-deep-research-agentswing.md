---
title: "[Agent上下文管理] 阿里通义新论文-AgentSwing-动态选择最合适的上下文管理策略（简介附链接+总结）"
type: video
summary: B 站对 AgentSwing 的 8 分钟中文讲解，补充了与 AgentFold 的层级对比和延迟代价
topics: [context]
aliases: []
added: 2026-11-28
date: 2026-05-10
url: https://www.bilibili.com/video/BV1hn5E6kEdW/
source_dir: sources/videos/agent-deep-research/20260510-BV1hn5E6kEdW
venue: Bilibili
duration: 8
by:
  - { name: Agent智能体深度研究院, role: speaker }
relations:
  - { source: papers/202603-agentswing, rel: explains }
---

## 新认知

- **讲者把 AgentSwing 和 AgentFold 放在不同层级：AgentFold 改的是模型本身的主动折叠能力，AgentSwing 是不要求重训的测试时外部控制框架（[00:06:12]）**；论文只把 AgentFold 列为对比的搜索 agent（[论文页](../papers/202603-agentswing.md) Tab. 1），这一分层是讲者的归纳，见[前瞻式上下文策略路由](../concepts/lookahead-context-routing.md#设计空间)。
- **讲者提醒并行分支在低延迟场景仍是负担：每次触发多个分支都要前瞻几轮，瞬时计算量更高（[00:06:12]–[00:07:13]）**；论文只按累计 token 认为开销可控（[论文页](../papers/202603-agentswing.md) §4.3¶6），没有报告延迟，对应[前瞻式上下文策略路由](../concepts/lookahead-context-routing.md#开放问题)。
- 讲者认为候选分支如果只是程度相近的压缩，路由再聪明也拿不到互补收益，所以候选策略的多样性和路由同样重要（[00:07:13]）；这与论文附录的组合实验一致（[论文页](../papers/202603-agentswing.md) Fig. 8）。
- 讲者对工程实践的提炼是：长程搜索要同时关心能否搜到终点和到终点后会不会被历史噪声误导，只优化单点压缩可能看不到真正的失败来源（[00:06:12]）。

## 讲者的增量与偏差

### 增量

- 用 AgentFold 做对照，把"改模型内功"和"改运行时决策"分成两层（[00:06:12]）。论文局限一节提到把这些原则转成模型能力是更根本的方向（[论文页](../papers/202603-agentswing.md) §7¶1），但没有点名 AgentFold。
- 把低延迟场景的代价单独提出来（[00:06:12]–[00:07:13]），论文只用累计 token 和轮数论证开销（[论文页](../papers/202603-agentswing.md) Fig. 6）。
- 对 k=3 最好的解释，讲者在论文的"k 太大会触到长度上限"（[论文页](../papers/202603-agentswing.md) §4.3¶5）之外补了一句：前瞻要暴露趋势，但不能让分支偏离太远、让路由判断更混乱（[00:05:11]–[00:06:12]）。这是讲者的推测，论文没有实验。

### 与原文不符或无法核实之处

- 讲者报的数字都与论文表格一致，包括 GPT-OSS-120B 在 BrowseComp 上 39.5 到 60.0、消融里 k=1/3/5 的 52.5/60.0/55.0（[00:04:08]–[00:05:11]）。但讲者没有交代 BrowseComp 只用了随机 200 题、HLE 只用 500 道纯文本题（[论文页](../papers/202603-agentswing.md) §4.1¶1），听众容易把这些数字当成全量 benchmark 成绩。
- 讲者说"论文的对齐难例分析说"增益不是多花计算换来的（[00:05:11]）。论文的论据是平均轮数（[论文页](../papers/202603-agentswing.md) §4.3¶3），"计算"一词比论文的口径宽。
- 转录稿由 mlx-whisper 自动生成、未校对，专名有误识别：如 "Browse ComCom" 应为 BrowseComp，"Pass at Echai" 应为 Pass@1，"Keep Last End" 应为 Keep-Last-N，"汤蚁DR" 应为 Tongyi-DR，"Leave Crickets" 应为 live-crickets 案例（[00:01:00]、[00:02:07]、[00:04:08]）。

## 时间线

- （[00:00:00]）问题：上下文越长 agent 未必越聪明；核心观点是把上下文管理变成依赖状态的路由问题。
- （[00:01:00]）阿里通义实验室；成功率分解为搜索效率乘终端精度。
- （[00:02:07]）Keep-Last-N 与 Summary 仍是静态策略；AgentSwing 超阈值时并行生成三个分支，各前瞻 k 轮再由模型选。
- （[00:03:07]）Mando 案例：第 23 轮刚找到关键人物，Keep-Last-N 分支胜出。
- （[00:04:08]）live-crickets 案例：主轨迹卡在无法抽取的 PDF，路由选 Discard-All；实验设置与代表数字。
- （[00:05:11]）难例对齐分析与前瞻消融，k=3 最佳。
- （[00:06:12]）与 AgentFold 的层级对比；工程启发与并行分支的成本。
- （[00:07:13]）路由上限受模型判断能力限制；候选策略的多样性；总结。
- （[00:08:14]）一句话总结：让几种记忆方式各往前试几步再决定信哪条路。
