import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');

test('every German text has an English neighbour of the same kind, and none is empty', () => {
  const body = html.slice(html.indexOf('<body>'));
  const found = [...body.matchAll(/<(\w+)(?: class="[^"]*")? lang="(de|en)">([\s\S]*?)<\/\1>/g)];
  assert.ok(found.length > 100);
  for (let i = 0; i < found.length; i += 2) {
    const [de, en] = [found[i], found[i + 1]];
    assert.deepEqual([de[2], en?.[2], en?.[1]], ['de', 'en', de[1]], de[3].slice(0, 60));
    assert.ok(de[3].trim() && en[3].trim());
  }
});

test('every figure in the page has a script and the other way round', () => {
  const ids = [...html.matchAll(/id="fig-(\w+)"/g)].map((m) => m[1]).sort();
  const files = readdirSync(new URL('src/ui/figures/', root)).map((f) => f.replace('.js', '')).sort();
  assert.deepEqual(ids, files);
});

test('contents and chapters match', () => {
  const links = [...html.matchAll(/<li><a href="#(\w+)">/g)].map((m) => m[1]);
  const sections = [...html.matchAll(/<section id="(\w+)">/g)].map((m) => m[1]);
  assert.deepEqual(links, sections);
});

test('the dark theme replaces every colour of the light one', () => {
  const names = (f) => [...readFileSync(new URL(f, root), 'utf8').split('}')[0].matchAll(/(--[\w-]+):/g)].map((m) => m[1]).filter((n) => n !== '--serif').sort();
  assert.ok(names('dark.css').length > 10);
  assert.deepEqual(names('dark.css'), names('styles.css'));
});
