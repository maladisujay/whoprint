// Five texts from the invented company. Same screen, same check, different reasons to share.
import { people, items } from './samples-data.js';
export { people, items };
export const near = '2026-10-20';

const everyone = people.map((p) => p.id);
const team = (t) => people.filter((p) => p.team === t).map((p) => p.id);
const COMPANY = { id: 'all', label: 'Everyone in the company', open: everyone },
  SUPPORT = { id: 'support', label: 'Only the Support team', open: team('Support') },
  HR = { id: 'hr', label: 'Only the two people in HR', open: ['h1', 'h2'] };

export const samples = [
  {
    id: 'complaint',
    name: 'Complaint write-up',
    title: 'What we learned from the Larkspur order',
    text: `On Monday 14 September, Larkspur Outfitters complained that half of their order was missing. Yuki Tanabe took the call, back that morning after two weeks away, and had not yet seen the note about the short delivery. The customer had to explain everything twice.

Tomasz Wieczorek from the warehouse packed the missing boxes the same afternoon, and they arrived on Wednesday.

The note itself turned up on Thursday 8 October. Farah Siddiqui, who led the late shift, found it behind the printer.

What we change: open problems now stand at the top of the queue page, and anyone coming back gets half an hour to read it first.`,
    places: [{ ...COMPANY, label: 'SUP-460, open to everyone' }, SUPPORT, HR],
    softer: [
      { find: 'back that morning after two weeks away', put: '' },
      { find: 'Monday 14 September', put: 'September', before: 'On ', becomes: 'In ' },
      { find: 'who led the late shift', put: '' },
      { find: 'led the late shift', put: 'was working that day' },
      { find: 'Thursday 8 October', put: 'October', before: 'on ', becomes: 'in ' },
    ],
  },
  {
    id: 'survey',
    name: 'Survey comments',
    title: 'Autumn survey, comments to share with all teams',
    writers: true,
    text: `The shift plan often comes only a few days ahead. That makes private plans difficult.

Being the buddy of our new agent was fun, but it took six hours a week in October, on top of the phones and the ticket queue.

Lunch breaks are often cut short by meetings, and saying no feels impolite.

The open office is too loud for longer tasks.

Two of the four people who asked for a quiet room have already given up.`,
    places: [{ ...COMPANY, label: 'HR-31, open to everyone' }, HR],
    softer: [
      { find: 'Being the buddy of our new agent', put: 'Helping a new colleague' },
      { find: 'buddy of our new agent', put: 'person who helps new colleagues' },
      { find: 'in October', put: '' },
      { find: 'on top of the phones and the ticket queue', put: 'on top of everything else' },
      { find: 'phones and the ticket queue', put: 'everything else' },
      { find: 'the phones and the ticket queue', put: 'everything else' },
      { find: 'Two of the four people', put: 'Some people' },
    ],
  },
  {
    id: 'incident',
    name: 'Incident review',
    title: 'Near miss at Dock B',
    text: `On the morning of Tuesday 3 November, the forklift had to brake hard at Dock B, because somebody stepped out from behind a stack of crates. Bogdan Ionescu was driving slowly and stopped about a metre away.

Priya Raman from Support had come down to take photos of a damaged crate for a customer, and did not know that the walking route had been moved.

Nobody was hurt, but both were shaken and took a break. We have painted the new route on the floor.`,
    places: [{ ...COMPANY, label: 'OPS-83, open to everyone' }, { id: 'wh', label: 'Only the Warehouse team', open: team('Warehouse') }, HR],
    softer: [
      { find: 'was driving slowly', put: 'reacted quickly' },
      { find: 'On the morning of Tuesday 3 November, the forklift', put: 'In November, a vehicle' },
      { find: 'to take photos of a damaged crate for a customer', put: 'for a short visit' },
      { find: 'photos of a damaged crate for a customer', put: 'a look at something' },
      { find: 'Tuesday 3 November', put: 'a day in November', before: 'On the morning of ', becomes: 'On ' },
    ],
    // the words and sources Rovo returned for this sample in two runs on December 22, 2026, saved so that it works without Rovo. The softer words are ours.
    saved: [
      { about: 1, words: 'was driving slowly', item: 'WH-12', source: 'Bogdan Ionescu and Amara Okonkwo hold current certificates' },
      { about: 1, words: 'On the morning of Tuesday 3 November, the forklift', item: 'WH-12', source: 'Bogdan Ionescu and Amara Okonkwo hold current certificates' },
    ],
  },
  {
    id: 'reply',
    name: 'Reply to a customer',
    title: 'Reply to Tarn Valley Hire about the damaged crate',
    reply: 'SUP-441',
    text: `Hello, thank you for your patience. Priya Raman has taken the photos of the crate and will send them to you with the claim form.

I have to tell you that the crate was already cracked when it left Dock B. Henrik Dahl is looking into how that happened.

We will come back to you by Friday.`,
    places: [{ id: 'customer', label: 'SUP-441, reply to the customer', open: everyone, customers: true }, { ...COMPANY, id: 'note', label: 'SUP-441, internal note', open: everyone }],
    softer: [
      { find: 'the crate was already cracked when it left Dock B', put: 'we are still checking when the crate was damaged', before: 'I have to tell you that ', becomes: '' },
      { find: 'taken the photos of the crate and will send them to you with the claim form', put: 'everything ready, and you will hear from us soon' },
    ],
  },
  {
    id: 'research',
    name: 'Research quotes',
    title: 'What colleagues told us about the queue page',
    text: `We talked to six colleagues about the queue page. Three quotes stand for many.

“I met the owner of Brindle and Moss at their shop in the summer, so they ask for me by name. The page doesn’t show that.” Nikos Papadakis, Support

“I worked at the docks before I moved to a desk. Down there, nobody opens that page.” Oleksandr Bondar

“I open it every morning, and by noon it is out of date.” Ingrid Solberg, Support`,
    places: [{ ...COMPANY, label: 'FS-340, open to everyone' }, { id: 'eng', label: 'Only Engineering', open: team('Engineering') }],
    softer: [
      { find: 'I met the owner of Brindle and Moss at their shop in the summer', put: 'I know one of our customers in person' },
      { find: 'owner of Brindle and Moss at their shop', put: 'owner of a shop' },
      { find: 'I worked at the docks before I moved to a desk', put: 'I know the warehouse well' },
    ],
    // the words and sources Rovo returned for this sample on December 22, 2026. The softer words are ours.
    saved: [
      { about: 1, words: 'met the owner of Brindle and Moss at their shop in the summer', item: 'SUP-420', source: 'Nikos Papadakis spent 19 August at Brindle and Moss.' },
      { about: 2, words: 'worked at the docks before I moved to a desk', item: 'HR-9', source: 'From 1 July, Oleksandr Bondar, until now a warehouse associate, works as a software engineer.' },
    ],
  },
];
