---
title: "AgentSwing: Adaptive Parallel Context Management Routing for Long-Horizon Web Agents"
type: paper
summary: 上下文超阈值时并行展开三种管理策略各走几步，再由模型选一条，长程网页搜索上超过所有单一策略
topics: [context]
aliases: [AgentSwing]
added: 2026-11-28
date: 2026-03-29
url: https://arxiv.org/abs/2603.27490
source_dir: sources/papers/2603.27490
venue: arXiv
code: https://github.com/Alibaba-NLP/DeepResearch
by:
  - { entity: alibaba, role: org }
  - { name: Zhaopeng Feng, role: author }
  - { name: Liangcai Su, role: author }
  - { name: Zhen Zhang, role: author }
  - { name: Xinyu Wang, role: author }
  - { name: Xiaotian Zhang, role: author }
  - { name: Xiaobin Wang, role: author }
  - { name: Runnan Fang, role: author }
  - { name: Qi Zhang, role: author }
  - { name: Baixuan Li, role: author }
  - { name: Shihao Cai, role: author }
  - { name: Rui Ye, role: author }
  - { name: Hui Chen, role: author }
  - { name: Jiang Yong, role: author }
  - { name: Joey Tianyi Zhou, role: author }
  - { name: Chenxiong Qian, role: author }
  - { name: Pengjun Xie, role: author }
  - { name: Bryan Hooi, role: author }
  - { name: Zuozhu Liu, role: author }
  - { name: Jingren Zhou, role: author }
relations:
  - { concept: lookahead-context-routing, rel: proposes, note: 每次触发时把 Keep-Last-N、Summary、Discard-All 并行作用于同一段历史，各分支与环境再交互 k 轮，由模型看前瞻结果选一条继续 }
  - { concept: frequent-context-compaction, rel: supports, note: Discard-All 的上下文预算越小，结束时的答案越准；预算最大的无管理基线终端精度最低 }
---

## 新认知

