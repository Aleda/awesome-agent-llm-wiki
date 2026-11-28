---
title: Memory
type: topic
summary: 跨会话、跨任务保存和取回信息：存什么、怎么组织、何时读写
aliases: [记忆, agent memory]
added: 2026-11-26
order: 2
---

## 这个方向在解决什么

LLM 的权重在部署后固定，两次调用之间不保留任何状态。agent 要在多次会话或很长的任务中保持连续，只能把信息存到模型之外，在需要时再取回放进上下文。难点有三处：哪些信息值得写入，写入后如何组织才能在需要时被检索到，旧信息过时或互相矛盾时如何更新。memory 方向关心存储和取回的机制；这些记录能否让 agent 在之后的任务上持续变好，归 continual learning 方向。

## 概念地图

### 记忆的结构

- 分层记忆：仿照操作系统的内存与外存，让模型在上下文和外部存储之间换入换出（[MemGPT](../papers/202310-memgpt.md)）。本库把它归在[模型自管理上下文](../concepts/model-managed-context.md)下，和 context 方向的 CLM 放在同一张设计空间表里比较。
- [记忆流与反思](../concepts/memory-stream-reflection.md)：按时间记录全部观察，按近因、重要性、相关性取回，定期提炼成更高层的反思写回（[Generative Agents](../papers/202304-generative-agents.md)）。
- [写入时记忆整合](../concepts/memory-consolidation.md)：新记忆写入时取出相似旧记忆，由 LLM 决定建链、改写、合并或删除（[A-MEM](../papers/202502-a-mem.md)、[Mem0](../papers/202504-mem0.md)）；Mem0 的图变体把记忆存成实体关系图。
- [记忆笔记](../concepts/memory-notes.md)：与上面几类存事实、存观察的结构不同，它存的是跨任务学到的规则和教训（程序性经验），由模型反复改写，目的是让后续任务做得更好；它同时属于 continual learning 方向。A-MEM、Mem0 的笔记和增删改操作归入写入时记忆整合，不归入这一页。
- [以知识为中心的记忆](../concepts/knowledge-centric-memory.md)：把交互历史抽成事实命题和做事处方两类知识作为存取单元，原始情景只留作溯源证据（[PlugMem](../papers/202602-plugmem.md)）。
- [多 agent 共享记忆](../concepts/multi-agent-shared-memory.md)：多个角色共用一份记忆，协作、证据、纠错作为一等超边保存，按角色给不同视图（[MAGE](../papers/202608-mage.md)）。
- [agent 维护的知识 wiki](../concepts/agent-maintained-wiki.md)：agent 把材料整理成按主题成页、互相链接的 wiki，给搜索指路；Anthropic 报告 wiki 加搜索比单用搜索好，但答案在单篇文档里能搜到时没有收益（[Anthropic blog](../blogs/20261106-anthropic-components-of-agent-memory.md) §6¶4、[Anthropic blog](../blogs/20261106-anthropic-components-of-agent-memory.md) §6¶7）。
- 分层与注入：Anthropic 把每次会话自动加载的顶层记忆压得很小，细节下放、只留链接，因为错的一条会被带进每一次会话（[Anthropic blog](../blogs/20261106-anthropic-components-of-agent-memory.md) §7¶2）。

### 读写策略

