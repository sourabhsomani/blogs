import { getCollection, type CollectionEntry } from 'astro:content';
import { chooseObject, seedOf, type ObjectName } from './objects';
import type { LineId } from './lines';
import { isoDate } from './site';

export type Post = CollectionEntry<'posts'>['data'] & {
  slug: string; path: string; day: string; minutes: number; object: ObjectName; seed: number;
  entry: CollectionEntry<'posts'>;
};

export const todayInIndia = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

const minutesOf = (body = '') => {
  const words = body.replace(/^import .*$/gm, '').replace(/<[^>]+>/g, ' ').match(/[\p{L}\p{M}\p{N}'’]+/gu) ?? [];
  return Math.max(1, Math.round(words.length / 200));
};

let cache: Promise<Post[]> | undefined;

/** Every post that is out, newest first. Posts dated after today (India time) stay hidden. */
export const getPosts = () => {
  if (!cache || import.meta.env.DEV) cache = load();
  return cache;
};

const load = async (): Promise<Post[]> => {
  const today = todayInIndia();
  const showAll = process.env.SHOW_SCHEDULED === '1';
  const entries = (await getCollection('posts'))
    .filter((e) => showAll || isoDate(e.data.date) <= today)
    .sort((a, b) => a.data.date.valueOf() - b.data.date.valueOf() || a.id.localeCompare(b.id));
  let before: ObjectName | undefined;
  return entries.map((entry) => {
    const slug = entry.id;
    before = chooseObject({ ...entry.data, slug }, before);
    return { ...entry.data, slug, path: `posts/${slug}/`, day: isoDate(entry.data.date), minutes: minutesOf(entry.body), object: before, seed: seedOf(slug), entry };
  }).reverse();
};

export const onLine = (posts: Post[], line: LineId) => posts.filter((p) => p.lines.includes(line));

/** The next, older post on the same line. The last stop goes round to the newest one. */
export const nextStop = (posts: Post[], post: Post) => {
  for (const line of post.lines) {
    const stops = onLine(posts, line);
    if (stops.length > 1) return { line, post: stops[(stops.findIndex((p) => p.slug === post.slug) + 1) % stops.length] };
  }
};

/** Cuts at a word, never in the middle of one. */
export const shorten = (text: string, max: number) => {
  const chars = [...new Intl.Segmenter('hi', { granularity: 'grapheme' }).segment(text)].map((s) => s.segment);
  if (chars.length <= max) return text;
  const cut = chars.slice(0, max - 1).join('');
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.5 ? cut.slice(0, space) : cut).replace(/[\s,:;.-]+$/, '')}…`;
};
