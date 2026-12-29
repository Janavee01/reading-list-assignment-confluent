import pg from 'pg';
import { randomUUID } from 'node:crypto';

const COLUMNS = 'id, title, author, read';

export async function createPostgresStore(connectionString) {
  const pool = new pg.Pool({ connectionString });

  pool.on('error', (err) => console.error('Database connection lost:', err.message));

  await pool.query(`
    CREATE TABLE IF NOT EXISTS books (
      id         TEXT PRIMARY KEY,
      title      TEXT NOT NULL CHECK (btrim(title) <> ''),
      author     TEXT NOT NULL DEFAULT '',
      read       BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  return {
    async list() {
      const { rows } = await pool.query(`SELECT ${COLUMNS} FROM books ORDER BY created_at, id`);
      return rows;
    },

    async add({ title, author }) {
      const { rows } = await pool.query(
        `INSERT INTO books (id, title, author) VALUES ($1, $2, $3) RETURNING ${COLUMNS}`,
        [randomUUID(), title, author],
      );
      return rows[0];
    },

    async setRead(id, read) {
      const { rows } = await pool.query(
        `UPDATE books SET read = $2 WHERE id = $1 RETURNING ${COLUMNS}`,
        [id, read],
      );
      return rows[0] ?? null;
    },

    async remove(id) {
      const { rowCount } = await pool.query('DELETE FROM books WHERE id = $1', [id]);
      return rowCount > 0;
    },

    close: () => pool.end(),
  };
}
