import express from 'express';
import { fileURLToPath } from 'node:url';
import { validateNewBook } from './validate.js';

const publicDir = fileURLToPath(new URL('../public', import.meta.url));
const NOT_FOUND = { error: 'That book is no longer on the list.' };

export function createApp(store) {
  const app = express();
  app.use(express.json({ limit: '10kb' }));
  app.use(express.static(publicDir));

  app.get('/api/books', async (req, res) => {
    res.json(await store.list());
  });

  app.post('/api/books', async (req, res) => {
    const { book, error } = validateNewBook(req.body);
    if (error) return res.status(400).json({ error });
    res.status(201).json(await store.add(book));
  });

  app.patch('/api/books/:id', async (req, res) => {
    const read = req.body?.read;
    if (typeof read !== 'boolean') {
      return res.status(400).json({ error: '"read" must be true or false.' });
    }
    const updated = await store.setRead(req.params.id, read);
    if (!updated) return res.status(404).json(NOT_FOUND);
    res.json(updated);
  });

  app.delete('/api/books/:id', async (req, res) => {
    if (!(await store.remove(req.params.id))) return res.status(404).json(NOT_FOUND);
    res.status(204).end();
  });

  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'The request was not valid JSON.' });
    }
    if (err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'That is too much text for one book.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on the server. Please try again.' });
  });

  return app;
}
