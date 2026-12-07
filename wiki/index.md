---
title: 索引
type: raw
---

本页按层级列出 wiki 下已建的页面，新增或修改页面时同步更新本页。

## 主题

- [Agent](topics/agent.md) — LLM 在循环中调用工具、维护状态来完成任务的系统，本库的根节点
- [Context](topics/context.md) — agent 每一步能看到什么：上下文的组织、压缩与取舍
- [Memory](topics/memory.md) — 跨会话、跨任务保存和取回信息：存什么、怎么组织、何时读写
- [RSI](topics/rsi.md) — AI 系统能否实质性加速改进自身的研究，以及这种闭环的边界
- [Continual Learning](topics/continual-learning.md) — agent 在部署后从经验中持续变好，同时不丢掉已有能力
- [知识检索](topics/rag.md) — 从模型之外的语料、知识库或图谱里找出回答所需的证据，挑选后交给模型作答

## 概念

- [模型自管理上下文](concepts/model-managed-context.md) — 由执行任务的模型自己决定上下文保留、改写和删除什么，取代外部固定规则
- [后缀缓存复用](concepts/suffix-cache-reuse.md) — 上下文中段被编辑后，复用未改动后缀的旧 KV cache，只重新计算新插入的部分
- [成功门控的效率奖励](concepts/success-gated-efficiency-reward.md) — RL 中只在成功轨迹之间按推理成本给效率奖励，避免模型为省算力牺牲正确性
- [频繁上下文压缩](concepts/frequent-context-compaction.md) — 压缩阈值设得远低于 context window，甚至每个动作后压缩一次，让 agent 始终在短上下文里工作
- [语义状态空间模型](concepts/semantic-state-space-model.md) — 后训练模型每轮读写一段自然语言状态并只做一个动作，以此取代累积完整对话历史
- [自动化 AI 研究](concepts/automated-ai-research.md) — 把 AI 研发的执行、设计和选题逐级交给 AI，直到 AI 能端到端研发自己的后继者
- [AI 研发加速度量](concepts/ai-rd-uplift-measurement.md) — 用外部基准、内部产出和受控研究任务，衡量 AI 把 AI 研发本身加快了多少
- [AI 研发中的人类瓶颈](concepts/human-bottleneck-in-ai-rd.md) — 执行环节交给 AI 后，人工审查和定研究方向成为限制整体研发速度的环节
- [可验证的协调放缓](concepts/verifiable-coordinated-slowdown.md) — 多家前沿实验室在能相互核实的前提下，按相同条件同时放缓或暂停前沿 AI 开发
- [记忆笔记](concepts/memory-notes.md) — 模型把跨任务学到的规则和教训写成笔记，反复改写或逐条补充，让后续任务做得更好
- [连续任务流评测](concepts/streaming-task-evaluation.md) — 把前后依赖的任务按顺序连成一条流让 agent 边做边学，用来测持续学习能力
- [记忆流与反思](concepts/memory-stream-reflection.md) — 把全部经历按时间记成自然语言流，按近因、重要性、相关性取回，并定期提炼出更高层的反思写回
- [写入时记忆整合](concepts/memory-consolidation.md) — 新信息写入时取出相似旧记忆，由 LLM 决定新增、改写、合并或删除，让记忆库保持一致
- [长上下文位置偏差](concepts/long-context-position-bias.md) — 模型用长输入里的信息时，开头和结尾处最好、中间最差，准确率随位置呈 U 形
- [提示词压缩](concepts/prompt-compression.md) — 在不改目标模型的前提下删减提示词里的 token，只保留目标模型完成任务需要的部分
- [推理与行动交替](concepts/interleaved-reasoning-acting.md) — agent 在同一条轨迹里交替写自然语言推理和执行环境动作，推理指导下一步动作，动作结果再供推理使用
- [自监督工具使用学习](concepts/self-supervised-tool-learning.md) — 模型自己在无标注文本里插入候选工具调用，只保留能降低后续 token 损失的调用，再用这些数据微调自己
- [面向 agent 的计算机接口](concepts/agent-computer-interface.md) — 把 LM agent 当作软件的一类新用户，按模型的能力和局限设计它能用的命令、看到的反馈和历史整理方式
- [语言反馈强化](concepts/verbal-reinforcement.md) — 任务失败后让 LLM 把成败信号写成文字反思，放进同一任务下一次尝试的上下文，不改权重地改进做法
- [技能库](concepts/skill-library.md) — agent 把验证成功的行为写成可执行代码存起来，按描述检索、组合成更复杂的技能，供之后的任务复用
- [自举推理](concepts/bootstrapped-reasoning.md) — 模型为训练题自写推理过程，只留得出正确答案的来微调自己，再用新模型重新生成，循环提升推理能力
- [自我奖励](concepts/self-rewarding.md) — 被训练的模型同时充当自己的奖励模型，用 LLM-as-a-Judge 给自己的回答打分，再用这些偏好数据训练自己
- [自我修改的 agent](concepts/self-modifying-agent.md) — agent 改写自己的代码，包括工具、提示和工作流，用 benchmark 上的实测结果决定改动是否保留
- [前瞻式上下文策略路由](concepts/lookahead-context-routing.md) — 上下文需要处理时并行试几种管理策略，各自前瞻几步，再按真实后果选一条继续，代替全程固定一种策略
- [结构化执行状态](concepts/structured-execution-state.md) — 每步只给模型技能说明、按模式定义的结构化状态和最新观察，模型提补丁、运行时校验合并，不保留对话历史
- [缓存友好的上下文管理](concepts/cache-aware-context-management.md) — 把前缀缓存命中当作上下文管理的设计目标：稳定前缀、入口处精简、少动布局，按实际花费而非 token 数评价
- [递归轨迹压缩](concepts/recursive-trajectory-compression.md) — 每轮尝试结束后把整条轨迹压成结构化状态，作为同一任务下一轮的起点，把独立重试变成递进搜索
- [多粒度记忆关联](concepts/multi-granularity-memory.md) — 同一段对话同时按会话、轮次、摘要、关键词存成多种粒度，并在粒度之间建关联，检索时不再只依赖一种切分
- [按检索置信度自适应检索](concepts/confidence-adaptive-retrieval.md) — 用一次检索的相似度分布（均值、熵）判断匹配是否可靠，据此调整粒度权重或检索深度，不靠 LLM 判断
- [即时编译式记忆](concepts/just-in-time-memory.md) — 离线只写轻量备忘并完整保存原始历史，请求到来时再由 agent 在原文上检索整合，现场拼出所需上下文
- [学习式记忆更新](concepts/learned-memory-update.md) — 记忆怎样新增、改写、遗忘不再靠手写规则，而是从任务反馈里学出更新准则或训练更新策略
- [睡眠期记忆整合](concepts/sleep-time-consolidation.md) — 交互时只把新记忆带时间戳追加，去重、合并、消解冲突等整合工作推到离线或后台批量进行
- [以知识为中心的记忆](concepts/knowledge-centric-memory.md) — 把交互历史抽成事实命题和做事处方作为记忆单元建图，原始情景只作溯源证据，检索取回知识而非原文
- [多 agent 共享记忆](concepts/multi-agent-shared-memory.md) — 多个 agent 共用一份外部记忆，保存协作过程、证据和纠错经过，并按每个角色的需要给出不同视图
- [记忆过度泛化](concepts/memory-overgeneralization.md) — agent 把正常交互里形成的许可、偏好或做法记宽或用宽，在适用范围之外的任务上造成危害
- [agent 维护的知识 wiki](concepts/agent-maintained-wiki.md) — agent 把原始材料持续整理成按主题组织、互相链接并与来源核对的页面，作为查找记忆时的导航图
- [RAG 组件级对照评测](concepts/rag-component-evaluation.md) — 固定检索器、生成器、提示和数据，每次只换 RAG 流水线里的一个组件或编排方式，同时评检索和生成，把分数变化归到组件上
- [检索后重排序](concepts/retrieval-reranking.md) — 初检返回候选后，用 cross-encoder 等更贵的模型逐条重新打分排序，只把前几篇交给生成器
- [迭代式检索](concepts/iterative-retrieval.md) — 检索一轮、读结果、判断够不够，再据此生成下一轮查询，直到证据充分或到达轮数上限，用于下一跳查什么取决于上一跳结果的问题
- [前瞻式知识图谱检索](concepts/foresight-graph-retrieval.md) — 知识图谱多跳检索中，剪枝前先在有限范围内多扩几跳，把远处证据反向传回近处重估每条边，按下游价值而非眼前相关性取舍
- [检索与生成互补增强](concepts/retrieval-generation-augmentation.md) — 同时用外部检索的文档和模型按参数知识生成的背景文档作证据，让生成补检索的缺口、检索压生成的幻觉，再挑出最小充分集作答
- [候选分歧驱动检索](concepts/conflict-guided-retrieval.md) — 对同一问题采样多个完整回答，把它们之间的矛盾当作知识缺口信号，据此决定是否再查并写出下一轮查询
- [相似病例经验检索](concepts/case-based-experience-retrieval.md) — 先按结构化记录找出与当前对象可比的历史病例，再只在这些病例的文档里检索与问题相关的段落，作为经验证据

