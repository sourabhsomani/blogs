// Which giant object stands at a station. Used at build time only; the shapes are in src/world/objects.js.
import type { LineId } from './lines';

export const OBJECTS = [
  'robot', 'wordtiles', 'blocks', 'database', 'browser', 'terminal', 'cloud', 'lock', 'phone',
  'chart', 'gears', 'book', 'puzzle', 'gameboard', 'rocket', 'clock', 'bulb', 'toolbox',
] as const;
export type ObjectName = (typeof OBJECTS)[number];

const TAGS: Record<ObjectName, string[]> = {
  robot: ['ai', 'agent', 'agents', 'robot', 'automation', 'bot', 'machine-learning', 'claude'],
  wordtiles: ['llm', 'tokens', 'nlp', 'text', 'strings', 'prompt', 'prompts', 'language', 'hindi'],
  blocks: ['collections', 'list', 'array', 'arrays', 'data-structures', 'oop', 'components', 'docker'],
  database: ['sql', 'database', 'sql-server', 'data', 'postgres', 'mongodb', 'storage'],
  browser: ['html', 'css', 'browser', 'frontend', 'mvc', 'asp-net', 'angularjs', 'react'],
  terminal: ['cli', 'terminal', 'console', 'shell', 'linux', 'git', 'system', 'debugging'],
  cloud: ['cloud', 'azure', 'aws', 'hosting', 'serverless', 'api', 'network'],
  lock: ['security', 'auth', 'private', 'reflection', 'encryption', 'password'],
  phone: ['mobile', 'android', 'ios', 'app', 'responsive', 'pwa', 'flutter'],
  chart: ['analytics', 'chart', 'statistics', 'metrics', 'visualization', 'excel'],
  gears: ['devops', 'ci', 'architecture', 'design-patterns', 'async', 'threads', 'settings'],
  book: ['tutorial', 'learning', 'career', 'books', 'documentation', 'interview'],
  puzzle: ['algorithms', 'logic', 'problem-solving', 'integration', 'plugin', 'puzzle'],
  gameboard: ['game', 'games', 'tic-tac-toe', 'chess'],
  rocket: ['performance', 'speed', 'launch', 'startup', 'deploy'],
  clock: ['date', 'time', 'datetime', 'scheduling', 'calendar', 'cron'],
  bulb: ['ideas', 'opinion', 'tips', 'thinking', 'design'],
  toolbox: ['tools', 'project', 'wpf', 'desktop', 'productivity', 'diy'],
};

const LINE_OBJECTS: Record<LineId, ObjectName[]> = {
  csharp: ['blocks', 'gears', 'terminal'],
  python: ['terminal', 'puzzle', 'chart'],
  ai: ['robot', 'wordtiles', 'bulb'],
  web: ['browser', 'cloud', 'phone'],
  build: ['toolbox', 'rocket', 'gears'],
};

/** A steady number made from a post's address: same post, same number, always. */
export const seedOf = (text: string) => {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return h >>> 0;
};

type Wants = { slug: string; stationObject: string; tags: string[]; lines: LineId[] };

/**
 * Order of choice: the post's own stationObject, then its tags, then its line.
 * `before` is the object of the post published just before this one. It is skipped, so two
 * neighbours never match. Looking only backwards means a new post never changes an old one.
 */
export const chooseObject = (post: Wants, before?: ObjectName): ObjectName => {
  const seed = seedOf(post.slug);
  const fromTags = post.tags.flatMap((tag) => OBJECTS.filter((o) => o === tag.toLowerCase() || TAGS[o].includes(tag.toLowerCase())));
  const spare = OBJECTS.map((_, i) => OBJECTS[(i + seed) % OBJECTS.length]);
  const wishes = [post.stationObject as ObjectName, ...fromTags, ...post.lines.flatMap((l) => LINE_OBJECTS[l]), ...spare];
  return wishes.find((o) => o && o !== before)!;
};
