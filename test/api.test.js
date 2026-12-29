import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/app.js';
import { createFileStore } from '../src/stores/fileStore.js';

let dir, server, url;

async function start() {
  const app = createApp(createFileStore(join(dir, 'books.json')));
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  url = `http://localhost:${server.address().port}/api/books`;
}

const stop = () => new Promise((resolve) => server.close(resolve));

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'books-'));
  await start();
});

afterEach(async () => {
  await stop();
  await rm(dir, { recursive: true });
});

const send = (method, path, body) =>
  fetch(url + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const list = async () => (await fetch(url)).json();

test('adds a book, marks it read and deletes it', async () => {
  const created = await send('POST', '', { title: '  Dune ', author: 'Frank Herbert' });
  assert.equal(created.status, 201);
  const book = await created.json();
  assert.equal(book.title, 'Dune');
  assert.equal(book.read, false);

  const updated = await send('PATCH', `/${book.id}`, { read: true });
  assert.equal((await updated.json()).read, true);

  assert.equal((await send('DELETE', `/${book.id}`)).status, 204);
  assert.deepEqual(await list(), []);
});

test('refuses an empty or missing title with a readable message', async () => {
  for (const body of [{ title: '', author: 'A' }, { title: '   ' }, { author: 'A' }, {}]) {
    const res = await send('POST', '', body);
    assert.equal(res.status, 400);
    assert.match((await res.json()).error, /enter a title/);
  }
  assert.deepEqual(await list(), []);
});

test('refuses bad input without crashing', async () => {
  assert.equal((await send('POST', '', { title: 123 })).status, 400);
  assert.equal((await send('POST', '', { title: 'x'.repeat(201) })).status, 400);
  assert.equal((await send('POST', '', '{not json')).status, 400);
  assert.equal((await send('PATCH', '/nope', { read: 'yes' })).status, 400);
  assert.equal((await send('PATCH', '/nope', { read: true })).status, 404);
  assert.equal((await send('DELETE', '/nope')).status, 404);
});

test('keeps the list after a server restart', async () => {
  await send('POST', '', { title: 'Emma', author: 'Jane Austen' });
  await stop();
  await start();
  assert.equal((await list())[0].title, 'Emma');
});

test('does not lose books added at the same moment', async () => {
  await Promise.all(
    Array.from({ length: 20 }, (_, i) => send('POST', '', { title: `Book ${i}` })),
  );
  assert.equal((await list()).length, 20);
});
