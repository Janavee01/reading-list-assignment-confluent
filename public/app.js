const form = document.querySelector('#add-form');
const titleInput = document.querySelector('#title');
const addButton = form.querySelector('button');
const message = document.querySelector('#message');
const status = document.querySelector('#status');
const list = document.querySelector('#books');
const filterButtons = document.querySelectorAll('[data-filter]');

let books = [];
let filter = 'all';
let loaded = false;

async function api(path, method = 'GET', body) {
  let response;
  try {
    response = await fetch(path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Check your connection and try again.');
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new Error(data?.error ?? 'Something went wrong. Please try again.');
  }
  return data;
}

function showMessage(text = '') {
  message.textContent = text;
  message.hidden = !text;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text; 
  return node;
}

function bookItem(book) {
  const item = element('li', book.read ? 'read' : '');

  const label = element('label', 'book');
  const checkbox = element('input', '');
  checkbox.type = 'checkbox';
  checkbox.checked = book.read;
  checkbox.setAttribute('aria-label', `Read: ${book.title}`);
  checkbox.addEventListener('change', () => toggleRead(book, checkbox));

  const text = element('span', 'text');
  text.append(element('span', 'title', book.title));
  if (book.author) text.append(element('span', 'author', book.author));
  label.append(checkbox, text);

  const remove = element('button', 'delete', 'Delete');
  remove.type = 'button';
  remove.setAttribute('aria-label', `Delete ${book.title}`);
  remove.addEventListener('click', () => deleteBook(book));

  item.append(label, remove);
  return item;
}

function render() {
  if (!loaded) return;
  const visible = filter === 'unread' ? books.filter((b) => !b.read) : books;
  list.replaceChildren(...visible.map(bookItem));

  const unread = books.filter((b) => !b.read).length;
  if (books.length === 0) status.textContent = 'No books yet. Add the first one above.';
  else if (visible.length === 0) status.textContent = 'You have read everything on your list.';
  else status.textContent = `${books.length} ${books.length === 1 ? 'book' : 'books'}, ${unread} unread`;
}

async function load() {
  try {
    books = await api('/api/books');
    loaded = true;
    render();
  } catch (err) {
    status.textContent = '';
    showMessage(`${err.message} Reload the page to retry.`);
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  showMessage();
  addButton.disabled = true; // stops a double click adding the book twice
  try {
    const book = await api('/api/books', 'POST', Object.fromEntries(new FormData(form)));
    books.push(book);
    form.reset();
    render();
  } catch (err) {
    showMessage(err.message);
  } finally {
    addButton.disabled = false;
    titleInput.focus();
  }
});

async function toggleRead(book, checkbox) {
  showMessage();
  checkbox.disabled = true;
  try {
    const updated = await api(`/api/books/${book.id}`, 'PATCH', { read: checkbox.checked });
    book.read = updated.read;
  } catch (err) {
    showMessage(err.message);
  }
  render(); 
}

async function deleteBook(book) {
  if (!confirm(`Delete "${book.title}" from your list?`)) return;
  showMessage();
  try {
    await api(`/api/books/${book.id}`, 'DELETE');
    books = books.filter((b) => b.id !== book.id);
    render();
  } catch (err) {
    showMessage(err.message);
  }
}

for (const button of filterButtons) {
  button.addEventListener('click', () => {
    filter = button.dataset.filter;
    for (const other of filterButtons) {
      other.setAttribute('aria-pressed', String(other === button));
    }
    render();
  });
}

load();
