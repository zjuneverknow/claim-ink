import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const catalog = JSON.parse(read('data/documents/index.json'));

for (const entry of catalog) {
  const doc = JSON.parse(read(`data/documents/${entry.id}.json`));
  const html = read(`pages/reader/${doc.file}`);
  const passageIds = [...html.matchAll(/data-ci-passage="([^"]+)"/g)].map(m => m[1]);
  const claims = doc.topics.flatMap(topic => topic.claims);

  test(`${entry.id}: ids are unique`, () => {
    assert.equal(new Set(claims.map(c => c.id)).size, claims.length);
    assert.equal(new Set(passageIds).size, passageIds.length);
  });

  test(`${entry.id}: every source points at a passage that exists in the page`, () => {
    for (const claim of claims) for (const source of claim.sources) assert.ok(passageIds.includes(source.passageId), `Missing passage ${source.passageId}`);
  });

  test(`${entry.id}: sources carry a section and a qualifier note; unmatched claims carry search terms`, () => {
    for (const claim of claims) {
      assert.ok(claim.prompt.length > 0, `Claim ${claim.id} needs a prompt`);
      if (claim.sources.length) for (const s of claim.sources) assert.ok(s.section && s.note, `Incomplete source in ${claim.id}`);
      else assert.ok(claim.searchTerms?.length >= 1, `Unmatched claim ${claim.id} needs searchTerms`);
    }
  });

  test(`${entry.id}: the header title equals the document title and the disclaimer is shown (CI04)`, () => {
    assert.ok(html.includes(`<title>${doc.title}</title>`));
    assert.ok(html.includes(`id="ci-doc-title">${doc.title}<`));
    assert.match(html, /data-ci-disclaimer="true"[^>]*>\s*\S/);
  });
}

test('study-1 keeps the three cases used in A2: three passages, one passage, no match', () => {
  const claims = JSON.parse(read('data/documents/study-1.json')).topics.flatMap(topic => topic.claims);
  assert.equal(claims.find(c => c.id === 'a').sources.length, 3);
  assert.equal(claims.find(c => c.id === 'b').sources.length, 1);
  assert.equal(claims.find(c => c.id === 'c').sources.length, 2);
  assert.equal(claims.find(c => c.id === 'e').sources.length, 0);
});
