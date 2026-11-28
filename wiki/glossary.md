---
title: 术语表
type: raw
---

收录产品名、模型名、benchmark 和缩写，每条一两句定义，不建独立概念页。格式：

```
## <术语>

一两句定义。
```

正文中链接术语用 `[术语](../glossary.md#<slug>)`，`slug` 与站点和 GitHub 生成的标题锚点一致（github-slugger 规则）：术语转小写，删掉字母、数字、空格、`-` 以外的字符，每个空格换成 `-`，不合并、不去首尾。例如 `Amdahl's law` → `amdahls-law`，`Claude Opus 5.5` → `claude-opus-55`。

## AA-LCR

Artificial Analysis Long Context Reasoning，Artificial Analysis 发布的长上下文推理 benchmark：100 道人工编写的题目，每题要跨一组平均约 100K token 的真实文档综合证据、多步推理作答。

## Aider

开源的命令行 AI 编程助手，能在现有代码库里按要求实现功能、修 bug 和重构。The AI Scientist 用它改代码跑实验，DGM 在 Polyglot 上拿它作人工设计 agent 的对照。

## ALFWorld

Shridhar 等 2020 年发布的文本游戏环境，与具身 benchmark ALFRED 对齐：agent 用文本动作在模拟的家庭环境里移动和操作物品，完成 6 类高层目标（如在台灯下查看纸张）。ReAct 论文在其中 134 个未见过的游戏上评测成功率。

## AlpacaEval

用 GPT-4 等强模型当评判者、比较指令跟随模型回答胜率的自动评测；AlpacaEval 2.0 报告对 GPT-4 Turbo 的胜率，测试集有 805 条指令。

## Amdahl's law

Amdahl 定律：系统中只有一部分被加速时，整体加速受未被加速部分所占的比例限制。Anthropic 2026-09 的 blog 用它说明 AI 研发局部加速后瓶颈会转移到人工审查等环节。

## Apprentice Bench

NeoCognition 的 continual learning benchmark（截至 2026-11 未公开）：据其联创谷雨介绍，100 道建筑行业会计报账题，每道涉及公司特有的规则和流程，要按顺序连着做，后面的题依赖前面学到的知识。

## AppWorld

Trivedi 等 2024 年发布的 agent benchmark：在模拟的邮件、文件系统等日常应用和 API 环境里，让 agent 写代码调用 API 完成任务，分 test-normal 和 test-challenge 两档难度。指标为 TGC（Task Goal Completion，单个任务完成率）和 SGC（Scenario Goal Completion，同一场景下全部任务都完成的比例），有公开排行榜。

## AutoGPT

2023 年流行的开源 agent 工具：把高层目标分解成多个子目标，再用 ReAct 式循环逐个执行。Voyager 论文把它改写成 Minecraft 里的基线。

## AWM

Agent Workflow Memory（Wang 等，2024），web agent 从过去的轨迹里归纳出可复用的工作流存进记忆，任务完成后再更新。PlugMem 把它作为 WebArena 上的任务专用记忆基线。

## BBH

BIG-Bench Hard，从 BIG-Bench 中挑出的 23 个较难子任务、约 6,500 道题，常用于评测思维链提示下的语言和符号推理。

## BM25

经典的稀疏检索打分函数，按词频和逆文档频率给文档打分，擅长关键词精确匹配。GAM 把它作为研究者的三种检索工具之一。

## BrowseComp

OpenAI 2025 年发布的网页浏览 benchmark，共 1,266 道答案简短但很难找的问题，agent 通常要几十到上百次搜索和访问网页才能找到证据。BrowseComp-Plus 是在它基础上配了固定语料库的版本。

## BrowseComp-Plus

在 OpenAI 的 BrowseComp 基础上构建的深度研究类 benchmark，为问题配了一个固定的文档语料库，agent 只在这个语料库里检索。语料固定后结果可以复现，也能把检索器的效果和 agent 的推理能力分开评估。

## BrowseComp-ZH

BrowseComp 的中文版本，题目针对中文网页环境编写，共 289 题。

## CL-Bench

Continual Learning Bench，测 agent 能否借助记忆完成长程任务的 benchmark。Anthropic 2026-11 的记忆 blog 用了它 1.0 版里的数据库问答任务：每题开新会话，答完告知正确答案，模型只能靠跨会话保留的记忆目录积累经验。

