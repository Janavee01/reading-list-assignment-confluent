import { createApp } from './app.js';
import { createFileStore } from './stores/fileStore.js';
import { createPostgresStore } from './stores/postgresStore.js';

const { DATABASE_URL, DATA_FILE = 'data/books.json', PORT = 3000 } = process.env;

const store = DATABASE_URL
  ? await createPostgresStore(DATABASE_URL)
  : createFileStore(DATA_FILE);

createApp(store).listen(PORT, () => {
  const where = DATABASE_URL ? 'Postgres' : DATA_FILE;
  console.log(`Reading list on http://localhost:${PORT} (saving to ${where})`);
});
