import { getPosts } from '../lib/posts';
// A small index for search: [address, title, Hindi title, summary, date, lines, minutes, on C# Corner, tags]
export const GET = async () => Response.json((await getPosts()).map((p) =>
  [p.slug, p.title, p.titleHi, p.summary, p.day, p.lines, p.minutes, p.externalUrl ? 1 : 0, p.tags.join(' ')]));