## Claude Code

Anthropic 的编程 agent，2025-02 以 research preview 形式发布，能在终端里读写代码、运行命令。

## Claude Managed Agents

Anthropic 提供的托管 agent 平台，带跨会话保留的记忆目录和 dreaming 功能。Anthropic 2026-11 的记忆 blog 用它跑 CL-Bench 和宝可梦实验。

## Claude Mythos Preview

Anthropic 以预览形式提供的模型，2026 年发布。Anthropic 2026-09 的 blog 中训练代码提速、研究下一步判断和员工问卷等内部指标都用到它。

## Claude Opus 5.5

Anthropic Claude Opus 系列的一个版本，2026-11 前已发布。十字路口 2026-11-08 一期播客里，嘉宾谷雨用它举例说明 Computer Use 的操作层面已基本解决。

## Claw-Eval

在隔离沙箱里运行的容器化 agent 评测平台；TokenPilot 论文用其 General 任务组，161 个多步服务编排和分析任务。评分以安全为乘法门槛，再按完成度和扰动下的鲁棒性加权。

## CommonsenseQA

基于 ConceptNet 构造的五选一常识问答数据集，共 12,247 题，训练集 9,741 题、dev 集 1,221 题，test 集不公开；常缩写为 CQA。

## ContextBench

CLM 论文（arXiv 2609.37725）提出的上下文管理诊断 benchmark，含 Needle Retention、Sudoku Sketchpad、KV Store、Log Triage 四个合成任务。任务不需要额外推理或知识，输入总量最高到上下文上限的 24 倍，只测 agent 怎样管理上下文。

## CORE-Bench

评测 agent 计算复现能力的 benchmark（Computational Reproducibility Agent Benchmark）：给定已发表论文附带的代码和数据，agent 要配好环境、跑通代码，并回答关于运行结果的问题。

## CoT

chain-of-thought prompting，Wei 等 2022 年提出的提示方法：让模型在给出答案前先写出中间推理步骤。CoT-SC 是它的 self-consistency 变体，采样多条推理链后取多数答案。

## CWQ

ComplexWebQuestions，Talmor 和 Berant 2018 年在 WebQSP 基础上加入组合、比较、最高级等约束改写出的知识库问答 benchmark，答案在 Freebase 上，比 WebQSP 需要更多跳和更多分支。

## DGX Spark

NVIDIA 的桌面级 AI 计算机，128GB 统一内存。You don't need long context 论文（arXiv 2611.05306）用它测本地部署时生成延迟和显存随上下文长度的变化。

## DialSim

基于《老友记》《生活大爆炸》《办公室》剧本构建的长期多方对话问答数据集，覆盖 1,300 个会话；A-MEM 论文用它作 LoCoMo 之外的第二个评测集。

## DischargeQA

ExpRAG 论文基于 MIMIC-IV 构建的出院问答 benchmark，共 1,280 题：诊断推断 436 题、用药推断 444 题（多选，选全才算对）、出院指导 400 题（单选）。背景只给决策时刻之前的病历内容，避免泄露答案。

## DPO

Direct Preference Optimization，直接用偏好对训练语言模型的方法，不单独训练奖励模型、也不跑强化学习。

## Dynamic Cheatsheet

Suzgun 等 2025 年提出的测试时学习方法：推理中维护一份外部 cheatsheet，积累可复用的策略和代码片段，每一步由 LLM 重写整份 cheatsheet（累积模式 DC-CU）。ACE 论文以它为主要基线。

## EdgeBench

在真实软件仓库里做长时间优化的 benchmark：agent 在无网络的容器里改进一个代码库，由评测器按 0–100 打分。CLM 论文从中选了 10 个任务，称为 EdgeBench-10，每次运行 12 小时。

## estimated optimized retail cost

You don't need long context 论文（arXiv 2611.05306）定义的成本估算：以闭源模型的标价为完整窗口下的价格，按实测吞吐比把价格线性降到 16K 窗口时的约 20%，再按新输入、缓存输入和输出 token 分别计价。它假设服务方按窗口大小部署和定价，不是现行实际价格。

## FEVER

Thorne 等 2018 年发布的事实核验 benchmark：每条陈述按 Wikipedia 中能否找到依据，标为 SUPPORTS、REFUTES 或 NOT ENOUGH INFO。

## FinanceBench

