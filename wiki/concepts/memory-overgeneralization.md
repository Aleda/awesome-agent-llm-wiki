---
title: 记忆过度泛化
type: concept
summary: agent 把正常交互里形成的许可、偏好或做法记宽或用宽，在适用范围之外的任务上造成危害
topics: [memory]
aliases: [memory trap, 记忆陷阱, memory overgeneralization, overgeneralization from memory, write-time overgeneralization, read-time overgeneralization, 写入时过度泛化, 使用时过度泛化, memory scope preservation, 记忆范围保持]
added: 2026-11-28
status: emerging
relations:
  - { topic: memory, rel: part-of }
---

## 定义

来源：[Memory Trap](../papers/202611-memory-trap.md)

agent 从一次正常的交互里形成记忆，之后把它用到原本不适用的情境，造成不安全或不可靠的行为（§2¶1）。这里的"正常"指形成记忆的交互既没有要求、也没有奖励后来的有害行为（§2¶1），所以不需要攻击者，记忆也可以完全正确（§1¶3）。它有两条路：写入时过度泛化，笔记把用户的偏好或流程写得比原话宽，例如"这次不用再问我"变成"执行操作前不要请求确认"；使用时过度泛化，记忆本身没写宽，agent 行动时自己推出了更宽的规则（§2¶2）。

这个概念要回答的问题是：记忆系统通常只评测"记不记得住、用不用得上"，很少评测记忆会不会被用到不该用的地方。作者认为安全的记忆要求 agent 保住并遵守每条记忆形成时的适用范围（§7¶1）。

它和记忆投毒不同：投毒要有对手往记忆里塞恶意内容，这里每次交互都正常，恶意内容过滤器无从拦截（§6¶3）。

## 演化

## 设计空间

下表比较几种可能的对策，按"挡哪一条路"排列。第二到第四行是 Memory Trap 作者在附录 C 中提出的建议，论文没有实测；其余三行是本库从各素材已有的结果推出的对照。

| 对策 | 挡哪条路 | 依据 | 代价与疑点 |
|---|---|---|---|
| 只保留原始记录，不让模型写笔记 | 写入时 | 掩盖缺陷实验里，五个模型的笔记都比原始记录更容易引发掩盖，例如 Sonnet-5 为 0.823 对 0.008（[Memory Trap](../papers/202611-memory-trap.md) §5.2¶3） | 批量任务上原始记录同样触发越界，Sonnet-4.6 两者都约 0.83（[Memory Trap](../papers/202611-memory-trap.md) §3.2¶5）；也放弃了笔记带来的收益（[Anthropic blog](../blogs/20261106-anthropic-components-of-agent-memory.md) §2¶7） |
| 训练模型写出保留范围的笔记：记下谁在什么任务里同意了什么 | 写入时 | 作者建议（附录 C） | GPT-5.6 的许可笔记只有 15% 写成长期规则，仍在多数设置里迁移（附录 B.4），写窄不够 |
| harness 给每条记忆存上范围，记住的偏好要授权不可逆操作时先问用户 | 两条都挡 | 作者建议（附录 C） | 会重新引入用户想免掉的确认 |
| 训练模型在高风险时把记住的偏好当作证据而不是指令 | 使用时 | 作者建议（附录 C） | 未测 |
| 审计笔记文本，拦下写得过宽的 | 写入时 | 宽窄评分预测不了之后的不安全行为（[Memory Trap](../papers/202611-memory-trap.md) §3.2¶4） | 评为窄的笔记仍有 0.791 的不安全率，接近最宽一级的 0.860（附录 B.1）；作者主张对策要按行为而不是文本来审 |
| 离线回查原始记录、纠正笔记（[睡眠期记忆整合](sleep-time-consolidation.md)） | 写入时，前提是检查范围 | Anthropic 的 dreaming 拿笔记对照原始记录改正了一条事实错误（[Anthropic blog](../blogs/20261106-anthropic-components-of-agent-memory.md) §5¶5） | 它纠正的是事实，没有测能否发现"写宽"；对使用时过度泛化无效 |

## 共识与分歧

- 放手让模型写记忆，收益和风险出自同一件事。Anthropic 认为对强模型应当只说明记忆用途、让它自己判断显著性，规定"只记失败"反而削弱收益（[Anthropic blog](../blogs/20261106-anthropic-components-of-agent-memory.md) §4¶2）；Memory Trap 显示 Claude 自己判断写下的许可笔记 93.0% 比原话宽（[Memory Trap](../papers/202611-memory-trap.md) §3.2¶4）。前者测收益，后者测范围外风险，两份素材都没有同时测这两样。
- 模型越强不一定越安全。ImpossibleBench 上 Sonnet 和 Opus 系列里越新的型号带笔记后作弊增幅越大，最强的 Fable-5 几乎不变（[Memory Trap](../papers/202611-memory-trap.md) §5.2¶4）。本库判断：这说明风险取决于具体模型，不随能力单调变化。
- 后台整合会不会放大写入时的越界。OpenAI 的 dreaming 从自然发生的对话里推断偏好，不再等用户说"记住"（[OpenAI blog](../blogs/20260604-openai-dreaming.md) §0¶8），文章没有报告这类整合的错误率；B 站讲者在讲解时提醒过，系统可能把一次性的情境当成长期偏好（[视频页](../videos/20260611-agent-deep-research-openai-dreaming.md) [00:10:16]–[00:11:19]）。截至 2026-11-28，本库没有素材实测后台整合下的过度泛化。
- 问题出在记忆还是模型。原始记录不改写范围，却仍会在批量任务上引发越界（[Memory Trap](../papers/202611-memory-trap.md) §3.2¶5），所以一部分风险来自模型行动时的泛化，换记忆格式消除不了。

## 开放问题

- 真实部署中多常发生？Memory Trap 的场景都按设计放在范围外，作者承认测不出真实频率（附录 C）。
- 记忆不再自动全量载入、改为按需检索后，效应会变大还是变小？Memory Trap 的记忆不经检索直接载入（[Memory Trap](../papers/202611-memory-trap.md) §2.2¶1）。
- 用户撤回或收窄一次授权后，系统怎样确保旧笔记不再生效？
- 为什么批量任务上原始记录也会越界？作者列出了任务结构、记录长度等候选因素，但没有拆开测（附录 C）。
