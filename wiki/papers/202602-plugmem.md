---
title: "PlugMem: A Task-Agnostic Plugin Memory Module for LLM Agents"
type: paper
summary: 把交互历史抽成事实命题和做事处方两类知识建图，原始情景只作溯源证据，同一模块不改就用于三类任务
topics: [memory]
aliases: [PlugMem]
added: 2026-11-28
date: 2026-02-06
url: https://arxiv.org/abs/2603.03296
source_dir: sources/papers/2603.03296
venue: arXiv
code: https://github.com/TIMAN-group/PlugMem
by:
  - { name: University of Illinois Urbana-Champaign, role: org }
  - { entity: microsoft, role: org }
  - { name: Tsinghua University, role: org }
  - { name: Ke Yang, role: author }
  - { name: Zixi Chen, role: author }
  - { name: Xuan He, role: author }
  - { name: Jize Jiang, role: author }
  - { name: Michel Galley, role: author }
  - { name: Chenglong Wang, role: author }
  - { name: Jianfeng Gao, role: author }
  - { name: Jiawei Han, role: author }
  - { name: ChengXiang Zhai, role: author }
relations:
  - { concept: knowledge-centric-memory, rel: proposes, note: 每步交互标准化成五元组后抽出原子命题（挂概念标签）和意图-处方对两类知识，各建一张图；原始情景单元保留为溯源层，检索以知识节点为单位 }
  - { concept: memory-notes, rel: supports, note: WebArena 上把在线阶段积累的处方和少量人工示范留给同模板的离线任务，购物成功率 43.6 → 58.4；不加人工示范时为 52.3 }
  - { concept: memory-consolidation, rel: applies, note: 附录里对共享标签的相似命题由 LLM 合并改写并软删除原节点；阈值 0.7 时 3413 个语义节点里 171 个触发合并，问答分数不降 }
  - { concept: multi-granularity-memory, rel: challenges, note: 认为按原文切分的各种索引单元仍是情景记忆，检索回来又长又杂；去掉结构化、改按轮次切原文后 LongMemEval 从 75.1 降到 62.8 }
  - { source: papers/202502-a-mem, rel: responds }
---

## 新认知