- **作者认为长程任务的成功率要拆成两个量看：能否在资源耗尽前给出答案（搜索效率）和给出的答案对不对（终端精度），Pass@1 是两者的乘积，不是单一指标（§1¶4）**；不同上下文管理策略的差别就是在这两个量之间取舍，见[前瞻式上下文策略路由](../concepts/lookahead-context-routing.md#定义)。
- 上下文越大，终端精度越低：固定 400 轮、改变 Discard-All 的触发比例，两个模型的对齐终端精度都随上下文预算增大而下降（§2.2¶3），这给[频繁上下文压缩](../concepts/frequent-context-compaction.md#共识与分歧)提供了精度一侧的证据。
- 无管理基线是"高效率、低精度"的一端，它到达终点的任务更多，但终点状态更不可靠（§2.2¶4）；Discard-All 每次重置后单次尝试更难完成，靠多次重置补回效率（§2.2¶5），见[前瞻式上下文策略路由](../concepts/lookahead-context-routing.md#设计空间)。
- **单一策略从头用到尾是问题所在（§1¶3），作者把上下文管理改成一个依赖当前状态的路由问题：并行展开多种策略，各自前瞻几步，看真实环境反馈再选（§4.4¶3）**，即[前瞻式上下文策略路由](../concepts/lookahead-context-routing.md)。
- 收益来自前瞻而不只是"多准备几个候选"：随机选分支和不前瞻直接选都明显更差（§4.3¶4），前瞻深度 k=3 最好，k=5 可能触到上下文长度上限（§4.3¶5），见[前瞻式上下文策略路由](../concepts/lookahead-context-routing.md#共识与分歧)。
- 在触发管理的难例上，AgentSwing 的平均轮数接近偏效率的策略、远少于 Discard-All，作者据此认为增益不是靠多花交互换来的（§4.3¶3）；前瞻带来的额外 token 作者认为不大（§4.3¶6），但没有报告墙钟时间。
- 路由目前由 agent 模型自己完成，作者认为它未必最优，更强的专用路由器或验证器可能带来更多收益（§7¶2），见[前瞻式上下文策略路由](../concepts/lookahead-context-routing.md#开放问题)。

## 核心问题

长程网页搜索要几十到几百步，固定的上下文预算会在搜索完成前耗尽，现有方法在整条轨迹上反复使用同一种策略（§1¶3）。但轨迹的质量随时间变化：有时历史里有该保留的中间结构，有时被噪声、漂移和无效搜索占满，需要更激进的处理（§1）。本质上这是一个策略选择依赖状态的问题，静态策略只能占据效率和精度权衡曲线上的一个固定点（Fig. 3）。

## 核心洞察

只看压缩后的上下文，很难判断它会把 agent 带向哪里；让每个候选分支在真实环境里先走几步，后果就暴露出来了：是继续困在旧错误里、保住了新线索，还是从失败路径里重新开始（§3¶5）。

## 核心设计

1. **效率与精度分解**：把任务成功写成搜索效率 η 和终端精度 ρ 的乘积（§2.1），并在各策略都完成的任务子集上报告对齐终端精度，让不同策略可比（§2.1）。
2. **三种候选策略**：Keep-Last-N 只保留最近 N=5 轮；Summary 把历史压成摘要，上下文变成"原问题 + 摘要"；Discard-All 丢掉全部历史，只留原问题（§3）。三者覆盖了保留局部线索、保留整体结构和彻底重开三种极端。
3. **并行触发**：当前上下文超过最大长度的比例 r 时触发，GPT-OSS-120B 用 r=0.2，另两个模型用 r=0.4（§4.1¶5），三种策略同时作用于同一段原始历史（§3）。
4. **前瞻路由**：每个分支再与环境交互 k 轮，然后把候选延续和原始上下文一起交给 agent 模型，由它选出最有希望的一条成为新主线，其余丢弃（§3¶5、Fig. 4）。默认两阶段用同一个模型（§4.1）。

## 效果

全部结果在 128K 最大上下文、400 轮交互上限下取得；BrowseComp 只用随机抽取的 200 题，HLE 用 500 道纯文本题（§4.1¶1）。

| 设置 | 基线 | 结果 | 锚点 |
|---|---|---|---|
| [BrowseComp](../glossary.md#browsecomp)，GPT-OSS-120B | 无管理 39.5；最强单一策略 Keep-Last-N 52.5 | 60.0 | （Tab. 1） |
| BrowseComp，DeepSeek-V3.2 | 无管理 43.5；Discard-All 58.0 | 62.5 | （Tab. 1） |
| [BrowseComp-ZH](../glossary.md#browsecomp-zh) / [HLE](../glossary.md#hle)，DeepSeek-V3.2 | Discard-All 70.2 / Summary 43.5 | 71.3 / 44.4 | （Tab. 1） |
| BrowseComp，[Tongyi DeepResearch](../glossary.md#tongyi-deepresearch) 30B-A3B | 无管理 48.0；Discard-All 58.0 | 60.5 | （Tab. 1） |
| 难例对齐子集，GPT-OSS-120B | Discard-All Pass@1 28.7%，平均 297.2 轮 | 41.8%，平均 190.3 轮 | （Tab. 2） |
| 路由消融，GPT-OSS-120B，BrowseComp | 随机 51.0；不前瞻 50.0；k=1 52.5；k=5 55.0 | k=3 60.0 | （Tab. 3） |

## 局限与疑点

### 作者承认的

- AgentSwing 是测试时的外部控制机制，更根本的方向是把这些原则变成模型本身的能力（§7¶1）。
- 路由由 agent 模型自己做，可能不是最优（§7¶2）。
- 前瞻深度过大可能超出模型的最大长度（§4.3¶5）。

### 本库判断的

- 每次触发要多跑三个分支、每支 k 轮；作者只给了累计 token 与轮数的散点图（Fig. 6），没有报告墙钟时间和并发开销，低延迟场景的代价不清楚。
- HLE 上的提升很小：GPT-OSS-120B 从最好的单一策略 34.4 到 35.1，Tongyi-DR 从 32.7 到 33.1（Tab. 1），主要收益集中在 BrowseComp 一类搜索任务。
- BrowseComp 结果来自 200 题子集（§4.1¶1），单题约 0.5 个点，消融里几个点的差距统计上不算稳。
- Summary 一律由 GPT-OSS-120B 写摘要（§4.1），换成更强的摘要模型后静态 Summary 的位置可能变化。
- 附录里策略转移矩阵随模型不同（Fig. 9），说明路由行为依赖骨干模型的偏好，换模型后要重新看。

## 与其他工作的关系

- 与[频繁上下文压缩](../concepts/frequent-context-compaction.md)：NVIDIA 的论文用单一的阈值压缩策略（[NVIDIA 论文](./202611-you-dont-need-long-context.md) §2.4.1），本文认为任何单一策略都只占权衡曲线上的一个点（Fig. 3）。两篇都观察到小上下文更准，本文用 Discard-All 的预算扫描给出直接证据（§2.2¶3）。
- 与[模型自管理上下文](../concepts/model-managed-context.md#设计空间)：AgentSwing 的候选动作由人预先定义，模型只在三个分支的前瞻结果之间选，属于"模型在预定义动作里选"一类；区别是选择依据真实的后续交互，不只看当前上下文。
- 与 TokenPilot：后者把 AgentSwing 当作基线，指出它不考虑缓存布局，在 Claw-Eval 连续模式下花费 15.63 美元，高于 TokenPilot 的 10.58 美元（[TokenPilot](./202606-tokenpilot.md) Tab. 2），见[缓存友好的上下文管理](../concepts/cache-aware-context-management.md)。
