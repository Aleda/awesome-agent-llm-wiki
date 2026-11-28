# The components of agent memory

## §1 Memory notes
## §2 Memory can be a prediction about what the future will need
## §3 Claude has learned to judge salience
## §4 Steering Claude to write memory
## §5 Dreaming can correct memory
## §6 Dreaming can build new memory representations
## §7 Dreaming can promote notes up the memory hierarchy
## §8 Dreaming can focus memory on a specific goal
## §9 Dreaming can fill in gaps a session leaves behind
## §10 Thinking backward, looking forward

- §0¶3: "Much of that consolidation appears to happen when our brains are offline."
- §0¶4: "The same idea can help agents organize their memory by reflecting on logs to fix mistakes or produce new notes and representations."
- §1¶1: "we mean knowledge that Claude gains from experience—including interactions with users and tasks it’s been assigned—and that it retains between sessions, saved as context it can read later."
- §1¶3: "Claude can tag salient events in a session log as they happen"
- §2¶1: "By writing down a rule, an agent predicts that the pattern it’s describing will be relevant again."
- §2¶2: "a benchmark that measures an agent’s ability to use memory in order to tackle long-horizon tasks."
- §2¶4: "Claude started each question in a fresh session, with one exception"
- §2¶5: "Claude Sonnet 4.6 got as far as generating theories about why an answer was wrong."
- §2¶6: "Claude Opus 4.7 consolidated its notes into a single reference document and began marking which facts it had checked and which were still unconfirmed."
- §2¶7: "Claude Opus 5 was the first of these models to close the loop."
- §2¶8: "With memory, both scored about the same as Opus 5, though their baseline performance without memory was slightly higher."
- §3¶2: "Ultimately, Sonnet 3.7 wrote 413 memory files across 225 folders and earned one badge"
- §3¶3: "Fable 5, by comparison, wrote nine files in two folders, plus a single top-level file called `global.md`, and earned four badges."
- §3¶4: "Over the next 17 steps, it created six files, deleted nine others, and took no actions in the game itself."
- §3¶5: "can be read off the screen every turn, so storing it is redundant."
- §3¶7: "Opus 5.5 took a similar approach: it kept a small folder of memory notes that tracked its current goal and next steps, rewrote them as it played, and beat the game."
- §4¶1: "That general guidance was enough for Opus 4.7 and Opus 5 to use memory effectively"
- §4¶2: "For stronger models, giving them freedom to judge salience was more effective than setting fixed rules in advance, and those rules could end up weakening performance."
- §4¶4: "prompting Claude to read its memory files before answering—and then to explicitly test its theories—nearly doubled its benchmark score"
- §4¶5: "we leave that judgment up to Claude"
- §5¶1: "a note that’s wrong from the start or that drifts as the environment changes can be read, and trusted, by Claude in a later session."
- §5¶2: "Dreaming gives Claude a way to test its notes against the original transcripts"
- §5¶5: "The transcript gave Claude a ground truth to validate its memory against."
- §5¶6: "The run ended without Claude ever reaching Cerulean City."
- §6¶1: "These links effectively provide Claude with a map it can use to sift through its memory"
- §6¶2: "about 350,000 files, roughly 420M tokens"
- §6¶3: "As we scaled dreaming from two sessions to 128, performance on the 25 questions grew from 13% to 48% of graded criteria"
- §6¶4: "When it used both search and the wiki, Claude’s aggregate score rose from 54% to 61% as that wiki grew, compared with 53% when it had access to the search tool alone."
- §6¶6: "Claude scored 87% when it consulted the wiki, compared with 73% when it used search alone."
- §6¶7: "Claude had made an extremely detailed wiki that effectively abstracted nothing."
- §7¶1: "the agent harness can preemptively load them into Claude’s context at the start of every session"
- §7¶2: "Injected memories use up valuable tokens, and an incorrect note can be carried into every session."
- §7¶3: "It loads only the first 200 lines or 25 KB of `MEMORY.md`."
- §8¶4: "Claude had included only 41 of the 57 facts (72%)."
- §8¶5: "we ran a loop in which Claude reflected on its failures, proposed a change to the instructions, and rebuilt the wiki."
- §8¶6: "100% of the criteria could be met, up from 72%."
- §9¶2: "dreaming found nine links to a missing page in the wiki and repointed them to an existing page for the same document."
- §10¶1: "But logging notes in the moment inevitably draws Claude’s attention away from its main task."
- §10¶2: "It may be important instead to focus dreaming on information that’s likely to change or to carefully tune the cadence of dreaming"
- §10¶3: "It’s also reasonable to consider transcript search as the foundation of Claude’s memory."
- §10¶4: "no model can really know what will happen in future turns."
- §0¶5: "We’ve found that dreaming has been a useful tool for helping us give Claude effective memory."
- §8¶1: "dreaming can be tuned to build memory in service of a particular goal."
- §10¶5: "See our cookbooks for"