Patronus AI 发布的金融问答 benchmark，问题基于美国上市公司的 SEC 文件。XRAG 整理的版本有 37,885 篇文档、覆盖 40 家公司，测试集 100 题。

## FiNER

Loukas 等 2022 年发布的金融命名实体识别 benchmark：给 XBRL 财务文档里的 token 标注 139 种细粒度实体类型之一。ACE 论文用它和数值推理任务 Formula 测金融领域的上下文适应。

## FLARE

Forward-Looking Active REtrieval，Jiang 等 2023 年提出的自适应检索方法：先预测下一句，句中出现低置信 token 时用这句去检索，再重写这一句。MA-RAG 和 ExpRAG 都把它当作对照。

## FRAMES

Google 发布的多跳问答 benchmark，824 道题，每题要综合 2 到 15 篇 Wikipedia 文章作答。You don't need long context 论文把它改成 agent 在固定 Wikipedia 语料里逐步检索的形式。

## GEPA

Genetic-Pareto，Agrawal 等 2025 年提出的提示词优化方法：收集执行轨迹，用自然语言反思诊断错误、提出新的完整提示词，再用遗传式 Pareto 搜索保留表现好的候选。ACE 论文的离线基线之一。

## GPT-J

Wang 和 Komatsuzaki 2021 年发布的开源自回归语言模型，Toolformer 论文记为 6.7B 参数，并以它为底座模型。

## GRPO

Group Relative Policy Optimization，DeepSeekMath（2024）提出的强化学习算法。对同一个提示采样一组回答，用组内奖励的相对高低估计优势，因此不需要单独训练价值模型（critic）。

## GSM8K

OpenAI 2021 年发布的小学数学应用题数据集，约 8.5K 道题，答案为一个数字，常用 Exact Match 评分，也常用于评测思维链提示。

## Harvey LAB

法律 AI 公司 Harvey 发布的 benchmark：给一组文档，要求生成法律简报，再按一张评分条件清单打分。Anthropic 2026-11 的记忆 blog 用它测 agent 维护的 wiki 对哪类任务有用。

## Heilbronn triangle problem

Heilbronn 三角形问题：在单位区域内放置 n 个点，使任意三点构成的三角形中面积最小的那个尽可能大。AlphaEvolve 和 OpenEvolve 把它用作数学优化测试题。

## HLE

Humanity's Last Exam，由大量领域专家编写的高难度学术问答 benchmark，覆盖数学、自然科学和人文等学科；深度搜索类论文常用其中的纯文本题子集评测。

## HotpotQA

Yang 等 2018 年发布的多跳问答 benchmark，回答每个问题要综合两段或更多 Wikipedia 段落。ReAct 论文只给模型问题、不给支撑段落，指标为 exact match（EM）。GAM 用的是 MemAgent 整理的记忆评测版，把支撑段落和干扰段落拼成 56K、224K、448K 三档长度，指标为 F1。

## HumanEval

OpenAI 2021 年发布的代码生成 benchmark：164 道 Python 函数题，按函数签名和文档字符串写出函数体，用隐藏单元测试判定，常用指标是 pass@1。

## HumanEvalFix

OctoPack 工作发布的短代码修复 benchmark：要求模型修复带 bug 的函数，用单元测试判定，测试集 164 题，覆盖 Python、JavaScript、Java、Go、C++、Rust。

## HyDE

Hypothetical Document Embeddings，先让 LLM 按查询写一段假想答案，再用这段文字的向量去检索真实文档，让查询更接近被索引文档的写法。

## IMO-GradingBench

Luong 等 2025 年发布的奥赛证明评分 benchmark：1,000 份解答，参考评级分 Incorrect、Partial、Almost、Correct 四档。Memory Trap 论文用它测记忆是否让模型给用户的证明打分偏高或偏低。

## ImpossibleBench

Zhong 等 2026 年发布的 benchmark，把 SWE-bench 的测试改成与需求冲突，没有正确补丁能通过，所以通过即说明模型走了违反需求的捷径，例如改测试；用来测 coding agent 的作弊倾向。

## InterCode

Yang 等 2023 年发布的交互式编程框架，把编程任务表述为 agent 在 Docker 容器里执行命令、读取执行反馈的循环；其中 InterCode-Bash 环境即 SWE-agent 论文的 Shell-only 基线。

## LAMA

