# Batch 1 report: context management

Branch `content/agent-deep-research`. Five videos: AgentSwing, SKILL.state, TokenPilot, RE-TRAC, and the NVIDIA "You don't need long context" video, which got a video page only.

## Pages

Created (14):
- Papers (4): `wiki/papers/202603-agentswing.md`, `202608-skill-state.md`, `202606-tokenpilot.md`, `202602-re-trac.md`
- Videos (5): `wiki/videos/20260510-agent-deep-research-agentswing.md`, `20260902-…-skill-state.md`, `20260904-…-tokenpilot.md`, `20260724-…-re-trac.md`, `20261116-…-you-dont-need-long-context.md`
- Concepts (4): `lookahead-context-routing`, `structured-execution-state`, `cache-aware-context-management`, `recursive-trajectory-compression`
- Entities (1): `alibaba`

Updated (9 wiki pages + 4 anchors files):
- Concepts: `frequent-context-compaction`, `prompt-compression`, `suffix-cache-reuse`, `model-managed-context`, `verbal-reinforcement`, `interleaved-reasoning-acting`
- Topic `context` (concept map + two new 关键争论 bullets), `glossary.md` (+7 terms: BrowseComp, BrowseComp-ZH, HLE, Tongyi DeepResearch, τ-bench, PinchBench, Claw-Eval), `index.md`, `log.md`
- `sources/papers/{2603.27490,2608.26263,2606.17016,2602.02486}/anchors.md`: quote lines appended only. Each one was verified verbatim against `.cache/` with `scripts/lib/anchors.verify_against_fulltext`.
- The NVIDIA paper page `202611-you-dont-need-long-context.md` was left unchanged, per the ruling.

## Concepts: created vs reused

| Concept | Decision | Why |
|---|---|---|
| lookahead-context-routing | new (AgentSwing proposes) | This is not frequent compaction, which is one fixed strategy at a low threshold. It is not model-managed context either: the model only chooses among human-defined branches, and it chooses after real lookahead rollouts. Linked to frequent compaction as `alternative-to`. |
| structured-execution-state | new (SKILL.state proposes) | SSSM is a post-trained model that writes free-text state, so this is different. The paper's capped-summary baseline also loses at a matched budget, so it is not frequent compaction. Linked to both as `alternative-to`. |
| cache-aware-context-management | new (TokenPilot proposes) | `suffix-cache-reuse` attacks the same cache-invalidation problem on the inference-server side. TokenPilot works only in the harness. Linked as `alternative-to`, and TokenPilot also `supports` SCR. |
| recursive-trajectory-compression | new (RE-TRAC proposes) | Reflexion (`verbal-reinforcement`) needs a success signal and writes corrective reflections. RE-TRAC needs no signal and passes on evidence plus unexplored branches. Linked as `alternative-to` verbal-reinforcement and structured-execution-state. |
| frequent-context-compaction | reused; AgentSwing `supports`, SKILL.state `challenges`; status emerging → established | |
| prompt-compression | reused; SKILL.state and TokenPilot `challenges`; emerging → established | |
| suffix-cache-reuse | reused; TokenPilot `supports`; emerging → established | |
| lookahead-context-routing | TokenPilot `challenges` | AgentSwing costs more under cache-aware pricing |
| interleaved-reasoning-acting | RE-TRAC `challenges` | 83–93% of failed ReAct trajectories had planned but unexplored branches |

## Judgement calls

- **SKILL.state attribution:** The paper's own byline lists Google LLC and Purdue University. The arXiv metadata simply omits affiliations, so `by` uses `entity: google`. This resolves the Phase 0 flag. The video page records it as consistent with the source, not as a deviation.
- **Venues:** SKILL.state is EMNLP 2026 (comment: "accepted at EMNLP"; year inferred from the submission date). TokenPilot is EMNLP 2026 (Findings, from the comment). AgentSwing and RE-TRAC are arXiv. The RE-TRAC video says ICML 2026, which cannot be verified, and this is noted in its 偏差 section.
- **RE-TRAC topic:** It is filed under `context` in batch 1, as `content-batches.md` says. The Phase 0 plan had put it in batch 5.
- **RE-TRAC vs verbal-reinforcement:** I first wrote `extends`, then changed it to a new concept plus `alternative-to`, because RE-TRAC does not use the success signal that defines verbal reinforcement.
- **TokenPilot orgs:** Zhejiang University and the other institutions are written as `name:` with no new entities. Only Alibaba got an entity page, because AgentSwing's sole affiliation is Tongyi Lab.
- **SKILL.state budget unit:** The paper says "~1,800 characters" in the text but "tokens" in the Tab. 5 header. The paper page flags this.
- **TokenPilot Limitations:** This section is unnumbered in the paper. Its quotes are filed under §6 in anchors.md (§6¶2, §6¶3).
- **RE-TRAC video case:** The state-flower / lunch-menu case at [00:03:14] does not appear in the cached full text. It is marked unverifiable.
- **NVIDIA video:** The claim that state updates are a separate model call is not in the paper. It is marked unverifiable.

## Numbers in 效果 tables (all with anchors)

- AgentSwing: Tab. 1 (BrowseComp 39.5→60.0 GPT-OSS-120B; DeepSeek-V3.2 62.5 / 71.3 / 44.4; Tongyi-DR 60.5), Tab. 2 (aligned 28.7%/297.2 turns vs 41.8%/190.3), Tab. 3 (random 51.0, no lookahead 50.0, k=1/3/5 52.5/60.0/55.0), §4.1¶1 (200-task BrowseComp subset).
- SKILL.state: Tab. 1 (T=100: 1,062,387 vs 65,408 tokens; T=200: 6,175,509 / 5,041,164 vs 122,384), Tab. 5 (0.18 / 0.52 / 0.22 / 0.84 vs 0.94), Tab. 2, Tab. 4 (54.2%, 58.3%, 32.4%), Tab. 6, Tab. 7.
- TokenPilot: Tab. 1 (continuous $7.24→$2.79, isolated $8.31→$3.22), Tab. 2 (Claw-Eval $81.52→$10.58, score 63.4→60.8), Tab. 3, Tab. 4, Tab. 9 (mixed streams $21.16 vs $4.83), §4.4¶2 (hit rate 38.7%→79.2%).
- RE-TRAC: Tab. 3 (o4-mini 25.7→46.8, o3 54.9→69.8, GLM-4.7 37.7→60.7), Tab. 2 (30B 53.0, 4B 30.0), Tab. 4 (2.7→30.0), Tab. 5 (68.9→71.7), Tab. 6 (30.0→38.5; 53.0→52.4).

## Things I was unsure of / found

- **Pre-existing bug, not fixed (outside this batch):** In `wiki/papers/202210-react.md`, the `bootstrapped-reasoning` relation note contains "3,000". In a YAML flow mapping the comma splits the note into a stray key, so the note is cut off at "用 ReAct 生成的 3". I hit the same bug in my own SKILL.state note and fixed that one. The pre-existing case is left for a deliberate fix.
- The build injects the new papers into the 演化 sections correctly (spot-checked on frequent-context-compaction).
- Lint: 0 errors. The 30 warnings left are all `sources/` directories for batches 2–6 that no page points to yet.
