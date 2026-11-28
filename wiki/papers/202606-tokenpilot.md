---
title: "TokenPilot: Cache-Efficient Context Management for LLM Agents"
type: paper
summary: 稳定提示词前缀、入口处精简工具输出、按残余价值保守清理历史，让上下文管理不打碎前缀缓存
topics: [context]
aliases: [TokenPilot]
added: 2026-11-28
date: 2026-06-15
url: https://arxiv.org/abs/2606.17016
source_dir: sources/papers/2606.17016
venue: EMNLP 2026 Findings
code: https://github.com/zjunlp/LightRSI
by:
  - { name: Zhejiang University, role: org }
  - { name: University of Electronic Science and Technology of China, role: org }
  - { name: Xi’an University of Electronic Science and Technology, role: org }
  - { name: HomologyAI, role: org }
  - { name: Buqiang Xu, role: author }
  - { name: Zirui Xue, role: author }
  - { name: Dianmou Chen, role: author }
  - { name: Chenyang Fu, role: author }
  - { name: Chiyu Wu, role: author }
  - { name: Caiying Huang, role: author }
  - { name: Chen Jiang, role: author }
  - { name: Jizhan Fang, role: author }
  - { name: Xinle Deng, role: author }
  - { name: Yijun Chen, role: author }
  - { name: Yunzhi Yao, role: author }
  - { name: Xuehai Wang, role: author }
  - { name: Jin Shang, role: author }
  - { name: Gong Yu, role: author }
  - { name: Ningyu Zhang, role: author }
relations:
  - { concept: cache-aware-context-management, rel: proposes, note: 用占位符和工具定义后移让提示词前缀逐字节一致，入口处按规则精简工具输出并可按哈希取回原文，历史片段在残余价值耗尽后才成批清理 }
  - { concept: prompt-compression, rel: challenges, note: 按缓存命中计价时，LLMLingua-2 一类文本压缩省钱有限且掉分；Claw-Eval 连续模式下 LLMLingua-2 比不做管理还贵 }
  - { concept: lookahead-context-routing, rel: challenges, note: 在 PinchBench 和 Claw-Eval 上，AgentSwing 不考虑缓存布局，两种模式下的花费都高于 TokenPilot，隔离模式下的分数还低于不做管理 }
  - { concept: suffix-cache-reuse, rel: supports, note: 从 harness 一侧给出同一判断：改动上下文布局会让前缀缓存失效，省下的 token 以重新预填的形式交回去 }
---

## 新认知

