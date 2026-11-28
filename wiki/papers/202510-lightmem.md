---
title: "LightMem: Lightweight and Efficient Memory-Augmented Generation"
type: paper
summary: 仿人类三段记忆：入口先压缩和按主题切分，攒够再总结，在线只追加，冲突整合放到离线并行做
topics: [memory]
aliases: [LightMem]
added: 2026-11-28
date: 2025-10-21
url: https://arxiv.org/abs/2510.18866
source_dir: sources/papers/2510.18866
venue: ICLR 2026
code: https://github.com/zjunlp/LightMem
by:
  - { name: Zhejiang University, role: org }
  - { name: National University of Singapore, role: org }
  - { name: Nanjing University, role: org }
  - { name: Jizhan Fang, role: author }
  - { name: Xinle Deng, role: author }
  - { name: Haoming Xu, role: author }
  - { name: Ziyan Jiang, role: author }
  - { name: Yuqi Tang, role: author }
  - { name: Ziwen Xu, role: author }
  - { name: Shumin Deng, role: author }
  - { name: Yunzhi Yao, role: author }
  - { name: Mengru Wang, role: author }
  - { name: Shuofei Qiao, role: author }
  - { name: Huajun Chen, role: author }
  - { name: Ningyu Zhang, role: author }
relations:
  - { concept: sleep-time-consolidation, rel: proposes, note: 在线只把新条目带时间戳直接插入；离线时给每条记忆按相似度和"只许更晚的条目更新更早的"约束建更新队列，各队列互不依赖，可以并行调用 LLM 更新 }
  - { concept: memory-consolidation, rel: challenges, note: 作者认为在线硬更新会把相关但不矛盾的新旧信息误判为冲突并删掉旧条目，造成无法恢复的信息丢失；只做软更新的 LightMem 在 LongMemEval 上已高于 A-MEM 和 Mem0 }
  - { concept: prompt-compression, rel: applies, note: 用 LLMLingua-2 把每轮对话按 token 保留概率压缩后再进记忆管线；压缩率 50%–80% 时问答效果与不压缩相当 }
  - { source: papers/202502-a-mem, rel: responds }
---

## 新认知

