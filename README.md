# Whoprint

**You covered the names. Your colleagues can still work out who it was.**

A date, a shift, a job only one person had: like a fingerprint, small details show who somebody is. That's their whoprint. This app finds it before your colleagues do.

A Jira app for anyone who shares texts about people inside a company: complaint write-ups, survey comments, incident reviews, replies to customers, interview quotes. One button gives two answers before you share:

1. **Who can be worked out.** Covered names are black bars. A bar turns to glass when the words around it give the person away, and a line runs from those words to the work item they match.
2. **Who will really read it.** How many people can open the place it's going, whether customers can, and whether one of the people it's about is among them.

Change the words, or pick a smaller audience, and it checks again.

![Two of three people can be worked out](docs/result.png)

## Why

"Back that morning after two weeks away" sounds harmless. Next to the leave calendar, it's a name. In a [SurveyMonkey study of 862 US workers](https://www.surveymonkey.com/newsroom/new-surveymonkey-study-on-survey-anonymity/) from December 2026, 54% said they hold back or soften their answers for fear of being identified, and 49% worry that the issues they raise will identify them.

## How it works

1. **Plain code covers the names**: full, first and last names, initials, nicknames, accents, email addresses, user names, names in Japanese or Korean, two people called Sam, and names that are also words.
2. **Plain code looks for clues** in the work items you can open: leave that ended the day before, the shift that week, who a task is assigned to, rare words. It also counts who else fits. Five or more people, and the bar stays closed.
3. **Rovo looks for the looser matches**, the same thing said in other words. It gets a code such as P84 in place of every name the app knows, and is never asked who somebody is. It only says which passages describe the same event.
4. **Code checks the AI.** Both quotes have to be real, and the code in the source has to be the person you covered. Everything else is thrown out.

When nobody knows who wrote a comment, the app shows only that its words fit one person. Never who, and never where that stands. It never shows a name you didn't cover yourself.

**Other agents can use it too.** The action `check-text` tells any agent, before it posts a text about people, how many could still be worked out and which of its own words give them away. It never returns a name or a source.

## What we measured

With an AI that sees only codes, the app found all 40 clues in four invented workplaces, with no false alarms among 40 people without one. On one bigger site, it found 16 of 17. Plain code alone found 10 of 40. The limits and all data are in [evidence](evidence/README.md).

## What it can't do

- It never calls a text safe. It says "Not worked out from the 214 items checked".
- It doesn't read Confluence, chats or attachments.
- One round of new words is often not enough. In our test, the AI still found 17 of 30 people after the first round, and 2 of 30 after the second. So ask it again after a change. The app tells you when the AI hasn't seen your new words yet.
- Somebody could cover a guess ("Ana wrote: ...") and see whether the words fit Ana. The app reads only what that person can already open in Jira, but it does make the search quicker. That's why it never offers a name by itself, and shows no source for anonymous comments.
- It can't stop anybody from posting in Jira's own comment box.

## Built with

Atlassian Forge, Custom UI, Forge storage, and a Rovo agent with three actions. Permissions: read work items, read users, store its own data. It never writes to Jira and has no outside servers.

```
src/names.js    finds every way a name is written
src/dates.js    reads dates out of ordinary text
src/clues.js    the clue finder, and the check on the AI's answers
src/service.js  everything the app can do
src/jira.js     reads Jira as the signed-in person
ui/             the screen
evidence/       the test companies, the AI's answers and the numbers
```

To run it: `npm install`, `npm test`, `npm run build`, then `forge register`, `forge deploy` and `forge install`. To try it without Jira: `npm run try`, then open http://localhost:8795.

## Credit

The idea of letting one AI attack a text and then fixing it comes from research at ETH Zurich: [Beyond Memorization](https://arxiv.org/abs/2310.07298) and [Large Language Models are Advanced Anonymizers](https://arxiv.org/abs/2402.13846) by Staab, Vero, Balunović and Vechev. They look at what a text says about its writer. This app compares a text with a company's own work items, and checks each clue in code.

Most of the code was written by Claude Code, with a person deciding.
