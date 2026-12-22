import test from 'node:test';
import assert from 'node:assert/strict';
import { nameIndex, findNames, mask, maybeNames } from './names.js';

const people = [
  ['yuki', 'Yuki Tanabe', 'y.tanabe@corp.example'], ['mei', 'Mei-Ling Chou'], ['grace', 'Grace Mwangi'], ['may', 'May Olsen'], ['mark', 'Mark Stone'], ['will', 'Will Hope'], ['sam1', 'Sam Okoro'], ['sam2', 'Sam Lindgren'],
  ['jose', 'José Núñez'], ['bob', 'Robert van der Berg'], ['ana', 'Ana Li'], ['bjork', 'Bjørn Åsgård'], ['smith', 'Ruth Smith-Jones'], ['rose', 'Rose Delaney'], ['luca', 'Luca D’Angelo'], ['one', 'Prasad'], ['ngo', 'Ngô Thị Lan'], ['flip', 'Kowalska, Anna Maria'],
].map(([id, name, email]) => ({ id, name, email }));
const ix = nameIndex(people, { initialsFor: ['yuki', 'mei'] });
const m = (t, i = ix) => mask(t, findNames(t, i), (x) => `<${x.ids.join('/') || 'mail'}>`);
const same = (cases) => cases.forEach(([a, b]) => assert.equal(m(a), b, a));

test('full, first and last names, any case', () => same([['Yuki Tanabe left', '<yuki> left'], ['YUKI TANABE left', '<yuki> left'], ['yuki left', '<yuki> left'], ['ask Tanabe', 'ask <yuki>'], ['Tanabe Yuki', '<yuki>'], ['Yuki  Tanabe', '<yuki>'], ['Yuki\u00a0Tanabe', '<yuki>'], ['Prasad called', '<one> called']]));
test('initials', () => same([['Y. Tanabe called', '<yuki> called'], ['Yuki T. called', '<yuki> called'], ['Y.T. called', '<yuki> called'], ['YT called', '<yuki> called'], ['M.L.C. called', '<mei> called'], ['the TV and HR', 'the TV and HR']]));
test('possessives', () => same([['Yuki’s desk', '<yuki>’s desk'], ["Yuki's desk", "<yuki>'s desk"], ['the Tanabes', 'the Tanabes'], ['Grace’s leave', '<grace>’s leave']]));
test('email addresses and handles', () => same([['write to yuki.tanabe@corp.example', 'write to <yuki>'], ['ytanabe@x.example', '<yuki>'], ['Yuki.K.Tanabe@x.example', '<yuki>'], ['@yuki.tanabe please', '<yuki> please'], ['someone.else@x.example', '<mail>'], ['jose.nunez@x.example', '<jose>']]));
test('accents', () => same([['Jose Nunez', '<jose>'], ['José Núñez', '<jose>'], ['Jose\u0301 Nu\u0301n\u0303ez', '<jose>'], ['Bjorn Asgard', '<bjork>'], ['Ngo Thi Lan', '<ngo>']]));
test('hyphens and apostrophes', () => same([['Mei Ling Chou', '<mei>'], ['Mei-Ling', '<mei>'], ['Meiling', '<mei>'], ['Ruth Smith Jones', '<smith>'], ['Mrs Smith-Jones', 'Mrs <smith>'], ['Luca D\'Angelo', '<luca>'], ['Luca DAngelo', '<luca>']]));
test('two people with the same first name stay open until it’s clear', () => {
  assert.equal(m('Sam was late'), '<sam1/sam2> was late');
  assert.equal(m('Sam Okoro was late. Sam said sorry.'), '<sam1> was late. <sam1> said sorry.');
  assert.equal(m('Sam Okoro met Sam Lindgren. Sam left.'), '<sam1> met <sam2>. <sam1/sam2> left.');
});
test('names that are also words', () => same([['the grace period', 'the grace period'], ['Grace was late', '<grace> was late'], ['ask Grace', 'ask <grace>'], ['mark the box', 'mark the box'], ['Then Mark left', 'Then <mark> left'], ['in May we met', 'in May we met'], ['on 3 May', 'on 3 May'], ['May 3', 'May 3'], ['Then May said so', 'Then <may> said so'], ['I will hope for it', 'I will hope for it'], ['a rose', 'a rose'], ['Rose Delaney', '<rose>'], ['the stone', 'the stone']]));
test('a capital letter at the start of a sentence is only a maybe', () => {
  assert.equal(findNames('Mark the box.', ix)[0].unsure, true);
  assert.equal(findNames('Mark was late.', ix)[0].unsure, undefined);
});
test('nicknames', () => same([['Bob van der Berg', '<bob>'], ['Bob called', '<bob> called'], ['Rob called', '<bob> called']]));
test('a name inside another word is left alone', () => same([['Banana', 'Banana'], ['analysis', 'analysis'], ['Markus', 'Markus'], ['Graceful', 'Graceful'], ['Samsung', 'Samsung'], ['roses', 'roses']]));
test('last name first, titles, middle names', () => same([['Anna Kowalska', '<flip>'], ['Kowalska, Anna', '<flip>'], ['Dr. Kowalska', 'Dr. <flip>'], ['Anna Maria Kowalska', '<flip>']]));
test('odd input never breaks it', () => {
  for (const t of ['', '   ', '....', '@@@', '\u0000', '😀 Yuki 😀', 'x'.repeat(50000)]) findNames(t, ix);
  assert.equal(m('😀 Yuki 😀'), '😀 <yuki> 😀');
  for (const name of ['', '  ', '-', '😀', null, undefined, '(contractor)', 'X']) nameIndex([{ id: 'a', name }]);
});
test('names of people the app doesn’t know are offered', () => assert.deepEqual(maybeNames('Then Dana Fox and Mr. Zhou spoke. The Report was late.', []).map((x) => x.text), ['Dana Fox', 'Zhou']));
test('a thousand people cost no more than a moment', () => {
  const many = Array.from({ length: 1000 }, (_, i) => ({ id: 'u' + i, name: `Vorn${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + ((i / 26) % 26))}${i > 675 ? 'x' : ''} Last${i}` }));
  const t0 = Date.now(), big = nameIndex(many);
  for (let k = 0; k < 300; k++) findNames('On Monday Vornaa Last0 met Last999 and somebody else about the new screens. '.repeat(10), big);
  assert.ok(Date.now() - t0 < 4000, `${Date.now() - t0} ms`);
});