- **作者认为通用记忆效果差的根因是"知识稀疏"：真正对决策有用的是浓缩、抽象的知识，原始记忆冗长、以低层细节为主（§1¶2）**，见[以知识为中心的记忆](../concepts/knowledge-centric-memory.md#定义)。
- **记忆的存取单元应当是知识本身，即一条命题或一条处方，而不是实体或文本块（§1¶5）；原始情景只作为可核对的证据保留（§3.1¶2）**，见[以知识为中心的记忆](../concepts/knowledge-centric-memory.md#设计空间)。
- **用知识当单元，记忆 token 可以小一到两个数量级而准确率不降：LongMemEval 上 362 token 对 LiCoMemory 的 5,915 token，准确率 75.1 对 73.0（Tab. 3）。**
- 作者的分工判断是：检索决定记忆有没有用，结构化决定能检索到什么，推理决定检索到的记忆用得省不省（§4.4¶1）；拿掉推理模块准确率只掉 2.7 个点，记忆 token 却涨约 26 倍（Tab. 6）。
- 处方性的程序知识可以跨同模板任务复用：WebArena 离线集上购物成功率从基线 43.6 到 58.4（Tab. 5），见[记忆笔记](../concepts/memory-notes.md)。
- 任务专用的记忆技巧不是通用模块的替代，而可以叠在上面（§4.6¶2）：把 RMM 的反思式抽取和更新加到 PlugMem 上，LongMemEval 多会话子集从 64.7 升到 70.7（Tab. 19），见附录 F.1。
- 硬编码的流程记忆在任务对不上时有害：AWM 在 WebArena 上把购物成功率从 43.6 拉到 28.2，信息密度为负（Tab. 5）。
- 作者提出用决策信息增益（PMI）除以记忆 token 数来比较不同记忆系统（§4.1¶1），让效用和成本放在同一个尺度上。

## 核心问题

任务专用的记忆系统把存什么、怎样用写死在设计里，换个任务就要重做；任务无关的做法是把原始交互存下来按相关性检索，但原文冗长、碎片化，取回来的大多是噪声，还会撑爆上下文（§1）。本质上这是"记忆存储的单元选错了"：存的是情景，用的时候要的是知识。

## 核心洞察

认知科学把长期记忆分为情景记忆（发生过什么）和知识层记忆，后者又分语义记忆（knowing that，事实命题）和程序记忆（knowing how，做事处方）；情景是后两者的来源，后两者才直接支撑决策（§1）。所以记忆模块应该主动把情景转成知识，再以知识为单位组织和检索。

## 核心设计

1. **情景标准化**：把每一步交互写成（观测、状态、动作、奖励、子目标）五元组，状态、子目标和奖励由 LLM 从上下文推出（§3.1.1¶2）。对话、文档、网页轨迹因此有了统一格式；HotpotQA 这类静态语料把每段文本当成一步的轨迹，见附录 E.2。
2. **抽两类知识建图**：语义侧，每个情景单元由 LLM 抽最多 10 条原子命题，每条挂一组概念标签（§3.1.2¶2）；程序侧，按子目标相似度把轨迹切段，每段归纳出一个意图和一条与环境无关的处方（§3.1.2¶3），由另一个 LLM 给处方打 1–10 分。概念和意图是高层节点，命题和处方是低层节点，二者都有指回原始情景的溯源边（Fig. 4、Tab. 2）。
3. **抽象与具体交替的多跳检索**：LLM 先判断该用哪类记忆；每一跳生成一组概念或意图去匹配高层节点，激活相连的低层节点，同时用查询直接做向量检索，两路合并重排；高层节点只作路由信号，不进候选集（§3.2¶3）。LLM 控制器判断证据够不够，不够就把选中节点拼进查询再跳一轮，细节见附录 C.3。
4. **推理压缩**：把检索到的知识交给 LLM 压成一段当前决策够用的指导（§3.3¶1），再交给基础 agent；基础 agent 的改动只是在提示里加一句"遵循检索到的记忆"，见附录 E.3。
5. **增删改查**：支持 create、retrieve、update、delete 四种图操作（§3.4¶1），主实验只评测了前两种，合并和软删除的实验在附录 C.5。

## 效果

主实验的结构化和检索用 Qwen2.5-32B，推理用 Qwen2.5-72B（LongMemEval）或 Qwen2.5-32B（HotpotQA），WebArena 的基础 agent 是 AgentOccam + GPT-4o，向量模型 NV-Embed-v2（§4.2）；各任务的具体设置见附录 E。

| 设置 | 基线 | 结果 | 锚点 |
|---|---|---|---|
| [LongMemEval](../glossary.md#longmemeval)-S 准确率 / 平均记忆 token | [LiCoMemory](../glossary.md#licomemory) 73.0 / 5,915（100 条子集）；Zep 71.2（原文报告）；全文 62.4 / 107K | 75.1 / 362.58 | （Tab. 3） |
| [HotpotQA](../glossary.md#hotpotqa) EM / F1 / 记忆 token | HippoRAG 2 60.0 / 73.3 / 595；原文检索 51.7 / 62.7 / 659；A-Mem 43.8 / 53.6 / 696 | 61.4 / 74.1 / 81.6 | （Tab. 4） |
| [WebArena](../glossary.md#webarena) 购物，在线 / 离线成功率 | AgentOccam 42.1 / 43.6；[AWM](../glossary.md#awm) 26.3 / 28.2 | 52.6 / 58.4 | （Tab. 5） |
| WebArena GitLab，在线 / 离线 | AgentOccam 37.8 / 39.2 | 51.4 / 55.2 | （Tab. 5） |
| 消融，LongMemEval：去掉结构化 / 检索 / 推理 | 完整 75.1 | 62.8 / 57.2 / 72.4（记忆 token 9,479） | （Tab. 6） |
| 消融，HotpotQA EM：去掉结构化 / 检索 / 推理 | 完整 61.4 | 51.4 / 20.0 / 59.3 | （Tab. 7） |
| 消融，WebArena 离线购物：不加人工示范 | 完整 58.4 | 52.3 | （Tab. 8） |
| 构建阶段 token，HotpotQA 子集（千） | HippoRAG 2 1,840；A-Mem 2,039；原文 RAG 130 | 2,191 | （Tab. 17） |

## 局限与疑点

### 作者承认的

- 建图本身不便宜：PlugMem 在 WebArena 上的构建 token 高于基线，作者的辩护是这部分成本主要花在开源模型上，并能在共享意图的任务之间摊销（Tab. 18），见附录 E.3。
- 主实验只评测了 create 和 retrieve 两种操作（§3.4¶1），update 和 delete 只在 HotpotQA 子集上做了附录实验。
- 在 WebArena 离线集上，记忆里加了少量高质量人工示范（§4.5¶3），去掉后离线购物从 58.4 降到 52.3（Tab. 8）。

### 本库判断的

- 主对手的数字口径不一致。LongMemEval 上 A-Mem 和 LiCoMemory 只在 100 条子集上跑，见附录 E.1；Zep 的 71.2 直接引自原论文（Tab. 3），而 PlugMem 的 75.1 是全量。HotpotQA 的 GraphRAG 数字也是引用的，主干模型还不同（Tab. 4）。
- "记忆 token 少一个量级"只算了交给基础 agent 的那一段。推理模块要先读完检索结果再压缩，这次 LLM 调用的输入不计入 #Tok；HotpotQA 上整个构建阶段的 token 和 HippoRAG 2、A-Mem 同一量级（Tab. 17）。
- 信息密度的指标设计放大了差异。LongMemEval 和 WebArena 上把 P(正确) 取成 0 或 1 再加平滑，见附录 E.1；PMI 主要反映答对答错，除以 token 数后，token 少的方法天然占优。
- 全链路依赖 LLM 抽取：状态、子目标、奖励、命题、处方、处方评分都由 LLM 生成（§3.1），任何一步抽偏都会传到检索，论文没有测抽取错误率。
- 任务无关指的是同一套实现跨三类 benchmark 不改，但结构化、推理用的模型和 top-k 在三个任务上各不相同，见附录 E；附录 F.3 也承认 WebArena 上有些失败要靠人工指令修。
- 论文没有写录用会议。HTML 里残留 ICML 模板的报错，讲解视频说是 ICML 2026，本页按 arXiv 记。arXiv 编号是 2603，但 v1 日期是 2026-02-06，本页按 arXiv 记录的日期写。

## 与其他工作的关系

- 与 [A-MEM](./202502-a-mem.md)：A-Mem 是三个 benchmark 上共同的任务无关基线。作者把它的单元看作整张笔记（Tab. 1），HotpotQA 上 43.8 EM 反而低于原文检索的 51.7（Tab. 4）。PlugMem 的语义节点是原子命题，概念标签只作路由。
- 与 [MemGAS](./202505-memgas.md)：两者都在图上找证据。MemGAS 的节点是同一段对话的不同粒度切分，原文仍是单元；PlugMem 的节点是从原文抽出的知识，原文退到溯源层。比较见[多粒度记忆关联](../concepts/multi-granularity-memory.md#设计空间)和[以知识为中心的记忆](../concepts/knowledge-centric-memory.md#设计空间)。
- 与 [Voyager](./202305-voyager.md)：Voyager 的技能库存可执行代码，PlugMem 的处方是与环境无关的自然语言流程，交给推理模块按当前状态改写后再给 agent，案例见附录 A.3；参见[技能库](../concepts/skill-library.md)。
- 与 [ACE](./202510-ace.md) 和[记忆笔记](../concepts/memory-notes.md)：ACE 的 playbook 和 PlugMem 的处方都是跨任务积累的程序性经验。ACE 以条目追加并维护有用/有害计数，PlugMem 用意图节点索引、由 LLM 给处方打分。
- 与 [LightMem](./202510-lightmem.md)：两篇都想降低记忆的 token 开销。LightMem 在写入侧做减法（压缩、按主题总结），PlugMem 在表示上做重构（抽成知识），PlugMem 没有把 LightMem 当基线。