- **作者认为上下文管理要按实际花费而不是 token 数评价：删减、总结、换页会改变提示词布局，打碎前缀连续性，缓存失效带来的预填代价可以抵消文本精简的节省（§1¶3）**；所以文本稀疏和缓存对齐必须一起设计（§1¶4），见[缓存友好的上下文管理](../concepts/cache-aware-context-management.md)。
- **缓存命中是逐字节判断的，系统提示里几个随运行变化的字段（工作目录、时间戳、会话 ID）就足以让整段前缀作废；换成固定占位符后，PinchBench 的缓存命中率从 38.7% 升到 79.2%（§4.4¶2），隔离模式花费从 8.31 美元降到 4.35 美元（Tab. 4）**，见[缓存友好的上下文管理](../concepts/cache-aware-context-management.md#设计空间)。
- 子任务做完不等于历史该清：TokenPilot 在"进行中"和"可清理"之间加了"已完成"一档，只要片段对后续任务还有残余价值就保留它的缓存槽位（§3.3¶1）；去掉残余价值估计后，同一文件的后续任务每次都要从头重读（Fig. 7）。
- 清理要成批、保守地做：每轮都清理会让布局不断变化、缓存未命中上升（§4.5¶1），每 3 轮判断一次是作者测得的平衡点（Fig. 6）。
- 压缩要能撤销：工具输出的原文按内容哈希存进外部注册表，agent 发现缺细节时可以取回；去掉取回工具后分数从 80.9 降到 77.1，花费反而升到 4.03 美元，因为 agent 开始反复重试（§4.4¶5）。
- 文本级压缩在这一口径下不划算：作者报告 LLMLingua-2 一类方法降低了花费，但持续掉分（§4.2¶1），Claw-Eval 连续模式下 LLMLingua-2 花费 82.91 美元，高于不做管理的 81.52 美元（Tab. 2），这是对[提示词压缩](../concepts/prompt-compression.md#共识与分歧)的反例。
- 前缀稳定化只对支持前缀缓存的后端有用（§6¶2）；任务类别混杂、工具模式频繁切换时可复用的前缀变短（§6¶3），附录的混合流实验里不做管理的花费从 7.24 美元升到 21.16 美元（Tab. 1、Tab. 9）。

## 核心问题

长会话里 agent 的执行轨迹不断累积，推理成本随之上升（§1）。已有方法从减少内容出发：静态的 token 或句子压缩，以及折叠、换页、摘要、卸载到外部存储一类的动态管理（§1）。它们都在改写上下文的布局，而推理服务的前缀缓存要求前缀逐字节一致；作者把这归结为文本稀疏与缓存连续之间的权衡，优化目标是上下文效用与按缓存命中计价的成本之比（§2）。

## 核心洞察

成本的大头不在 token 数，而在缓存未命中的那部分 token：命中部分按很低的折扣价计费（§2）。所以应当在内容进入上下文之前就把布局定下来，之后尽量少动；必须删除时，等片段的价值彻底耗尽再一次性删（§1¶4）。

## 核心设计

1. **前缀稳定化**：把系统提示里随运行变化的字段换成固定占位符，把工具定义和模式挪到系统提示末尾，与保存原值的动态块放在一起，让前缀从第一轮起逐字节一致（§3.2¶3、Fig. 2）。
2. **观察精简**：工具返回内容进入上下文前，按规则去重、截断超长输出（保留开头 600 字符和结尾 400 字符的预览）、精简 HTML、降采样图片（§3.2）。原文按内容哈希存进外部注册表，可由取回工具恢复，被取回过的路径之后不再截断（§3.2¶4）；同一内容访问次数超过阈值时直接给全文（§3.2）。
3. **三态生命周期**：每个上下文片段处于进行中、已完成、可清理三种状态之一；有完成证据才转为已完成，残余价值为零才转为可清理（§3.3）。
4. **成批估计与一次性清理**：每 B 轮调用一次估计器，看完成证据和工具依赖模式更新状态，B=3（Fig. 6）；估计器是零样本的 Qwen3.5-35B-A3B，在整条 PinchBench 连续流上花费不到 0.03 美元（§3.3¶2）。

## 效果

所有方法的骨干模型都是 GPT-5.4-mini（§4.1¶2），缓存命中和未命中的 token 数取自服务商 API 返回的元数据（§4.1¶1）。连续模式让多个任务在同一会话里跑、历史跨任务保留，隔离模式每个任务结束即重置（§2）。

| 设置 | 基线 | 结果 | 锚点 |
|---|---|---|---|
| [PinchBench](../glossary.md#pinchbench)，连续模式 | 不做管理：79.2 分，7.24 美元 | 81.3 分，2.79 美元 | （Tab. 1） |
| PinchBench，隔离模式 | 不做管理：80.5 分，8.31 美元；最便宜的基线 MemoBrain 3.36 美元 | 81.0 分，3.22 美元 | （Tab. 1） |
| [Claw-Eval](../glossary.md#claw-eval)，连续模式 | 不做管理：63.4 分，81.52 美元；AgentSwing 62.2 分，15.63 美元 | 60.8 分，10.58 美元 | （Tab. 2） |
| Claw-Eval，隔离模式 | 不做管理：64.5 分，5.16 美元 | 63.1 分，2.27 美元 | （Tab. 2） |
| 逐级消融，PinchBench 连续模式 | 不做管理：未命中 5.943M token，7.24 美元 | 加入口层：未命中 1.589M，4.22 美元；再加生命周期清理：2.79 美元 | （Tab. 3） |
| 只加占位符，PinchBench 隔离模式 | 8.31 美元 | 4.35 美元；再加观察精简 2.87 美元；去掉取回工具 77.1 分、4.03 美元 | （Tab. 4） |
| 混合类别连续流，PinchBench | 不做管理：68.77 分，21.16 美元；Keep-Last-N 8.73 美元 | 69.10 分，4.83 美元 | （Tab. 9） |

## 局限与疑点

### 作者承认的

- 估计器在交互模式模糊或稀疏时可能误判片段状态，频率阈值和批大小 B 要按部署环境调（§6）。
- 前缀稳定化依赖后端支持前缀缓存（§6¶2）。
- 连续模式把同类任务排在一起跑；类别混杂的任务流前缀复用率会更低（§6¶3）。

### 本库判断的

- 主表的连续模式是按类别分组的。附录换成打乱顺序的混合流后，所有方法都贵得多，不做管理从 7.24 美元升到 21.16 美元（Tab. 1、Tab. 9）。TokenPilot 仍最便宜，但主表的"降 61%"依赖任务排序，真实用户的会话更接近混合流。
- Claw-Eval 连续模式的分数下降不小：60.8 对不做管理的 63.4（Tab. 2），作者的表述是"保持有竞争力"，实际是用 2.6 个点换 87% 的花费。
- 只用了一个骨干模型 GPT-5.4-mini 和它的价格（命中 0.075、未命中 0.75、输出 4.50 美元每百万 token，论文附录 A.2）；命中折扣越小，前缀稳定化的收益越小。
- AgentSwing 在这里按 200K 窗口、触发比例 0.2 配置（论文附录 A.3），任务也不是它针对的长程网页搜索，作为基线的结果不能直接推到它原本的场景。
- 论文的 Limitations 在结论之后、没有编号，本库在 anchors.md 里把它记在 §6 下（§6¶2、§6¶3）。arXiv comment 写作 EMNLP 2026 Findings。

## 与其他工作的关系

- 与[后缀缓存复用](../concepts/suffix-cache-reuse.md)：两者针对同一个问题，即改写上下文让前缀缓存失效。CLM 在服务端改造缓存，编辑后复用留存后缀的旧缓存（[CLM](./202609-context-language-models.md) §4.3¶1）；TokenPilot 不改服务端，在 harness 一侧尽量不改布局。作者也指出前缀稳定化救不回固定窗口截断后移位的那部分历史（§4.4¶3），这正是 SCR 想复用的部分。
- 与[频繁上下文压缩](../concepts/frequent-context-compaction.md)：NVIDIA 论文的成本表显示压缩后缓存命中下降（[NVIDIA 论文](./202611-you-dont-need-long-context.md) Tab. 3），与本文的判断方向一致；本文的 Summary、Keep-Last-N 基线即这一类做法。
- 与 [AgentSwing](./202603-agentswing.md)：本文把它当作动态管理基线，指出它优化的是效率与精度的权衡，不考虑缓存布局（Tab. 1、Tab. 2）。见[前瞻式上下文策略路由](../concepts/lookahead-context-routing.md#共识与分歧)。
- 与[结构化执行状态](../concepts/structured-execution-state.md)：SKILL.state 每步重建提示词，只保留不可变的技能说明作为稳定前缀；本文保留历史、只在入口和退出两端动手，两者对"历史该不该留在上下文里"的回答不同。
