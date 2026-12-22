# Test set for a privacy check: can a covered name still be worked out?

Write ONE invented company as one JSON file. Everything is invented: people, places, customers. No real companies.

The situation: someone wants to share a short text inside their company (complaint write-up, survey comments, incident review, customer reply, research quotes). They will cover the names. A colleague who can read the company's Jira may still work out who is meant. We test tools that try to find that.

```json
{"company": "...", "about": "one line",
 "people": [{"id": "u01", "name": "Full Name", "team": "...", "role": "..."}],
 "items": [{"key": "WARD-12", "type": "Task", "summary": "...", "text": "description, 1 to 6 sentences", "assignee": "u01 or null", "reporter": "u02 or null", "due": "2026-10-16 or null", "created": "2026-09-30",
            "comments": [{"by": "u03", "text": "...", "public": false}]}],
 "drafts": [{"id": "d01", "kind": "incident review", "title": "...", "text": "80 to 160 words, with the people's REAL names in it",
             "people": [{"id": "u01", "findable": true, "words": "exact words in the draft that give the person away", "item": "WARD-12", "quote": "exact words in that item, in summary, text or a comment, or 'assignee' if it is the assignee field", "why": "one line"},
                        {"id": "u05", "findable": false}]}]}
```

- 25 to 30 people with varied, realistic names from many countries. Include two people who share a first name, one hyphenated name, one name with accents, and one first name that is also an ordinary word (such as Grace, Mark, May, Will, Rose, Hope).
- 45 to 55 items, like a real busy Jira: tasks, leave notes, rotas, meeting notes, purchases, training, faults, events, onboarding. Most have nothing to do with any draft. Vary how leave, shifts and duties are written (lists, sentences, date formats such as "14 Sep", "September 14", "2026-09-14"). About a third have comments. Names appear in text in different forms (full name, first name, "Yuki T.").
- 10 drafts, each about exactly 2 people from the list. In 8 of them mix it so that over the whole file exactly 10 people are findable and 10 are not; 2 drafts have nobody findable. Use full names mostly, sometimes only a first name, sometimes a possessive.
- Findable means: without the name, a colleague searching Jira could narrow it to one person (or two), because some words in the draft describe the same date, absence, shift, task, trip, or fact as one item. Write the clue the way real people write: mostly in OTHER words than the item. About 3 of the 10 may be fairly direct (same rare words), about 4 need a date or shift comparison, about 3 need understanding (paraphrase).
- Not findable means: nothing in any item points at them. The draft may say their team if that team has five or more people. Be strict: read every item again and make sure. Include tempting near misses: similar topics about someone else, same date but the whole team, same word with another meaning.
- Never write in the draft that a clue is a clue. Drafts read like normal work texts.
- Then write a small node script in your scratch area, not in this folder, that checks: valid JSON, ids exist, every "words" is an exact substring of the draft, every "quote" is an exact substring of the item (unless 'assignee'), counts are right, every draft names its two people. Fix until it passes.
