import test from 'node:test'
import assert from 'node:assert/strict'
import { dateKey, daysBetween, due, encode, filterPeople, isDate, lastText, nextBirthday, normaliseTags, parseBackup } from './model.ts'
import type { Person } from './model.ts'
const person: Person = { id:'test', name:'Mika Lane', birthday:'1996-02-29', cadence:30, tags:['Berlin'], met:'Film club', notes:'Likes jazz', lastContact:[{date:'2026-03-01',note:'Coffee'},{date:'2025-09-21',note:''}] }
test('versioned backup round-trips and rejects unsupported, broken or duplicate records', () => {
  assert.deepEqual(parseBackup(encode([person])), [person]); assert.throws(() => parseBackup('[]')); assert.throws(() => parseBackup(encode([person, person]))); assert.throws(() => parseBackup(encode([{ ...person, birthday:'2026-02-30' }]))); assert.throws(() => parseBackup(encode([{ ...person, lastContact: [{date:'2026-13-05', note:''}] }])));
})
test('birthdays include today, handle leap days explicitly, and roll over the year', () => {
  assert.equal(nextBirthday('1996-02-29','2026-02-28'),'2026-02-28'); assert.equal(nextBirthday('1996-02-29','2027-03-01'),'2028-02-29'); assert.equal(nextBirthday('1990-01-02','2026-12-25'),'2027-01-02'); assert.equal(isDate('2026-04-31'),false);
})
test('day differences do not depend on daylight savings', () => { assert.equal(daysBetween('2026-03-28','2026-03-30'),2); assert.equal(dateKey(new Date(2026,0,5)),'2026-01-05'); })
test('nudges respect interval, no previous contact, and opt-out', () => {
  assert.equal(due(person,'2026-03-30'),false); assert.equal(due(person,'2026-03-31'),true); assert.equal(due({...person,lastContact:[]},'2026-03-01'),true); assert.equal(due({...person,cadence:0},'2026-12-25'),false); assert.equal(lastText(person,'2026-03-15'),'Talked 2 weeks ago');
})
test('search and tag filters combine, with case-independent tag matching', () => {
  assert.deepEqual(filterPeople([person], 'JAZZ','berlin'),[person]); assert.deepEqual(filterPeople([person], 'film','paris'),[]); assert.deepEqual(normaliseTags(['  Berlin ', 'berlin', '', 'Film club']),['Berlin','Film club']);
})
