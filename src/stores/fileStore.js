import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { randomUUID } from 'node:crypto';

export function createFileStore(path) {
  async function load() {
    try {
      return JSON.parse(await readFile(path, 'utf8'));
    } catch (err) {
      if (err.code === 'ENOENT') return []; 
      throw err; 
    }
  }

  async function save(books) {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(`${path}.tmp`, JSON.stringify(books, null, 2));
    await rename(`${path}.tmp`, path);
  }

  let queue = Promise.resolve();
  function change(fn) {
    const result = queue.then(async () => {
      const books = await load();
      const value = fn(books);
      await save(books);
      return value;
    });
    queue = result.catch(() => {}); 
    return result;
  }

  return {
    list: load,

    add: ({ title, author }) =>
      change((books) => {
        const book = { id: randomUUID(), title, author, read: false };
        books.push(book);
        return book;
      }),

    setRead: (id, read) =>
      change((books) => {
        const book = books.find((b) => b.id === id);
        if (book) book.read = read;
        return book ?? null;
      }),

    remove: (id) =>
      change((books) => {
        const index = books.findIndex((b) => b.id === id);
        if (index === -1) return false;
        books.splice(index, 1);
        return true;
      }),
  };
}