- **作者认为记忆系统最贵、最容易出错的一步是在线更新：测试时严格实时更新带来很大延迟（§2.2¶4），LLM 还可能把相关但不矛盾的两条信息当成冲突而删掉旧的，造成无法恢复的丢失（§5.6¶1）**，见[睡眠期记忆整合](../concepts/sleep-time-consolidation.md#定义)。
- **把整合从在线推理里拆出去：在线只做带时间戳的追加，离线"睡眠"时再去重、合并、消解冲突，更新不再增加交互延迟（§1¶5）**，见[睡眠期记忆整合](../concepts/sleep-time-consolidation.md#设计空间)。
- **离线更新可以并行：每条记忆有自己的更新队列，队列之间互不依赖，所以总延迟不是简单地从在线搬到离线（§3.3¶2）。**
- 进记忆管线之前先删 token：对话里大量寒暄和重复，先用 LLMLingua-2 压缩，压缩率 50%–80% 时问答效果与不压缩相当（§5.3¶1），见[提示词压缩](../concepts/prompt-compression.md)。
- 按主题而不是按固定窗口切分再总结，既减少 LLM 调用又不混主题（§3.2¶1）；去掉主题切分，GPT 上准确率掉 6.3%、Qwen 上掉 5.4%（§5.4¶2）。
- 成本和准确率不同向：短时记忆缓冲区越大调用越省，但准确率不单调，最优值要按模型和压缩率调（§5.5¶1）。

## 核心问题

主流记忆系统对每一轮对话都调一次 LLM 总结或抽取，再对每条新条目检索近邻、在线决定增删改（§2.1）。三处浪费叠在一起：原始对话里冗余 token 直接进管线；按轮次或固定窗口切分，主题容易混在一起；更新和遗忘在推理时串行执行，延迟随轮数累积（§1¶3、§2.2）。本质上这是把记忆维护的全部成本压在了在线路径上。

## 核心洞察

人的记忆按 Atkinson–Shiffrin 模型分感官、短时、长时三段，入口先过滤，长时记忆的巩固在睡眠时进行。作者据此认为，记忆系统也不必在每次交互时把整合做完：在线只要能把新信息存下来并检索到就够了，昂贵的整合可以推到离线（§1¶5）。

## 核心设计

1. **Light1 感官记忆，预压缩**：把压缩当作逐 token 的保留或丢弃二分类（§3.1¶2），默认用 LLMLingua-2，保留概率低于第 r 分位的 token 丢掉。附加模型显存不到 2GB（§5.3¶1）。
2. **Light1 主题切分**：感官缓冲区满了就切分主题，边界取注意力局部峰值和相邻轮次相似度骤降两组边界的交集（§3.1¶3），以减少注意力 sink 造成的假边界。附录 C.1 说明实现上只用用户的句子来算。
3. **Light2 主题感知的短时记忆**：按 {主题, 对话轮} 存进短时缓冲区，token 数到阈值 th 才调一次 LLM 给每个主题写摘要，摘要、原始轮次和摘要 embedding 一起写入长时记忆（§3.2）。按主题约束输入粒度，调用次数最少而总结仍准（§3.2¶1）。
4. **Light3 在线软更新**：测试时新条目直接带时间戳插入长时记忆，不做在线冲突处理（§3.3）。
5. **Light3 离线并行更新**：触发更新时，为每条记忆检索 top-k 相似条目组成更新队列，只允许时间更晚的条目更新更早的（§3.3¶1），各队列独立并行执行（§3.3¶2）。

## 效果

实验按轮次逐轮喂入对话（§5.1¶1）。效率只统计记忆库构建阶段的 LLM 调用，检索和回答阶段各方法设置相同、不计入（§5.1¶3）。准确率由 GPT-4o-mini 判定。

| 设置 | 基线 | 结果 | 锚点 |
|---|---|---|---|
| [LongMemEval](../glossary.md#longmemeval)-S 准确率，GPT-4o-mini，r=0.7、th=512，只软更新 | A-MEM 62.60；Naive RAG 61.00；全文 56.80；Mem0 53.61 | 68.64 | （Tab. 2） |
| 同上，加离线并行更新后 | 只软更新 68.64 | 67.07 | （Tab. 2） |
| 同上，构建阶段总 token / 调用次数 / 耗时（只软更新） | A-MEM 1,605.81K / 986.55 / 5,132.06 秒 | 28.25K / 18.43 / 283.76 秒 | （Tab. 2） |
| LongMemEval-S 准确率，Qwen3-30B-A3B，r=0.6、th=768 | A-MEM 65.20；全文 54.80 | 软更新 70.20；离线更新后 65.14 | （Tab. 2） |
| LongMemEval-S 准确率，GLM-4.6 | Naive RAG 73.20；A-MEM 70.60 | 73.00–73.20 | （Tab. 2） |
| [LoCoMo](../glossary.md#locomo) 准确率，GPT-4o-mini，(0.8, 768) | 全文 71.83；A-MEM 64.16；Mem0 61.69 | 72.99 | （Tab. 3） |
| LoCoMo 准确率，Qwen3-30B-A3B，(0.8, 1024) | 全文 74.87；Naive RAG 66.95 | 72.60 | （Tab. 3） |
| 去掉主题切分 | 完整 LightMem | GPT −6.3%，Qwen −5.4% | （§5.4¶2） |
| LongMemEval-S 分类：单会话助手类，GPT-4o-mini | Naive RAG 98.21；A-MEM 96.43 | 32.14 | （Tab. 7） |

## 局限与疑点

### 作者承认的

- 压缩率、短时记忆阈值和离线更新的触发时机都要调，较大的缓冲区不一定更准（§5.5¶1）。
- 外部记忆保存用户交互，带来隐私风险，也会吸收用户输入里的偏见和错误信息，作者主张部署时要有匿名化、用户同意和纠正错误记忆的机制（伦理声明）。
- 离线更新还慢，作者计划用离线预计算的 KV cache 加速（§7¶1）。

### 本库判断的

- 睡眠期整合本身没有带来准确率收益。LongMemEval-S 上六组配置里，有四组加了离线更新后准确率反而下降，例如 GPT 68.64 → 67.07、Qwen 70.20 → 65.14（Tab. 2）。主表里领先 A-MEM 的数字主要来自只做软更新的版本，也就是"压缩 + 按主题总结 + 只追加"。离线整合的价值在论文里只有东京、京都一个案例支撑（§5.6¶1），没有定量实验。
- "效率"只算记忆构建阶段（§5.1¶3）。作者说主结果的效率按在线加离线合计（§5.2¶1），但 Tab. 2 把软更新和离线更新分两行列出，摘要里"在线 token 降 106 倍"一类数字只算在线那一行。
- 单会话助手类问题几乎答不了：GPT 下 32.14，而 Naive RAG 是 98.21（Tab. 7）。附录 C.1 说主题切分只用用户句子，LLMLingua-2 的输入上限 512 token 放不下助手的长回复，这可能是原因，论文没有讨论。
- LoCoMo 上 LightMem 只是追平全文：GPT 下 72.99 对 71.83，Qwen 下 72.60 低于全文的 74.87（Tab. 3）。LongMemEval 上全文基线低，是因为 115K token 的历史超出了有效利用范围；LoCoMo 每段对话约 9K token，全文仍是上限。
- GLM-4.6 上 Naive RAG 与 LightMem 打平，都是 73.20（Tab. 2），更强的主干模型下这套构建管线的准确率优势消失，只剩成本优势。
- 正文的提升幅度口径不统一。LongMemEval 上"比 A-Mem 高 2.09%–6.40%"的下限等于 64.69 − 62.60 的绝对差，上限在 Tab. 2 里找不到对应组合；Qwen 的"最高 7.67%"等于 (70.20 − 65.20) / 65.20，是相对提升。LoCoMo 上的 6.10%–18.12% 则是对不同基线的绝对差（Tab. 3）。另外 r=0.6、th=256 这一组 GPT 准确率在 Tab. 2 是 67.78，在 Tab. 8 是 67.68。
- LongMemEval 有 5 个样本因乱码让压缩模型报错，LightMem 直接跳过并记为答错，见附录 D.1；影响很小但说明管线对输入格式敏感。

## 与其他工作的关系

- 与 [A-MEM](./202502-a-mem.md)、[Mem0](./202504-mem0.md)：这两篇对每条新记忆在线跑一遍"检索近邻、LLM 决定增删改"，LightMem 把这一步移到离线，并用时间约束只让新条目更新旧条目（§3.3¶1）。LongMemEval-S 上 A-MEM 是最强基线（Tab. 2）。比较见[写入时记忆整合](../concepts/memory-consolidation.md#设计空间)和[睡眠期记忆整合](../concepts/sleep-time-consolidation.md#设计空间)。
- 与 [LLMLingua](./202310-llmlingua.md)：LightMem 直接用它的后续版本 LLMLingua-2 做入口压缩，并复用它的注意力做主题切分，属于[提示词压缩](../concepts/prompt-compression.md)在记忆写入侧的应用。
- 与 [MemGAS](./202505-memgas.md)：两篇都在处理"记忆按什么单元切"。MemGAS 同时保留会话、轮次、摘要、关键词四种粒度，LightMem 只选主题这一种，并且先压缩再总结，比较见[多粒度记忆关联](../concepts/multi-granularity-memory.md#设计空间)。
- 与 [GAM](./202511-gam.md)：GAM 的效率对比里把 LightMem 当作最快的基线，HotpotQA 56K 上在线 0.20 秒，F1 37.30，GAM 64.07（[GAM](./202511-gam.md) Tab. 5）。两者站在两端：LightMem 把在线成本压到最低，GAM 在线多花算力换准确率。
- 与 [MemCoE](./202605-memcoe.md)：MemCoE 把 LightMem 当基线，PersonaMem 32K 上 LightMem 50.72，MemCoE 57.06（[MemCoE](./202605-memcoe.md) Tab. 1）。