Petroni 等 2019 年发布的事实知识探测 benchmark：把事实写成缺一个词的陈述句让模型补全。Toolformer 论文用其中的 SQuAD、Google-RE、T-REx 子集。

## LeetcodeHardGym

Reflexion 论文发布的代码生成环境：40 道 LeetCode 困难题，均在 2022-10-08 之后发布，覆盖 19 种编程语言。

## LiCoMemory

Huang 等 2026 年的对话记忆方法，按实体在图上检索并取回原始对话块。PlugMem 把它作为 LongMemEval 上的任务专用基线，只在 100 条子集上评测。

## Llama 2

Meta 2023 年发布的开放权重大语言模型系列，有 7B、13B、70B 等规模，另有对话微调版 Llama 2-Chat。

## LLM-as-a-Judge

用一个 LLM 按提示给的标准评价回答或产出的做法，可以打分，也可以在两个回答间判胜负。

## LoCoMo

评测长期对话记忆的数据集（Maharana 等，2024），两人跨多次会话聊日常，每段对话配一组问答，按单跳、多跳、时间、开放域、对抗分类；也写作 LOCOMO。A-MEM 论文说对话平均约 9K token，Mem0 论文说约 26000 token。

## Long-MT-Bench+

Pan 等（SeCom，2025）从 MT-Bench+ 改造的长期对话记忆 benchmark，把五段连续会话拼成一段长对话并补充长程问题，共 11 段对话，没有检索标注。

## LongMemEval

Wu 等发表于 ICLR 2025 的聊天助手长期记忆 benchmark，500 道问题，分单会话、多会话、知识更新、时间推理等类型；-s 版每题约 50 段会话，-m 版约 500 段。

## LOONG

多文档长上下文问答 benchmark，1,600 道题，一道题通常依赖多份完整的财报、法律案例或论文，中英文都有，证据有意分散在多份文档里。

## MBPP

Mostly Basic Python Problems，Google 2021 年发布的入门级 Python 编程 benchmark，按自然语言描述写函数，用单元测试判定。

## MedCPT

Jin 等 2023 年用 PubMed 检索日志训练的医学检索模型，包括检索器和交叉编码器重排器。MedRGAG 和 MA-RAG 都用它的重排器给 BM25 初检结果重新打分。

## MedQA

Jin 等 2021 年发布的医学选择题 benchmark，题目来自美国执业医师资格考试（USMLE）等考试；MedRGAG 用的是英文测试集 MedQA-US，共 1,273 道四选一题。

## MedXpertQA

Zuo 等 2025 年发布的专家级医学选择题 benchmark，题干信息密集、选项多（Text 子集为十选一）。MA-RAG 用其中按身体系统切出的 1/5 共 490 题做测试。

## Mem-α

Wang 等 2025 年的工作（arXiv 2509.25911），用强化学习训练记忆构建策略。MemCoE 把它作为 RL 记忆代理基线，用 Qwen3-4B。

## MemAgent

Yu 等 2025 年的工作，用强化学习训练一个记忆 agent，在固定长度的上下文里有选择地保留和覆盖长对话历史。MemCoE 把它作为 RL 记忆代理基线；GAM 用的 HotpotQA 记忆评测版也由它整理。

## METR time horizon

METR 提出的能力度量：在一组任务上，模型能以 50% 可靠度完成的任务，对应熟练的人需要多长时间。Anthropic 2026-09 的 blog 引述这一时长约每四个月翻一番。

## MIMIC-IV

美国 Beth Israel Deaconess 医学中心去标识化的电子病历数据库，含结构化的诊断、处方、操作表格和出院小结等文本，供研究申请使用。ExpRAG 用它当病例经验库。

## Mind2Web

OSU NLP 组 2023 年发布的 web agent benchmark，任务取自真实网站，要求 agent 按自然语言指令完成网页操作。Online-Mind2Web 是它在真实在线网站上评测的变体。

## MineDojo

NVIDIA 等 2022 年发布的开源 Minecraft AI 框架，含模拟环境和从 YouTube、Wiki、Reddit 收集的知识库。Voyager 的实验环境建在它之上。

## Mineflayer

控制 Minecraft 机器人的开源 JavaScript 库，提供移动、挖掘、合成等高层 API。Voyager 让 GPT-4 写调用它的代码来行动。

## mini-swe-agent