## 论文

- [STaR](papers/202203-star.md) — 模型自己写推理，只留答对的来微调并迭代，答错的题给出答案让它反推推理；GPT-J 在 CQA 上达 72.5%
- [ReAct](papers/202210-react.md) — 让 LLM 在一条轨迹里交替写推理和执行动作，只靠少量示例提示就在 ALFWorld、WebShop 上超过模仿学习
- [Toolformer](papers/202302-toolformer.md) — 让模型自己在语料里插入 API 调用，只留能降低后续 token 损失的调用再微调，6.7B 模型零样本学会用五种工具
- [Reflexion](papers/202303-reflexion.md) — 把失败反馈写成文字反思存进记忆，同一任务下一次尝试时读回，不改权重，HumanEval pass@1 达 91%
- [Generative Agents](papers/202304-generative-agents.md) — 用记忆流、反思和规划驱动 25 个 agent 在沙盒小镇里生活，行为比消融版本和众包扮演更可信
- [Voyager](papers/202305-voyager.md) — Minecraft 里由 GPT-4 自定课程，把验证过的代码存进技能库并组合复用，不改权重持续学会新技能
- [Lost in the Middle](papers/202307-lost-in-the-middle.md) — 相关信息放在长输入中间时模型表现最差，呈 U 形曲线；扩了窗口的版本并不更会用上下文
- [LLMLingua](papers/202310-llmlingua.md) — 用小模型的困惑度由粗到细删减提示词，GSM8K 上压缩 20 倍只掉 1.5 个点，适用于黑盒 API
- [MemGPT](papers/202310-memgpt.md) — 借操作系统的虚拟内存，让模型用函数调用在上下文和外部存储之间换入换出，突破固定窗口
- [Self-Rewarding Language Models](papers/202401-self-rewarding-language-models.md) — 同一个模型既生成回答又用 LLM-as-a-Judge 给自己打分，组成偏好对做迭代 DPO，评判能力也随之提升
- [SWE-agent](papers/202405-swe-agent.md) — 把 LM agent 当作新一类用户，为它设计搜索、看文件和带 linter 的编辑命令，同一模型解决率明显提高
- [The AI Scientist](papers/202408-ai-scientist.md) — LLM 从想法、查新、写代码跑实验到写论文和自动评审一条龙做 ML 研究，每篇约 15 美元
- [XRAG](papers/202412-xrag.md) — 统一检索器、生成器、提示和数据，逐个替换 RAG 四个阶段的组件和五种编排做对照；重排序的提升最稳
- [A-MEM](papers/202502-a-mem.md) — 仿 Zettelkasten 把每条记忆写成带标签的笔记，写入时自动建链并改写相关旧笔记
- [ExpRAG](papers/202503-exprag.md) — 出院问答中先按 EHR 诊断、药物、操作编码的重合度找出相似患者，再只在他们的出院报告里检索相关段落
- [Mem0](papers/202504-mem0.md) — 从每轮对话抽取事实，由 LLM 对相似旧记忆选择增删改，LOCOMO 上接近全文效果且延迟低得多
- [MemGAS](papers/202505-memgas.md) — 对话记忆同时存会话、轮次、摘要、关键词四种粒度，写入时用 GMM 建关联图，检索时按熵给粒度加权
- [Darwin Gödel Machine](papers/202505-darwin-godel-machine.md) — coding agent 改写自身代码、实测后存档所有可用变体，SWE-bench 子集从 20% 到 50%
- [ACE](papers/202510-ace.md) — 把上下文当作逐条积累的 playbook，只做增量更新避免整段重写塌缩，AppWorld 和金融任务上超过提示优化基线
- [LightMem](papers/202510-lightmem.md) — 仿人类三段记忆：入口先压缩和按主题切分，攒够再总结，在线只追加，冲突整合放到离线并行做
- [MedRGAG](papers/202510-medrgag.md) — 医学问答中先检索，再让模型找出检索缺的知识点定向生成背景文档，最后按知识覆盖从两类文档里挑 5 篇作答
- [GAM](papers/202511-gam.md) — 离线只记轻量备忘、完整历史分页保存，请求来时由研究者 agent 多轮规划检索反思，现场拼出所需上下文
- [RE-TRAC](papers/202602-re-trac.md) — 每轮搜索结束把轨迹压成结构化状态交给下一轮，多次独立尝试变成递进搜索，更准且只用约一半资源
- [PlugMem](papers/202602-plugmem.md) — 把交互历史抽成事实命题和做事处方两类知识建图，原始情景只作溯源证据，同一模块不改就用于三类任务
- [MA-RAG](papers/202602-ma-rag.md) — 医学选择题上每轮采样多个候选，把候选间的分歧写成检索查询补证据，再按质量重排历史回答进入下一轮
- [AgentSwing](papers/202603-agentswing.md) — 上下文超阈值时并行展开三种管理策略各走几步，再由模型选一条，长程网页搜索上超过所有单一策略
- [RF-Mem](papers/202603-rf-mem.md) — 先探针检索看相似度均值和熵，熟悉就一次 top-K，不熟悉才在嵌入空间里聚类、混合查询多轮扩展
- [MemCoE](papers/202605-memcoe.md) — 先用对比反馈把记忆更新提示词优化成全局准则，再固定准则用过程奖励加 RL 训练记忆更新策略
- [TokenPilot](papers/202606-tokenpilot.md) — 稳定提示词前缀、入口处精简工具输出、按残余价值保守清理历史，让上下文管理不打碎前缀缓存
- [SKILL.state](papers/202608-skill-state.md) — 每步只给模型技能说明、结构化状态和最新观察，推理用完即丢，长程任务 token 降一个量级且更准
- [MAGE](papers/202608-mage.md) — 多 agent 共享记忆存成带双时间戳的异构超图，协作、证据、纠错作为一等超边，按角色检索并管理版本与生命周期
- [Context Language Models](papers/202609-context-language-models.md) — 把实时上下文镜像成文件，让模型用 Bash 自由编辑，长程任务上更准也更省算力
- [FoG](papers/202610-fog.md) — 知识图谱问答中先向外扩几跳、把远处证据反向传回重估近处的边再剪枝，并用记忆子图跨轮保存事实
- [The Memory Trap](papers/202611-memory-trap.md) — 正常交互留下的记忆会被 agent 用到原本范围之外，导致跳过高风险核实、评判偏移和改测试掩盖缺陷
- [You don't need long context](papers/202611-you-dont-need-long-context.md) — 频繁压缩加按需读取，把上下文压到 16K–48K，长程和长输入任务基本不掉点

## Blog

- [Dreaming: Better memory for a more helpful ChatGPT（OpenAI）](blogs/20260604-openai-dreaming.md) — OpenAI 把 ChatGPT 记忆改为后台跨对话综合、随时间更新的 dreaming，算力降约 5 倍后推向免费用户
- [When AI builds itself（Anthropic）](blogs/20260918-anthropic-when-ai-builds-itself.md) — Anthropic 用内部数据论证 AI 已在加速 AI 研发，并主张建立可验证的协调放缓机制
- [The components of agent memory（Anthropic）](blogs/20261106-anthropic-components-of-agent-memory.md) — Anthropic 把 Claude 记忆分为会话中写笔记和会话外 dreaming：回查记录纠错、建 wiki

## 视频

- [AgentSwing 讲解（Agent智能体深度研究院）](videos/20260510-agent-deep-research-agentswing.md) — B 站对 AgentSwing 的 8 分钟中文讲解，补充了与 AgentFold 的层级对比和延迟代价
- [MemGAS 讲解（Agent智能体深度研究院）](videos/20260517-agent-deep-research-memgas.md) — B 站对 MemGAS 的 9 分钟中文讲解，补充了与知识图谱 RAG、技能图的区别和落地风险
- [RF-Mem 讲解（Agent智能体深度研究院）](videos/20260518-agent-deep-research-rf-mem.md) — B 站对 RF-Mem 的 9 分钟中文讲解，强调"按需慢"并把它和 MemGAS 放成检索层与索引层的互补
- [MemCoE 讲解（Agent智能体深度研究院）](videos/20260519-agent-deep-research-memcoe.md) — B 站对 MemCoE 的 13 分钟中文讲解，强调记忆失败多是更新规则问题，并点出 LLM 打分奖励的风险
- [GAM 讲解（Agent智能体深度研究院）](videos/20260520-agent-deep-research-gam.md) — B 站对 GAM 的 9 分钟中文讲解，用律所查档类比 JIT 记忆，把 MemGAS、RF-Mem、GAM 排成一条线
- [LightMem 讲解（Agent智能体深度研究院）](videos/20260522-agent-deep-research-lightmem.md) — B 站对 LightMem 的 9 分钟中文讲解，主线是"记得更有选择"，没提到离线更新后准确率反而下降
- [OpenAI Dreaming 讲解（Agent智能体深度研究院）](videos/20260611-agent-deep-research-openai-dreaming.md) — B 站对 OpenAI Dreaming blog 的 13 分钟讲解，强调用户控制和"放下上下文"，没提评测不给数字
- [MedRGAG 讲解（Agent智能体深度研究院）](videos/20260723-agent-deep-research-medrgag.md) — B 站对 MedRGAG 的 11 分钟中文讲解，把"信查到的还是信记得的"改写成"还缺什么知识"，并转述作者访谈
- [RE-TRAC 讲解（Agent智能体深度研究院）](videos/20260724-agent-deep-research-re-trac.md) — B 站对 RE-TRAC 的 12 分钟中文讲解，补充了与 GAM 的对照和串行多轮的延迟问题
- [PlugMem 讲解（Agent智能体深度研究院）](videos/20260726-agent-deep-research-plugmem.md) — B 站对 PlugMem 的 12 分钟中文讲解，主张"别存原文，存知识"，并主动提醒对手只在子集上跑
- [MA-RAG 讲解（Agent智能体深度研究院）](videos/20260730-agent-deep-research-ma-rag.md) — B 站对 MA-RAG 的 11 分钟中文讲解，强调候选分歧从投票素材变成工具调用的输入，并点出共识不等于真值
- [XRAG 讲解（Agent智能体深度研究院）](videos/20260801-agent-deep-research-xrag.md) — B 站对 XRAG 的 12 分钟中文讲解，把论文结论整理成搭 RAG 的排查顺序，并定位为方法之外的"测量层"
- [SKILL.state 讲解（Agent智能体深度研究院）](videos/20260902-agent-deep-research-skill-state.md) — B 站对 SKILL.state 的 11 分钟中文讲解，补充了"模型提议、程序校验"的分工和历史另存的建议
- [TokenPilot 讲解（Agent智能体深度研究院）](videos/20260904-agent-deep-research-tokenpilot.md) — B 站对 TokenPilot 的 12 分钟中文讲解，强调"看花了多少钱而不是省了多少 token"
- [ExpRAG 讲解（Agent智能体深度研究院）](videos/20260911-agent-deep-research-exprag.md) — B 站对 ExpRAG 的 11 分钟中文讲解，按 ACL 正式版讲，把贡献归结为先问该和谁比，再问哪段经验有用
- [MAGE 讲解（Agent智能体深度研究院）](videos/20260914-agent-deep-research-mage.md) — B 站对 MAGE 的 11 分钟中文讲解，用一次纠错过程说明超边的价值，并主动交代预印本身份和受控回放的局限
- [FoG 讲解（Agent智能体深度研究院）](videos/20261101-agent-deep-research-fog.md) — B 站对 FoG 的 16 分钟中文讲解，用"歌手与获奖歌曲"一个例子贯穿，强调筛选时机比多留候选更关键
- [Anthropic 记忆 blog 讲解（Agent智能体深度研究院）](videos/20261111-agent-deep-research-claude-memory.md) — B 站对 Anthropic 记忆 blog 的 12 分钟问答式讲解，把记忆讲成四层，并补了几组正文里没有的图中数字
- [You don't need long context 讲解（Agent智能体深度研究院）](videos/20261116-agent-deep-research-you-dont-need-long-context.md) — B 站对 NVIDIA 短上下文论文的 8 分钟中文讲解，补充了单动作压缩的成本算法和需要综合全文时的边界
- [Memory Trap 讲解（Agent智能体深度研究院）](videos/20261118-agent-deep-research-memory-trap.md) — B 站对 Memory Trap 的 10 分钟讲解，标题称"Anthropic 论文"，补了同一记忆配两次任务的测法
- [CLM 讲解（Agent智能体深度研究院）](videos/20261125-agent-deep-research-clm.md) — B 站对 CLM 论文的 13 分钟中文讲解，补充了分层组合与落地风险的看法
- [Claude 记忆与多 agent 协作演讲（AI变局）](videos/20261127-ai-bianju-claude-memory-and-multi-agent.md) — B 站转载的 18 分钟英文演讲，前半讲千个 agent 只靠 Git 和数据库协作，后半讲 Anthropic 记忆 blog，对应页面已在本库

## 播客

- [对话谷雨（十字路口 Crossing）](podcasts/20261108-crossing-gu-yu.md) — NeoCognition 联创谷雨复盘 2026：RSI 是 NeoLab 的机会，记忆笔记式持续学习的上限被低估

## 实体

- [Alibaba](entities/alibaba.md) — 中国科技公司，本页同时收录阿里巴巴通义实验室参与的素材
- [Anthropic](entities/anthropic.md) — 美国 AI 公司，开发 Claude 系列模型，本页同时收录 The Anthropic Institute 的素材
- [California Institute of Technology](entities/caltech.md) — 美国加州理工学院，位于加州帕萨迪纳的私立研究型大学
- [Google](entities/google.md) — 美国科技公司，本页同时收录 Google Research 和 Google DeepMind 参与的素材
- [Huawei](entities/huawei.md) — 中国科技公司，本页同时收录华为诺亚方舟实验室参与的素材
- [Jack Clark](entities/jack-clark.md) — Anthropic 联合创始人，长期负责政策工作，撰写 AI 周报 Import AI
- [Massachusetts Institute of Technology](entities/mit.md) — 美国麻省理工学院，位于马萨诸塞州剑桥的私立研究型大学
- [Mem0（公司）](entities/mem0.md) — 开发 AI agent 长期记忆层的公司，产品和论文都叫 Mem0
- [Meta](entities/meta.md) — 美国科技公司，本页同时收录 Meta AI Research 和 MSL 参与的素材
- [Microsoft](entities/microsoft.md) — 美国科技公司，本页同时收录 Microsoft Research 参与的素材
- [Northeastern University](entities/northeastern.md) — 美国东北大学，位于马萨诸塞州波士顿的私立研究型大学
- [NVIDIA](entities/nvidia.md) — 美国 GPU 和 AI 计算平台公司，本页同时收录 NVIDIA Research 参与的素材
- [OpenAI](entities/openai.md) — 美国 AI 公司，开发 GPT 系列模型和 ChatGPT
- [New York University](entities/nyu.md) — 美国纽约大学，位于纽约市的私立研究型大学
- [Princeton University](entities/princeton.md) — 美国普林斯顿大学，位于新泽西州普林斯顿的私立研究型大学
- [SambaNova Systems](entities/sambanova.md) — 美国 AI 公司，开发 AI 芯片和大模型推理平台
- [Sakana AI](entities/sakana-ai.md) — 总部位于东京的 AI 公司，研究受自然启发的方法和 AI 自动化科研
- [Stanford University](entities/stanford.md) — 美国斯坦福大学，位于加州斯坦福的私立研究型大学
- [The University of Texas at Austin](entities/ut-austin.md) — 美国得克萨斯大学奥斯汀分校，位于得州奥斯汀的公立研究型大学
- [UC Berkeley](entities/uc-berkeley.md) — 美国加州大学伯克利分校，位于加州伯克利的公立研究型大学
- [University of British Columbia](entities/ubc.md) — 加拿大不列颠哥伦比亚大学，位于温哥华的公立研究型大学
- [University of Oxford](entities/oxford.md) — 英国牛津大学，本页同时收录其 FLAIR 实验室参与的素材
- [University of Washington](entities/uw.md) — 美国华盛顿大学，位于西雅图的公立研究型大学
- [University of Wisconsin–Madison](entities/uw-madison.md) — 美国威斯康星大学麦迪逊分校，位于威斯康星州麦迪逊的公立研究型大学
- [Vector Institute](entities/vector-institute.md) — 位于加拿大多伦多的非营利 AI 研究机构