- 写入：由规则触发，还是由模型决定何时写、写什么。MemGPT 让模型用函数调用决定（[MemGPT](../papers/202310-memgpt.md) §2.3¶1）；A-MEM、Mem0 对每条新信息都跑一遍固定管线，模型只决定怎样改（[Mem0](../papers/202504-mem0.md) §2.1¶3）。
- 检索：按相关性、时间和重要性打分取回，见[记忆流与反思](../concepts/memory-stream-reflection.md)。
- 检索单元的粒度：同时按会话、轮次、摘要、关键词建索引，并在粒度之间建关联，见[多粒度记忆关联](../concepts/multi-granularity-memory.md)（[MemGAS](../papers/202505-memgas.md)）。
- 检索要查多深：用一次检索的相似度分布判断匹配可不可靠，据此给粒度加权或决定要不要多轮回忆，见[按检索置信度自适应检索](../concepts/confidence-adaptive-retrieval.md)（[MemGAS](../papers/202505-memgas.md)、[RF-Mem](../papers/202603-rf-mem.md)）。
- 计算花在写入时还是读取时：离线只写轻量备忘、保住全部原文，请求来时由研究者 agent 在原文上多轮检索整合，见[即时编译式记忆](../concepts/just-in-time-memory.md)（[GAM](../papers/202511-gam.md)）。
- 更新与遗忘：合并重复条目、覆盖过时内容、处理冲突，见[写入时记忆整合](../concepts/memory-consolidation.md#设计空间)。MAGE 不物理删除，用双时间戳和版本链标记失效（[MAGE](../papers/202608-mage.md) §4.3¶3）。
- 整合什么时候做：在线只追加，去重、合并、消解冲突推到离线批量并行，见[睡眠期记忆整合](../concepts/sleep-time-consolidation.md)（[LightMem](../papers/202510-lightmem.md)）。工业界称之为 dreaming：OpenAI 在后台跨对话综合 ChatGPT 的记忆并随时间改写（[OpenAI blog](../blogs/20260604-openai-dreaming.md) §0¶8），Anthropic 在会话外拿 Claude 的笔记对照原始记录纠错并维护 wiki（[Anthropic blog](../blogs/20261106-anthropic-components-of-agent-memory.md) §5¶2）。
- 更新规则从哪里来：不再手写，而是从任务反馈里学出更新准则，再用过程奖励训练更新策略，见[学习式记忆更新](../concepts/learned-memory-update.md)（[MemCoE](../papers/202605-memcoe.md)）。

### 记忆的风险

- [记忆过度泛化](../concepts/memory-overgeneralization.md)：没有攻击者、交互都正常，agent 也会把一次性的许可或做法记宽、用宽，在范围外的任务上跳过核实、评判偏移或改测试掩盖缺陷（[Memory Trap](../papers/202611-memory-trap.md)）。它与记忆投毒不同，后者需要对手（[Memory Trap](../papers/202611-memory-trap.md) §6¶3）。

### 记忆的类型

- 情节记忆（发生过什么）、语义记忆（知道什么）、程序性记忆（会做什么）。

## 关键争论

- 模型管理还是外部系统管理：读写记忆的决策由模型自己做，还是由外部系统按规则做。这与 context 方向的同类争论是同一个问题。MemGPT 把读写时机交给模型，但何时腾空间仍由系统按 token 阈值触发（[MemGPT](../papers/202310-memgpt.md) §2.2¶2）；Generative Agents 由固定打分函数决定取回什么（[Generative Agents](../papers/202304-generative-agents.md) §4.1¶7）。A-MEM、Mem0 都在 LoCoMo 上和 MemGPT 比过（[A-MEM](../papers/202502-a-mem.md) Tab. 1、[Mem0](../papers/202504-mem0.md) Tab. 1），但存储结构、提示和评分都不同，还没有只改变"谁决定读写"这一项的对照实验，见[模型自管理上下文](../concepts/model-managed-context.md#设计空间)。
- 记忆库要不要改旧条目：Generative Agents 的记忆流只追加（[Generative Agents](../papers/202304-generative-agents.md) §4.2¶3），A-MEM 改写近邻笔记的描述和标签（[A-MEM](../papers/202502-a-mem.md) §3.3¶1），Mem0 删除被推翻的事实（[Mem0](../papers/202504-mem0.md) §2.1¶3），而 Mem0 的图变体为了时间推理只标记失效（[Mem0](../papers/202504-mem0.md) §2.2¶5）。改得越多，记忆越紧凑，写错的代价也越难挽回，三篇都没有测改错的比例，见[写入时记忆整合](../concepts/memory-consolidation.md#共识与分歧)。
- 记忆系统和把全文放进上下文比：Mem0 作者报告，LOCOMO 上整段对话放进上下文的 J 分仍然最高（72.90），Mem0 是 66.88，换来 p95 延迟从约 17 秒降到约 1.4 秒（[Mem0](../papers/202504-mem0.md) Tab. 2）。MemGPT 的对话实验没有和完整历史比，基线只拿到摘要（[MemGPT](../papers/202310-memgpt.md) §3.1.1¶3）。
- 检索够不够：向量检索能否应付需要跨多条记忆推理的情形，还是需要显式的结构（图、层级）。MemGAS 的回答是加结构，用多粒度关联图和图传播把跨会话的证据一起带出来（[MemGAS](../papers/202505-memgas.md) Tab. 1）；GAM 的回答是加计算，让 LLM 研究者多轮检索，RULER 多跳追踪上一次 RAG 是 0 分，GAM 是 93.20（[GAM](../papers/202511-gam.md) Tab. 1）；RF-Mem 只在嵌入空间里多轮扩展，不调用 LLM，提升小但几乎不加延迟（[RF-Mem](../papers/202603-rf-mem.md) Tab. 1）。
- 存原文还是存知识：PlugMem 作者认为对决策有用的是抽象知识，原始记忆冗长（[PlugMem](../papers/202602-plugmem.md) §1¶2），LongMemEval 上用 362 token 的记忆达到 75.1，对手用约 5,900 token 得 73.0（[PlugMem](../papers/202602-plugmem.md) Tab. 3）；GAM 作者站在另一端，认为提前抽象注定丢信息（[GAM](../papers/202511-gam.md) §1¶4）。PlugMem 的折中是保留原文作溯源，见[以知识为中心的记忆](../concepts/knowledge-centric-memory.md#共识与分歧)。
- 在线整合还是离线整合：LightMem 作者认为在线更新既慢又会误删（[LightMem](../papers/202510-lightmem.md) §5.6¶1），但他们自己的实验里加上离线更新后准确率多数配置反而下降（[LightMem](../papers/202510-lightmem.md) Tab. 2），推迟整合目前只证明了省成本，见[睡眠期记忆整合](../concepts/sleep-time-consolidation.md#共识与分歧)。
- 提前压缩还是用时再研究：GAM 作者认为把历史提前压成记忆注定丢信息（[GAM](../papers/202511-gam.md) §1¶4），只用预先写好的记忆时平均 F1 只有 27.50，加上在线研究到 53.18（[GAM](../papers/202511-gam.md) Tab. 3）。代价是在线服务从 Mem0 的 0.15 秒涨到 12.43 秒（[GAM](../papers/202511-gam.md) Tab. 5），见[即时编译式记忆](../concepts/just-in-time-memory.md#共识与分歧)。
- 怎么评测：现有评测多测"能否记起某个事实"，较少测"有了记忆后续任务是否做得更好"。2026-11-27 时本库收录的四篇记忆论文都属于前一类：Generative Agents 测访谈回答的可信度（[Generative Agents](../papers/202304-generative-agents.md) §6.1¶1），MemGPT 测过往对话问答和长文档检索（[MemGPT](../papers/202310-memgpt.md) §3.1.1¶1、[MemGPT](../papers/202310-memgpt.md) §3.2.1¶1），A-MEM、Mem0 测关于过往对话的问答（[A-MEM](../papers/202502-a-mem.md) §4.1¶1、[Mem0](../papers/202504-mem0.md) §3.1¶1）。A-MEM 和 Mem0 都用 [LoCoMo](../glossary.md#locomo)，但两篇对数据集规模和问题类别的描述对不上（[A-MEM](../papers/202502-a-mem.md) §4.1¶1、[Mem0](../papers/202504-mem0.md) §3.1¶1）。后一类的一种设计是[连续任务流评测](../concepts/streaming-task-evaluation.md)。2026-11-28 录入的 MemGAS、RF-Mem、GAM 也是前一类：用 LoCoMo、LongMemEval、PersonaMem 等测关于过往对话的问答或检索召回（[MemGAS](../papers/202505-memgas.md) §3.1¶3、[RF-Mem](../papers/202603-rf-mem.md) §3.1¶3），GAM 另用了 HotpotQA、RULER 等长上下文 benchmark（[GAM](../papers/202511-gam.md) Tab. 1）。同日录入的 MemCoE、LightMem 仍属前一类，测个性化偏好问答和对话记忆问答（[MemCoE](../papers/202605-memcoe.md) Tab. 1、[LightMem](../papers/202510-lightmem.md) Tab. 2）；PlugMem 第一次在本库的记忆论文里测了后续任务：WebArena 上把在线阶段积累的记忆留给同模板的离线任务（[PlugMem](../papers/202602-plugmem.md) §4.5¶3）；MAGE 用受控的事件回放测记忆能否跟上更正（[MAGE](../papers/202608-mage.md) Tab. 12）。2026-11-28 录入的 Anthropic blog 属于后一类，用 CL-Bench 测记忆能否让之后的题答得更好（[Anthropic blog](../blogs/20261106-anthropic-components-of-agent-memory.md) §2¶2）；Memory Trap 则补上了第三类：测记忆在范围外的任务上会不会造成危害，作者主张记忆 agent 的安全评测应当包含这类任务（附录 C）。OpenAI 的 Dreaming blog 有三项内部评测，正文没有数字（[OpenAI blog](../blogs/20260604-openai-dreaming.md) §2¶1）。
- 让模型自己判断写什么，还是给规则：Anthropic 认为对强模型只说明记忆用途更好，规定"只记失败"反而削弱收益（[Anthropic blog](../blogs/20261106-anthropic-components-of-agent-memory.md) §4¶2）；Memory Trap 显示模型自己写的笔记 93.0% 把一次性许可写得比原话宽（[Memory Trap](../papers/202611-memory-trap.md) §3.2¶4）。一个测收益，一个测范围外风险，见[记忆过度泛化](../concepts/memory-overgeneralization.md#共识与分歧)。
- 存原始记录还是存笔记：Memory Trap 在掩盖缺陷实验里发现五个模型的笔记都比原始记录更危险（[Memory Trap](../papers/202611-memory-trap.md) §5.2¶3），Anthropic 也把原始记录搜索列为记忆的合理基础（[Anthropic blog](../blogs/20261106-anthropic-components-of-agent-memory.md) §10¶3）；但笔记和 wiki 才带来了 CL-Bench 和文档问答上的收益（[Anthropic blog](../blogs/20261106-anthropic-components-of-agent-memory.md) §2¶7、[Anthropic blog](../blogs/20261106-anthropic-components-of-agent-memory.md) §6¶4）。
- 产品层的连续性：NeoCognition 联创谷雨认为 personal agent 要做成一个持续存在的单一会话，按 session 开窗口的方式不适合做助手（[播客页](../podcasts/20261108-crossing-gu-yu.md) [00:36:42]）。本库判断：按他的说法，跨会话连续性有一部分取决于产品形态，不全是模型和记忆系统的能力问题。

## 最近进展
