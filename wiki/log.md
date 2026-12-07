---
title: 操作日志
type: raw
---

追加式操作日志，每次创建或更新 wiki 页面后在文件末尾加一行，不修改已有行。

格式：`YYYY-MM-DD 操作 · 页面`

- `操作` 是简短动词短语，如「新建」「更新」「合并」「录入素材」。
- `页面` 是相对 `wiki/` 的路径，如 `papers/2611-you-dont-need-long-context.md`；一次操作涉及多个页面时用顿号分隔列出。

示例：

```
2026-11-26 新建 · papers/2611-you-dont-need-long-context.md
```

2026-11-26 新建 · topics/agent.md、topics/context.md、topics/memory.md、topics/rsi.md、topics/continual-learning.md
2026-11-26 更新 · glossary.md、index.md
2026-11-27 录入素材 · papers/202609-context-language-models.md、videos/20261125-agent-deep-research-clm.md
2026-11-27 新建 · concepts/model-managed-context.md、concepts/suffix-cache-reuse.md、concepts/success-gated-efficiency-reward.md、entities/meta.md、entities/uw.md
2026-11-27 更新 · topics/context.md、glossary.md、index.md
2026-11-27 更新 · papers/202609-context-language-models.md、videos/20261125-agent-deep-research-clm.md、concepts/model-managed-context.md、concepts/suffix-cache-reuse.md、concepts/success-gated-efficiency-reward.md、glossary.md、index.md
2026-11-27 录入素材 · papers/202611-you-dont-need-long-context.md
2026-11-27 新建 · concepts/frequent-context-compaction.md、concepts/semantic-state-space-model.md、entities/nvidia.md
2026-11-27 更新 · concepts/model-managed-context.md、concepts/suffix-cache-reuse.md、topics/context.md、glossary.md、index.md
2026-11-27 更新 · papers/202611-you-dont-need-long-context.md、concepts/frequent-context-compaction.md、concepts/semantic-state-space-model.md、concepts/model-managed-context.md、concepts/suffix-cache-reuse.md
2026-11-27 录入素材 · blogs/20260918-anthropic-when-ai-builds-itself.md
2026-11-27 新建 · concepts/ai-rd-uplift-measurement.md、concepts/human-bottleneck-in-ai-rd.md、concepts/verifiable-coordinated-slowdown.md、entities/anthropic.md、entities/jack-clark.md
2026-11-27 更新 · topics/rsi.md、glossary.md、index.md
2026-11-27 新建 · concepts/automated-ai-research.md
2026-11-27 更新 · blogs/20260918-anthropic-when-ai-builds-itself.md、concepts/ai-rd-uplift-measurement.md、concepts/human-bottleneck-in-ai-rd.md、concepts/verifiable-coordinated-slowdown.md、topics/rsi.md、index.md
2026-11-27 录入素材 · podcasts/20261108-crossing-gu-yu.md
2026-11-27 新建 · concepts/memory-notes.md、concepts/streaming-task-evaluation.md
2026-11-27 更新 · concepts/automated-ai-research.md、topics/rsi.md、topics/continual-learning.md、topics/memory.md、glossary.md、index.md
2026-11-27 更新 · podcasts/20261108-crossing-gu-yu.md、concepts/memory-notes.md、concepts/streaming-task-evaluation.md、topics/continual-learning.md、topics/memory.md、index.md
2026-11-27 录入素材 · papers/202304-generative-agents.md、papers/202310-memgpt.md、papers/202502-a-mem.md、papers/202504-mem0.md
2026-11-27 新建 · concepts/memory-stream-reflection.md、concepts/memory-consolidation.md、entities/stanford.md、entities/google.md、entities/uc-berkeley.md、entities/mem0.md
2026-11-27 更新 · concepts/model-managed-context.md、concepts/memory-notes.md、topics/memory.md、topics/context.md、topics/continual-learning.md、glossary.md、index.md
2026-11-27 录入素材 · papers/202307-lost-in-the-middle.md、papers/202310-llmlingua.md、papers/202510-ace.md
2026-11-27 新建 · concepts/long-context-position-bias.md、concepts/prompt-compression.md、entities/microsoft.md、entities/sambanova.md
2026-11-27 更新 · concepts/model-managed-context.md、concepts/memory-notes.md、papers/202310-memgpt.md、topics/context.md、topics/continual-learning.md、glossary.md、index.md
2026-11-27 录入素材 · papers/202210-react.md、papers/202302-toolformer.md、papers/202405-swe-agent.md
2026-11-27 新建 · concepts/interleaved-reasoning-acting.md、concepts/self-supervised-tool-learning.md、concepts/agent-computer-interface.md、entities/princeton.md
2026-11-27 更新 · concepts/model-managed-context.md、concepts/frequent-context-compaction.md、papers/202510-ace.md、papers/202611-you-dont-need-long-context.md、entities/meta.md、entities/google.md、topics/agent.md、glossary.md、index.md
2026-11-27 录入素材 · papers/202303-reflexion.md、papers/202305-voyager.md
2026-11-27 新建 · concepts/verbal-reinforcement.md、concepts/skill-library.md、entities/northeastern.md、entities/mit.md、entities/caltech.md、entities/ut-austin.md、entities/uw-madison.md
2026-11-27 更新 · concepts/memory-notes.md、concepts/memory-stream-reflection.md、papers/202210-react.md、papers/202304-generative-agents.md、papers/202510-ace.md、topics/continual-learning.md、glossary.md、index.md
2026-11-27 录入素材 · papers/202203-star.md、papers/202401-self-rewarding-language-models.md、papers/202408-ai-scientist.md、papers/202505-darwin-godel-machine.md
2026-11-27 新建 · concepts/bootstrapped-reasoning.md、concepts/self-rewarding.md、concepts/self-modifying-agent.md、entities/nyu.md、entities/sakana-ai.md、entities/ubc.md、entities/vector-institute.md、entities/oxford.md
2026-11-27 更新 · concepts/automated-ai-research.md、concepts/human-bottleneck-in-ai-rd.md、concepts/ai-rd-uplift-measurement.md、papers/202210-react.md、papers/202302-toolformer.md、topics/rsi.md、glossary.md、index.md
2026-11-28 录入素材 · papers/202603-agentswing.md、papers/202608-skill-state.md、papers/202606-tokenpilot.md、papers/202602-re-trac.md、videos/20260510-agent-deep-research-agentswing.md、videos/20260902-agent-deep-research-skill-state.md、videos/20260904-agent-deep-research-tokenpilot.md、videos/20260724-agent-deep-research-re-trac.md、videos/20261116-agent-deep-research-you-dont-need-long-context.md
2026-11-28 新建 · concepts/lookahead-context-routing.md、concepts/structured-execution-state.md、concepts/cache-aware-context-management.md、concepts/recursive-trajectory-compression.md、entities/alibaba.md
2026-11-28 更新 · concepts/frequent-context-compaction.md、concepts/prompt-compression.md、concepts/suffix-cache-reuse.md、concepts/model-managed-context.md、concepts/verbal-reinforcement.md、concepts/interleaved-reasoning-acting.md、topics/context.md、glossary.md、index.md
2026-11-28 录入素材 · papers/202505-memgas.md、papers/202603-rf-mem.md、papers/202511-gam.md、videos/20260517-agent-deep-research-memgas.md、videos/20260518-agent-deep-research-rf-mem.md、videos/20260520-agent-deep-research-gam.md
2026-11-28 新建 · concepts/multi-granularity-memory.md、concepts/confidence-adaptive-retrieval.md、concepts/just-in-time-memory.md、entities/huawei.md
2026-11-28 更新 · concepts/memory-consolidation.md、topics/memory.md、glossary.md、index.md
2026-11-28 录入素材 · papers/202605-memcoe.md、papers/202510-lightmem.md、papers/202602-plugmem.md、papers/202608-mage.md、videos/20260519-agent-deep-research-memcoe.md、videos/20260522-agent-deep-research-lightmem.md、videos/20260726-agent-deep-research-plugmem.md、videos/20260914-agent-deep-research-mage.md
2026-11-28 新建 · concepts/learned-memory-update.md、concepts/sleep-time-consolidation.md、concepts/knowledge-centric-memory.md、concepts/multi-agent-shared-memory.md
2026-11-28 更新 · concepts/memory-consolidation.md、concepts/memory-notes.md、concepts/multi-granularity-memory.md、concepts/prompt-compression.md、topics/memory.md、glossary.md、index.md
2026-11-28 更新 · papers/202606-tokenpilot.md、papers/202210-react.md、concepts/just-in-time-memory.md（修正 batch 1–2 评审小问题）
2026-11-28 录入素材 · blogs/20260604-openai-dreaming.md、blogs/20261106-anthropic-components-of-agent-memory.md、papers/202611-memory-trap.md、videos/20260611-agent-deep-research-openai-dreaming.md、videos/20261111-agent-deep-research-claude-memory.md、videos/20261118-agent-deep-research-memory-trap.md
2026-11-28 新建 · concepts/memory-overgeneralization.md、concepts/agent-maintained-wiki.md、entities/openai.md
2026-11-28 更新 · concepts/sleep-time-consolidation.md、concepts/memory-notes.md、topics/memory.md、glossary.md、index.md
2026-11-28 新建 · topics/rag.md
2026-11-28 录入素材 · papers/202412-xrag.md、papers/202610-fog.md、papers/202510-medrgag.md、videos/20260801-agent-deep-research-xrag.md、videos/20261101-agent-deep-research-fog.md、videos/20260723-agent-deep-research-medrgag.md
2026-11-28 新建 · concepts/rag-component-evaluation.md、concepts/retrieval-reranking.md、concepts/iterative-retrieval.md、concepts/foresight-graph-retrieval.md、concepts/retrieval-generation-augmentation.md
2026-11-28 更新 · concepts/confidence-adaptive-retrieval.md、concepts/agent-maintained-wiki.md（加挂 rag 主题）、glossary.md、index.md
2026-11-28 更新 · concepts/learned-memory-update.md、papers/202605-memcoe.md（batch 3 评审勘误）
2026-11-28 录入素材 · papers/202602-ma-rag.md、papers/202503-exprag.md、videos/20260730-agent-deep-research-ma-rag.md、videos/20260911-agent-deep-research-exprag.md
2026-11-28 新建 · concepts/conflict-guided-retrieval.md、concepts/case-based-experience-retrieval.md
2026-11-28 更新 · concepts/iterative-retrieval.md、concepts/confidence-adaptive-retrieval.md、concepts/retrieval-generation-augmentation.md、concepts/retrieval-reranking.md、concepts/long-context-position-bias.md、topics/rag.md、glossary.md、index.md
2026-12-07 录入素材 · videos/20261127-ai-bianju-claude-memory-and-multi-agent.md（B 站转载的 Anthropic 演讲，讲解 blogs/20261106-anthropic-components-of-agent-memory）
