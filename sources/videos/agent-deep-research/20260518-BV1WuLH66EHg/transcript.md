---
title: "[Agent记忆] ICLR26-RF-Mem-熟悉度驱动的快慢双路径记忆检索"
url: "https://www.bilibili.com/video/BV1WuLH66EHg/"
channel: agent-deep-research
upload_date: "20260518"
duration_minutes: 9
fetched: "2026-11-28"
subtitle: zh (mlx-whisper large-v3-turbo) 未校对
---

[00:00:00] 今天接着聊长期记忆。上一次MemGuest讨论的是,记忆库怎么组织成多力度关联图,RFMem问的是另一个更运行时的问题。每次用户发问,Agent到底该秒查一下,还是应该多想几轮。 也就是说,他不是改记忆怎么存,而是改记忆怎么找。 对,RFMem的核心主张是,用户记忆检索不应该只有一次性TopK,熟悉的问题可以走快速Familiarity路径,不熟悉或不确定的问题才启动慢一点的,Recollection路径在嵌入空间里逐步重构证据。 这边论文的正式信息是什么? 论文标题是Evoking User Memory, Personalizing LLFM via Recollection Familiarity Adaptive Retrieval,ICLR2026 Poster。 作者来自大连理工大学、香港城市大学、华为和中国科学技术大学。RFMem在论文里的全称是Recollection Familiarity Memory Retrieval。
[00:01:05] 他为什么要从认知科学借概念? 论文借的是Recollection Familiarity双加工理论。 Familiarity是快速的熟悉感,像你看到一张脸立刻觉得认识。 Recollection是更慢的情境回忆,会把时间、地点、来源和相关片段重新拼起来。 RFMem把这两种模式映射到检索器里。 传统向量检索对应哪一种? 传统一次性相似度TopK基本对应Familiarity,快、便宜,但容易只抓表层相似。 比如问题里有医疗决策,检索可能命中几条看起来健康相关的碎片, 却漏掉用户长期强调的偏好寻证、常规医学和安全性这些更完整的背景。 那他的第一步是什么? 第一步叫Probe Retrieal,也就是探针检索。 系统先用原始问题做一次快速检索,拿到候选记忆和相似度分数,然后计算两个信号,平均相似度表示整体有多像,分布商表示候选结果是否集中。
[00:02:06] 平均相似度和商怎么决定路线? 如果平均相似度高,说明问题和记忆很熟,直接走Familiarity。 如果平均相似度低,说明没找到明确方向,就走Recollection,中间区域看商。 商低说明候选集中,仍可快取。 商高说明候选分散,需要慢回忆。 给个产品直卷,什么问题会走快路径? 比如用户问,我之前说过自己常用哪种笔记工具。 如果历史里有非常明确的匹配,TopK就够了。 快路径的价值是低延迟,低成本,不为了复杂性而复杂化。 论文实验里,他也把Dance Retrieval看作Familiarity基线。 什么问题需要慢回忆? 比如,帮我总结上个月讨论过的技术方案,优缺点。 线索可能分散在多段历史里,表层相似不一定最强。 Recollection,路径会围绕初步后选继续扩展,把可能相关的证据链一步步找出来。
[00:03:07] 慢,路径具体怎么做,不是让大模型慢慢想吧? 不是,它主要在Embedding空间里做。 每一轮先检索TopN后选,再用K-Means把后选记忆聚成几个簇。 每个簇的Centroid代表一个语义方向, 然后把当前QueryCentroid和原始Query残差信息混合,生成新的Recollect Query。 这里的Alpha Mix起什么作用? Alpha Mix控制查询,稳定性和探索性的平衡。 太靠近原始Query就扩不出去,太靠近Centroid又可能飘到无关方向。 论文附录的敏感性分析显示,中等Alpha往往更稳,因为它既保留问题意图,又允许沿相关记忆处扩展。 那回忆会不会失控,越找越多? 它被明确限制住了。 BeamWise控制每轮保留多少分支,Fanout控制每个分支扩多少候选。
[00:04:08] MaximumRounds控制最多走几轮。 论文的实现细节里,PersonaMem主实验用B等于3,F等于2,并设置上下预值来控制切换。 所以RFMem的关键不是慢,而是按需慢。 正是,Recollection,Only,会把所有问题都当复杂问题处理,延迟更高。 Dense Retrieval会把所有问题都当简单问题处理,召回可能不足。 RFMem的价值是把不确定性变成路由信号,只在值得的时候多花计算。 实验是怎么验重的? 它用了三个数据集。 PersonaMem测个性化生成准确率,包含32K、128K和EM三种记忆规模。 PersonaBench和LongMemEvival测个人记忆检索的Recall。 机线包括Zero Memory、Full Context、Dense Retrieval,也包括直走Recollection的版本。 先说PersonaMem的结果。
[00:05:08] PersonaMem上,RFMem在三个规模都拿到最高Overall Accuracy。 32K下是0.6350,高于Full Context的0.6129和Dense Retrieval的0.5908。 128K下是0.5394,EM下是0.4589。 而Full Context已经超出上下文窗口。 它的延迟真的可控吗? 论文报告的趋势是可控的。 PersonaMem32K下,RFMem检索时间是5.09毫秒。 Recollection Only是7.09毫秒。 128K下,RFMem是4.27毫秒。 Recollection Only是7.86毫秒。 它比始终慢回忆更省。 检索任务上呢? PersonaBench上,用Mini LM时,RFMem的Overall Recall at 10是0.6071,略高于Familiarity的0.5964和Recollection的0.6062。
[00:06:09] LongMemEval上,用BGE时,RFMem在小规模设置的Recall at 5是0.8186,高于Familiarity的0.7924。 这个提升听起来不总是很大,应该怎么理解? 这是个好问题。 RFMem不是那种用巨大额外成本换大幅分数的系统,而是做取舍,在多数情况下保持接近one shot的延迟,同时在复杂查询上补足召回。 它的卖点是稳定、轻量、可插拔,而不是单表里碾压所有指标。 可插拔体现在哪里? 论文做了三类,Adaptive实验。它可以叠加在Memory Bank这类离线Summary Index上,也可以接在High DE查询扩展后面。 还可以作为SearchOE迭代检索中的Retrieval Layer,也就是说RFMem不是替代所有记忆系统,而是给检索层加一个双路径控制器。 那和MemGas到底怎么互补?
[00:07:10] MemGas更像在问记忆库内部怎么组织,多力度,关联图,图传播。 RFMem更像在问面对这个查询怎么检索,直接快取还是启动慢回忆。 工程上可以想象MemGas提供更好的记忆结构,RFMem在上面做按需检索调度。 这篇论文最值得借鉴的工程点是什么? 我认为是把不确定性钳制到检索控制里。 很多系统只关心拿回多少条结果,但RFMem会先问,这些结果是不是足够集中,足够可信? 如果不是,再花更多预算,这比固定TopK或固定多轮检索都更符合真实产品约束。 它有什么边界? 有几个。 第一,List Entropy只是轻量代理,不能完全理解任务难度和用户意图。 第二,路由依赖Embedding空间校准,检索器质量会影响判断。 第三,当前主要验证文本对话记忆,还没有完整覆盖多模态历史、时间更新和记忆冲突。
[00:08:16] 个性化记忆还会带隐私风险吧? 对,论文伦理部分也提醒,RFMem更擅长重新换起长期用户历史。 这意味着真实部署要防止敏感信息被意外带回上下文,也要避免系统过度放大用户特征或形成不当画像,检索更强,不等于可以无约束地记住和换起一切。 最后用一句话收束,它推进了什么? RFMem推进的是一种检索控制范式,让个性化Agent先判断自己熟不熟,熟悉就快检索,不熟悉再慢回忆。 长期记忆系统的关键不只是记得多,而是在合适问题上用合适深度把记忆换起来。
