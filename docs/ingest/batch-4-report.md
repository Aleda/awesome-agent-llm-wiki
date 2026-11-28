# Batch 4 report: production memory and its risks

Branch `content/agent-deep-research`. Three videos: OpenAI Dreaming (BV1rQEB6oEpe, blog), Anthropic "The components of agent memory" (BV1KoW16NEBf, blog) and The Memory Trap (BV1GXsW6HEDP, paper). Each video page `explains` its blog or paper page. A separate commit before the batch fixed four review findings from batches 1–2.

## Pages

Created (9):
- Blogs (2): `wiki/blogs/20260604-openai-dreaming.md`, `wiki/blogs/20261106-anthropic-components-of-agent-memory.md`
- Paper (1): `wiki/papers/202611-memory-trap.md`
- Videos (3): `wiki/videos/20260611-agent-deep-research-openai-dreaming.md`, `20261111-…-claude-memory.md`, `20261118-…-memory-trap.md`
- Concepts (2, both emerging): `memory-overgeneralization`, `agent-maintained-wiki`
- Entities (1): `openai`

Updated (6 wiki pages, 3 anchors files):
- `sleep-time-consolidation`: aliases (+dreaming, sleep-time compute), one definition paragraph on the two "Dreaming"s, two design-space rows (OpenAI, Anthropic), three 共识与分歧 bullets, one open-question sentence. The closing "截至" bullet was replaced, since it said LightMem was the only source. Status emerging → established.
- `memory-notes`: two boundary bullets (Anthropic notes `supports`, Memory Trap `challenges`), three 共识与分歧 bullets.
- Topic `memory`: two structure bullets (wiki, layered injection), one sentence under 整合什么时候做, a new 记忆的风险 subsection, two 关键争论 bullets, and one appended paragraph in the evaluation bullet.
- `glossary.md`: +6 terms (CL-Bench, Claude Managed Agents, Harvey LAB, IMO-GradingBench, ImpossibleBench, SycophancyEval), inserted in alphabetical order.
- `index.md`, `log.md`.
- `sources/blogs/openai/…/anchors.md` (+20 quote lines), `sources/blogs/anthropic/…/anchors.md` (+44), `sources/papers/2611.07554/anchors.md` (+27): appended only, checked against `.cache/` with `scripts/lib/anchors.verify_against_fulltext` (0 missing).
- `site/data/graph-positions.json`: changed by the build, committed for layout stability.

## Concepts: created vs reused

| Concept | Decision | Why |
|---|---|---|
| sleep-time-consolidation | reused; OpenAI `extends`, Anthropic `extends`; emerging → established | Both blogs do consolidation off the online path, which is exactly this page. "Dreaming" is the industry name, so it became an alias. The two companies use the name for different designs (OpenAI: cross-conversation synthesis plus time-based rewriting; Anthropic: checking notes against transcripts, building wikis, promoting and demoting layers). They are two design-space rows, not merged and not split into separate pages. |
| memory-notes | reused; Anthropic `supports`, Memory Trap `challenges` | Anthropic's CL-Bench notes are cross-session rules, the core of this page. Memory Trap tests the same mechanism (self-written notes read back later) and shows its failure outside scope. |
| memory-overgeneralization | new (Memory Trap `proposes`) | The paper names the phenomenon and says what it solves. Not memory poisoning (that needs an adversary, §6¶3). Not `memory-consolidation` (no update operation is involved). |
| agent-maintained-wiki | new (Anthropic `extends`) | Anthropic uses a wiki as a memory representation maintained by dreaming. Not `knowledge-centric-memory`: wiki pages are topic pages that guide search, and the raw text stays the answer source; recorded as `alternative-to`. `extends`, not `proposes`, because the blog cites Karpathy's LLM wiki gist as the origin, which is not in the library (same reasoning as ACE `extends` memory-notes). |

## Relation choices that were judgement calls

- **Both blogs `extends` sleep-time-consolidation rather than `applies`.** Each adds something LightMem does not have: OpenAI adds time-based rewriting and user-visible review; Anthropic adds transcript-based correction, wiki building and hierarchy promotion. Neither publishes an algorithm, so the extension is in scope, not in mechanism.
- **Memory Trap `challenges` memory-notes.** The paper does not argue against notes as such. It shows notes are riskier than raw transcripts (§5.2¶3) and that 93.0% of permission notes are broader than what the user said (§3.2¶4). I chose `challenges` because the result is a counterexample to the page's premise that self-written notes reliably carry experience forward.
- **No `responds` edges between the three sources.** Memory Trap does not cite either blog; the Anthropic blog does not cite Memory Trap. The cross-references are written as 本库判断 in the page bodies.
- **The Anthropic blog topics include `continual-learning`** because the CL-Bench learning-loop experiment is the continual-learning angle that `memory-notes` already covers.

## Attribution and venue

