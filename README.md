# Reading list

A small page for keeping the books you want to read. Add a book, mark it as read,
delete it, and show all books or only the unread ones.

Live: https://reading-list-assignment-confluent.onrender.com/

## Run it

You need Node.js 20 or newer.

```bash
npm install
npm start     
npm test
```

With no setup, the list is saved in `data/books.json`. If `DATABASE_URL` is set,
it is saved in Postgres instead

```bash
DATABASE_URL="postgres://user:password@host/db?sslmode=require" npm start
```

## How it works

| File | What it does |
| --- | --- |
| `src/app.js` | The API routes and error messages |
| `src/validate.js` | The rules for a new book (the server refuses an empty title) |
| `src/stores/` | Two interchangeable storages: JSON file and Postgres |
| `public/` | The page: plain HTML, CSS and JavaScript, no build step |

| Request | Body | Result |
| --- | --- | --- |
| `GET /api/books` | | all books |
| `POST /api/books` | `{ "title", "author" }` | the new book, or 400 with a message |
| `PATCH /api/books/:id` | `{ "read": true }` | the updated book, or 404 |