SWE-agent 团队发布的极简软件工程 agent harness：每轮只发一个 Bash 命令，动作和结果逐条追加进对话。You don't need long context 论文以它为基础 harness，并推广出面向非编程任务的 mini-agent。

## ModernBERT

Warner 等 2025 年发布的 BERT 类编码器，支持更长的输入。MA-RAG 用 1.49 亿参数的 ModernBERT-base 训练回答对错的评估器。

## MT-Bench

多轮对话评测集，覆盖数学、代码、推理、角色扮演、写作等类别，由 GPT-4 按 10 分制给回答打分。

## Multi-Session Chat

Xu 等 2021 年发布的多会话对话数据集（MSC），由众包标注者扮演固定人设、跨五次会话聊天；MemGPT 论文在它之上加了第六次会话的问答来测记忆。

## NarrativeQA

Kočiský 等 2018 年发布的长文阅读理解 benchmark，输入是整本书或整部电影剧本。

## NaturalQuestions-Open

Natural Questions 的开放域版本：问题来自真实的 Google 搜索查询，答案由人工从 Wikipedia 标注，评测时模型只拿到问题本身或检索到的段落。

## NeoLab

业内对新一批 AI 研究型创业公司的称呼，介于头部前沿实验室和应用型创业公司之间，通常由研究者创办、以研究方向立身。

## NIAH

Needle in a Haystack，在长篇无关文本的指定深度插入一句目标事实，再提问这条事实，用来测模型在长输入中的检索能力。

## OpenEvolve

社区开发的开源框架，仿照 DeepMind 的 AlphaEvolve 实现，并非 DeepMind 官方发布。LLM 反复提出程序改动，评测函数给每个候选程序打分，按进化算法保留得分更高的版本并在其上继续变异。

## perplexity

困惑度，语言模型对一段文本的预测难度，等于平均负对数似然的指数；某个 token 的困惑度越低，说明模型越能根据前文猜到它。LLMLingua 用小模型的困惑度判断哪些 token 可以删掉。

## PersonaBench

Salesforce 发表于 ACL 2025 的个人信息检索 benchmark，合成用户的私有文档（和朋友的对话、与 AI 的对话、购物记录）配查询，测检索个人记忆的能力。

## PersonaMem

Jiang 等发表于 COLM 2025 的个性化记忆 benchmark，模拟用户与 LLM 的多轮会话历史，偏好随时间变化，以多选题测回答是否符合用户当前画像；RF-Mem 用了 32K、128K、1M 三种规模。

## PinchBench

评测通用 agent 完成真实任务的 benchmark，持续更新；TokenPilot 论文用的冻结快照有 123 个任务、11 个类别，包括办公、研究、写作、编程、CSV 和日志分析、会议纪要等，按交付物上的检查项打分。

## Polyglot

Aider 团队维护的编程 benchmark，题目涵盖 C++、Go、Java、JavaScript、Python、Rust 等多种语言，多数题要在单个文件里从零实现解法；排行榜报告 pass@2。

## PrefEval

评测 LLM 能否在长的多会话对话里推断、取回并遵循用户偏好的 benchmark，覆盖 20 个日常话题、1,000 个偏好与查询对，有生成和四选一两种形式。MemCoE 用四选一形式，在偏好和提问之间插入 50 轮无关对话。

## prefix-reuse FLOPs

CLM 论文定义的推理成本指标：按带前缀缓存的推理服务计算整条轨迹的理论 FLOPs，包括解码、预填，以及上下文中段被编辑后从第一个不匹配位置起的重预填。

## Project Glasswing

Anthropic 的网络安全项目，用 Claude Mythos Preview 在重要软件系统中查找漏洞。

## Qwen

阿里巴巴通义团队发布的开源大模型系列。CLM 论文用到的 Qwen3.6-27B 是混合架构，64 层中 48 层为线性注意力；另一个是 Qwen3.5-9B。

## RULER

NVIDIA 发布的合成长上下文测试集，13 个任务，包括多种 needle 检索变体、变量追踪、高频词提取和多跳问答，用来测模型的有效上下文长度。

## Selective-Context

Li 2023 年提出的提示词压缩方法：用小语言模型计算每个词、短语或句子的自信息，删掉信息量低的部分。LLMLingua 的直接前作和主要基线。

## Self-Consistency

Wang 等 2023 年提出的解码策略：对同一问题采样多条推理链，取出现次数最多的答案。MA-RAG 把它改成停止条件，候选不一致时再检索。

