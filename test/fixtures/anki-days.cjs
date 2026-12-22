'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { loadAnki } = require('../../anki.js');

async function check(home) {
  process.env.HOME = home;
  assert.equal(os.homedir(), home);
  const dir = path.join(home, 'Library', 'Application Support', 'Anki2', 'Test');
  fs.mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(path.join(dir, 'collection.anki2'));
  try {
    db.exec(`
      CREATE TABLE col(crt INTEGER);
      CREATE TABLE decks(id INTEGER, name TEXT);
      CREATE TABLE fields(ntid INTEGER, name TEXT, ord INTEGER);
      CREATE TABLE notes(id INTEGER, mid INTEGER, flds TEXT);
      CREATE TABLE cards(nid, did, odid, due, odue, queue, lapses, factor);
      INSERT INTO decks VALUES(1, 'Langenscheidt Basic German Vocabulary');
      INSERT INTO fields VALUES(1, 'Word', 0);
      INSERT INTO notes VALUES(1, 1, 'Haus');
      INSERT INTO cards VALUES(1, 1, 0, 100, 0, 2, 0, 2500);
    `);
    db.prepare('INSERT INTO col VALUES(?)').run(new Date(2026, 0, 1, 4).getTime() / 1000);
  } finally {
    db.close();
  }
  for (const [month, day] of [[3, 29], [7, 15], [10, 25]]) {
    const dueIn = 100 - (Date.UTC(2026, month - 1, day) - Date.UTC(2026, 0, 1)) / 86400000;
    Date.now = () => new Date(2026, month - 1, day, 3, 59).getTime();
    const before = await loadAnki();
    assert.equal(before.notes[0].dueIn, dueIn + 1);
    assert.deepEqual(await loadAnki(before.stamp), { unchanged: true });
    Date.now = () => new Date(2026, month - 1, day, 4).getTime();
    const after = await loadAnki(before.stamp);
    assert.ok(!after.unchanged);
    assert.equal(after.notes[0].dueIn, dueIn);
  }
}

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'etudes-anki-days-'));
check(home).finally(() => fs.rmSync(home, { recursive: true, force: true }));
