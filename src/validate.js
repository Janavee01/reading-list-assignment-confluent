export const MAX_LENGTH = 200;

export function validateNewBook(body) {
  const { title = '', author = '' } = body ?? {};

  if (typeof title !== 'string' || typeof author !== 'string') {
    return { error: 'The title and author must be text.' };
  }

  const book = { title: title.trim(), author: author.trim() };

  if (!book.title) {
    return { error: 'Please enter a title. A book cannot be saved without one.' };
  }
  if (book.title.length > MAX_LENGTH || book.author.length > MAX_LENGTH) {
    return { error: `Please keep the title and author under ${MAX_LENGTH} characters each.` };
  }

  return { book };
}