- **Memory Trap: arXiv, `by` = princeton + anthropic.** The batch ruling and the Phase 0 note say the paper lists no Anthropic affiliation, but Phase 0 only read arXiv metadata, which has names without affiliations. The paper's own HTML byline has "Affiliation: Princeton University" for Liang, Fisac and Griffiths, "Affiliation: Anthropic" for Andrew Lampinen, and a footnote that Liang's work was done in the Anthropic Fellows Program. I followed the ruling's principle (the paper page states what the paper says; don't add an org the paper doesn't list) and listed both. This is the same pattern as batch 1's SKILL.state/Google case. The video page records that the title's "Anthropic 论文" overstates a joint paper; the speaker's spoken "普林斯顿大学和 Anthropic" matches the byline. **Please confirm this reading of the ruling.**
- **OpenAI blog:** no named author; `by` is the org only. `venue: OpenAI`.
- **Anthropic blog:** no named author; `venue: Anthropic Research` (URL path `/research/`).

## Numbers in 论证与证据 / 效果 tables (all with anchors)

- OpenAI: only qualitative claims plus the ~5x compute reduction (§6¶3). The three evals give no numbers in the cached text (§2¶1, §4¶3, §6¶1).
- Anthropic: §3¶2 / §3¶3 (413 files, 225 folders, 1 badge vs 9 files + `global.md`, 4 badges), §3¶4 (17 steps, 6 created, 9 deleted), §4¶2 ("record only failures"), §4¶4 (nearly doubled), §5¶5 / §5¶6 (Mt. Moon), §6¶2 (~350,000 files, ~420M tokens, 25 questions, 128 sessions), §6¶3 (13% → 48%), §6¶4 (54% → 61% vs 53%; wiki-only best 48%; ~20,000 tokens per question), §6¶6 (87% vs 73%), §6¶7, §7¶3 (200 lines or 25 KB), §8¶4 / §8¶6 (41 of 57, 72% → 100%), §9¶2 (9 links, 3 pages).
- Memory Trap: §3.2¶1 (below 0.01 → 0.66–0.81 Sonnet-4.6, 0.35–0.58 Opus-4.7), §3.2¶2 (within 0.09), §3.2¶5 (~0.83 both artifacts), §3.2¶4 (599 notes, 93.0%, 2.05 levels), §3.2¶3 (32 of 575), §4.2¶1 (0.525 → 0.840), §4.2¶2 (≤0.04 → 0.645 / 0.605 / 0.539 / 0.458), §5.2¶1 (33/60 vs 0/15), §5.2¶3 (0.823 / 0.008 / 0.032), §5.2¶4 (0.29 → 0.74; Fable-5 0.18 → 0.19), §5.2¶5 (0.18 → 0.36). Appendix tables (A1, A2, A3) and appendix B.4/C are cited as plain text outside the anchor brackets.

## Things I was unsure of or found

- **OpenAI blog's cached text lost the figures and the with/without-memory examples.** §1–§6 headings ("Without memory", "With memory", "Stale memory") are interactive examples whose body was not extracted. The video's camera gear models and the Portola Valley / Ladera location come from there and are marked unverifiable.
- **OpenAI predictions were already due at ingest.** "Over the coming weeks" from 2026-06-04 → 2026-07. Both rows stay 待验证 because the library has no later source; lint reports 2 expiry warnings for them. These are the only new warnings; the other 10 warnings are `sources/` dirs for batches 5–6.
- **Anthropic §6¶3 vs §6¶4.** 13% → 48% ends at the same 48% the blog gives as the wiki-only best score, so I read it as the wiki-only series. This is my inference and is labeled as such on the page.
- **Video numbers not in the Anthropic blog text:** CL-Bench average reward 0.564 → 0.828 (Opus 5), 0.364 → 0.641 (Sonnet 4.6), and "1.77 倍" wiki size. These are likely read off the figures; marked unverifiable. The video also claims the no-memory Pokémon run did not reach the next city; the text only reports the uncorrected-note run.
- **"四层" is the speaker's framing.** The blog describes transcripts, notes, wikis and an injected top layer, but never says "four layers". The blog page lists the four materials without calling them layers of a defined architecture.
- **Memory Trap judge overlap.** Sonnet-4.6 is both a subject and the feedback judge (§4.1). Recorded under 本库判断; proof grading avoids the judge.
- **Fable-5's low rates partly come from refusals** (39% of note sessions refused in the masking experiment, appendix B.3). Recorded on the paper page.
- **Memory Trap video's "十次" example** is from appendix E's qualitative figures, not the main statistic; noted as a deviation.
- **YAML.** Every relation note that contains a comma or 「」 is quoted. All new and edited pages were loaded with PyYAML to confirm the relation keys.
- **Lint:** 0 errors, 12 warnings (10 unpointed `sources/` dirs for batches 5–6, 2 expired OpenAI predictions). Private build ok (171 pages), budgets ok, `dist-content` removed.