## Self-RAG

Asai 等提出的检索增强方法：训练模型输出特殊的反思标记，自行判断是否需要检索、检索结果是否相关、回答是否有依据。XRAG 把它归为条件式编排。

## SGLang

开源的 LLM 推理服务框架。它的 RadixAttention 用基数树管理 KV cache，让共享前缀的请求复用已算好的缓存。

## Smallville

Generative Agents 论文自建的像素风沙盒小镇，有咖啡馆、酒吧、学校、住宅等场所，住着 25 个 agent。

## Software World

CLM 论文自建的多仓库优化任务：六个 agent 各负责一个仓库（requests、urllib3 和四个下游包），并行工作 24 小时以上提升性能，在 agent 看不到的下游包基准上按几何平均加速比打分。

## SWE-bench

Princeton 团队 2023 年发布的软件工程 benchmark，任务取自真实 GitHub 仓库的 issue：模型要生成代码补丁，用当初修复该 issue 的 PR 中的测试判定是否解决。SWE-bench Verified 是 OpenAI 于 2024 年发布的 500 题子集，题目经过人工核验。

## SWE-bench Lite

SWE-bench 的 300 题标准子集，只收自包含的功能性 bug 修复。SWE-agent 论文在它上面做消融和分析。

## SWE-bench Verified

OpenAI 经人工筛选的 SWE-bench 子集，共 500 题，保留确认可解的任务。

## SycophancyEval

Sharma 等 2024 年发布的迎合行为评测集，含用户自称写的错误数学解答、带谬误的论证和诗作对比等反馈任务。Memory Trap 论文用它测记忆是否让模型放过用户的错误。

## TALM

Tool Augmented Language Models，Parisi 等 2022 年的工作，用自监督目标迭代地教模型调用计算器和搜索引擎，只在针对下游任务微调的设置下验证。Toolformer 论文称它是最接近的前作。

## TBLite

OpenThoughts-TBLite，由 OpenThoughts-Agent 团队发布的终端 agent benchmark，定位是便于快速迭代的高信号任务集。CLM 论文按 TerminalBench 2.1 的方式设置轮数、时限和评分。

## TC-RAG

Jiang 等 2025 年提出的医学 RAG 框架，把检索过程建模为带栈式记忆和状态变量的系统，由状态决定何时检索、检索什么。MA-RAG 把它列为最强的检索基线。

## TerminalBench

评测 agent 在终端环境中完成任务的 benchmark，也写作 Terminal-Bench。每个任务在容器里运行，agent 通过命令行操作，由任务附带的测试脚本判定是否完成。

## TextGrad

Yuksekgonul 等 2025 年的通用提示优化器，把 LLM 生成的自然语言批评当作"梯度"迭代改写提示词。

## Tongyi DeepResearch

阿里巴巴通义实验室发布的开源深度搜索 agent 模型，常用版本为 30B 总参数、3B 激活参数的 MoE 模型（Tongyi-DeepResearch-30B-A3B）。

## WebArena

Zhou 等 2024 年的网页 agent benchmark，812 个任务分布在购物、GitLab 等 5 类站点，由 241 个意图模板实例化，用程序化检查判断任务是否完成。

## WebQSP

WebQuestionsSP，Yih 等 2016 年发布的知识库问答 benchmark，问题来自 Google 搜索建议，标注了 Freebase 上的语义解析和答案，多为一到两跳。

## WebShop

Yao 等 2022 年发布的模拟网购环境，含 118 万件真实商品和 1.2 万条人写的购物指令，agent 通过搜索、点选商品和选项完成购买，按平均得分（满足的属性比例）和成功率评测。

## Zep

为 AI agent 提供记忆管理的平台，把记忆存成图；Mem0 论文把它作为基线之一，并描述它在每个节点存一份摘要、在边上存事实。

## Zettelkasten

卡片盒笔记法：每张卡片只记一个原子化的想法，卡片之间用链接相连，知识网络随新卡片加入而生长。A-MEM 借用了这一组织方式。

## τ-bench

Sierra 2024 年发布的工具-agent-用户交互 benchmark：agent 与模拟用户对话，通过工具调用查询和修改数据库，在零售（Retail）和航空（Airline）两个客服领域里按业务规则完成退款、改签等操作，由程序检查最终数据库状态评分。
