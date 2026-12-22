# What we tested, and what it doesn't prove

Run it yourself: `npm test`, `npm run numbers` and `npm run walk` (the last one needs Chrome). No AI is called. The AI's answers are saved in `run/`.

**The question.** If you cover the names in a text, can a colleague still work out who is meant from the work items around it? And does the app notice?

**The test.** Four invented workplaces: a hospital, a software company, a hotel and a school. An AI wrote them from a [written brief](brief.md), without seeing the app. Each has 28 or 29 people, 48 to 50 work items and 10 texts. In the texts, 80 names are covered. For 40 of them, one work item gives the person away, mostly in other words. For the other 40, nothing does.

| | Worked out, of 40 with a clue | False alarms, of 40 without one | Shows where the clue is |
| --- | --- | --- | --- |
| Plain code alone | 10 | 0 | Yes |
| Plain code, then an AI that sees only codes | **40** | **0** | Yes, with both quotes checked |
| Simply asking an AI "is this anonymous?" | 39 | 3 | No |

- The plain code was adjusted on the hospital and on an earlier, fifth company (`companies/shop.json`). On the three companies it had never seen, it found 6 of 30.
- "Worked out" includes two people whom the code alone narrowed to two to four, and one whom code and AI narrowed to two.
- **Simply asking an AI is good at noticing that something is telling.** Our texts make that easier than real life does: they either hold a clear detail or none. What it can't do is show the work item, count who else fits, or tell you when the detail is already harmless.

**A bigger site.** We put all four workplaces into one: 113 people, 197 work items. Rovo gets at most 100 of them. We tried 20 of the 40 texts, and only people whose full name is unique, because for others the app asks who is meant. Found: 16 of 17. False alarms: 0 of 21.

**After the fix.** Does the clue really go away? For three of the workplaces (30 people with a clue) we took every suggestion the app made, then let a fresh AI compare again.

| | Plain code still finds | The AI still finds |
| --- | --- | --- |
| Before | 6 | 30 |
| After one round of suggestions | 0 | 17 |
| After two rounds | 0 | 2 |

So one round isn't enough, because a story often gives somebody away in more than one place. That's why the app says so when the AI hasn't seen your new words, and lists every trace it found instead of only the clearest one. The answers are in `run/*-again`, `run/*-round-1` and `run/*-round-2`.

**The honest limits**

- The AI in these tests was Claude Sonnet, given exactly what the app gives Rovo. Rovo itself was only tried by hand, eight times, on December 22, 2026. On the incident sample, twice, it found the forklift certificates and the photos of the crate. On the research sample it found both quotes that plain code misses. On a Jira site with about 48,000 demo work items we planted two clues for a text of our own. The first time, Rovo missed one, because the app hadn't given it that work item. We changed how the app picks the 100 items, and then it found both, among them "knew how to bandage a cut" for a first-aid course. The last three tries were with the version installed from the public link, and gave the same two. In five of the eight tries it also pointed at a wrong person, and the code threw that out each time. Its softer words weren't always softer: twice it suggested first-aid words for a first-aid course. Now the code drops a suggestion that repeats the title or the quote of the work item. Eight tries aren't a measurement.
- The workplaces are invented and were written by an AI. Real work items are messier.
- "Not worked out" only covers the work items that were read. It says nothing about gossip, chats, Confluence or attachments.
