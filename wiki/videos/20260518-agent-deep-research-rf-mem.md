---
title: "[Agent记忆] ICLR26-RF-Mem-熟悉度驱动的快慢双路径记忆检索"
type: video
summary: B 站对 RF-Mem 的 9 分钟中文讲解，强调"按需慢"并把它和 MemGAS 放成检索层与索引层的互补
topics: [memory]
aliases: []
added: 2026-11-28
date: 2026-05-18
url: https://www.bilibili.com/video/BV1WuLH66EHg/
source_dir: sources/videos/agent-deep-research/20260518-BV1WuLH66EHg
venue: Bilibili
duration: 9
by:
  - { name: Agent智能体深度研究院, role: speaker }
relations:
  - { source: papers/202603-rf-mem, rel: explains }
---

## 新认知

- **讲者把 RF-Mem 和 MemGAS 放成两层：MemGAS 问记忆库内部怎么组织，RF-Mem 问面对这个查询怎么检索，工程上可以 MemGAS 提供结构、RF-Mem 在上面做按需调度（[00:07:10]）**；论文只在 MemoryBank 摘要索引上做过叠加（[论文页](../papers/202603-rf-mem.md) Tab. 4），没有在 MemGAS 上试过，见[按检索置信度自适应检索](../concepts/confidence-adaptive-retrieval.md#共识与分歧)。
- **讲者认为 RF-Mem 的关键不是慢，而是按需慢：一律走回忆会把所有问题当难题、延迟更高，一律稠密检索会把所有问题当简单题、召回不足（[00:04:08]）**，见[按检索置信度自适应检索](../concepts/confidence-adaptive-retrieval.md#定义)。
- 讲者对提升幅度的解读是：RF-Mem 不是用大成本换大幅分数，卖点是稳定、轻量、可插拔，多数情况保持接近一次检索的延迟，只在复杂查询上补召回（[00:06:09]）；这与论文页记录的"提升幅度小"一致（[论文页](../papers/202603-rf-mem.md) Tab. 2）。
- 讲者认为最值得借鉴的工程点是先问"这些结果够不够集中、够不够可信"，不够再加预算，这比固定 top-K 或固定多轮检索更符合真实产品约束（[00:07:10]）。
- 讲者转述了论文伦理部分的提醒：检索更强不等于可以无约束地记住和唤起一切，部署时要防止敏感信息被意外带回上下文（[00:08:16]）。

## 讲者的增量与偏差

### 增量

- 用产品场景解释两条路径："我之前说过常用哪种笔记工具"走快路径，"总结上个月讨论过的技术方案优缺点"走慢路径（[00:02:06]）。论文的例子是医疗决策类问题（[论文页](../papers/202603-rf-mem.md) Fig. 1）。
- 把 RF-Mem 和上一期 MemGAS 的关系讲成"改记忆怎么找，而不是怎么存"（[00:00:00]），以及上面的分层互补（[00:07:10]）。

### 与原文不符或无法核实之处

- 讲者说附录的敏感性分析显示中等 α 往往更稳（[00:03:07]）。论文的结论随指标而变：PersonaBench 上 Recall@5 在 α 约 0.3–0.6 最好，LongMemEval-M 上 Recall@5 随 α 增大下降、Recall@50 随 α 增大上升，作者认为没有一个取值在各深度都最好（论文附录 D.2、D.4）。"中等更稳"只对部分指标成立。
- 讲者说"PersonaMem 主实验用 B 等于 3，F 等于 2，并设置上下阈值"（[00:04:08]），与论文附录 B 一致；但没有提到 PersonaBench 和 LongMemEval 用了不同的 B、F，下阈值设成 0.0。
- 讲者报的数字都与论文表格一致：PersonaMem 32K 0.6350 对全量上下文 0.6129、稠密检索 0.5908，检索耗时 5.09ms 对 7.09ms，PersonaBench Recall@10 0.6071，LongMemEval-S Recall@5 0.8186 对 0.7924（[00:05:08]–[00:06:09]）。
- 讲者说作者来自大连理工、香港城市大学、华为和中国科技大学（[00:00:00]），与论文署名一致；ICLR 2026 也与 arXiv 备注 "Accepted by ICLR 2026" 一致。
- 转录稿由 mlx-whisper 自动生成、未校对，专名有误识别："MemGuest"、"MemGas" 应为 MemGAS，"RFMem" 应为 RF-Mem，"LLFM" 应为 LLM，"Probe Retrieal" 应为 probe retrieval，"商" 应为熵，"后选" 应为候选，"BeamWise" 应为 beam width，"预值" 应为阈值，"EM" 应为 1M，"LongMemEvival" 应为 LongMemEval，"High DE" 应为 HyDE，"SearchOE" 应为 Search-o1，"换起" 应为唤起（[00:00:00]、[00:01:05]、[00:03:07]、[00:04:08]、[00:06:09]、[00:08:16]）。

## 时间线

- （[00:00:00]）从 MemGAS 的"怎么存"转到"怎么找"；快路径与慢路径的核心主张；论文身份。
- （[00:01:05]）双加工理论；一次 top-K 对应熟悉感；医疗例子；探针检索与两个信号。
- （[00:02:06]）均值和熵如何决定路线；笔记工具与技术方案两个产品例子。
- （[00:03:07]）慢路径在嵌入空间里聚类、混合查询；α 的作用；束宽与扇出。
- （[00:04:08]）最大轮数；按需慢；三个数据集和基线。
- （[00:05:08]）PersonaMem 准确率与检索耗时；PersonaBench 检索。
- （[00:06:09]）LongMemEval 检索；提升幅度的解读；三类叠加实验。
- （[00:07:10]）与 MemGAS 的互补；工程借鉴；三条边界。
- （[00:08:16]）隐私风险；一句话总结。
