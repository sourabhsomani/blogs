import type { APIContext } from 'astro';
import { getPosts } from '../lib/posts';
import { LINE_IDS } from '../lib/lines';
import { url } from '../lib/site';
// Posts whose canonical home is C# Corner are left out: a sitemap should only list canonical pages.
export const GET = async ({ site }: APIContext) => {
  const posts = await getPosts();
  const newest = posts[0]?.day;
  const pages: [string, string?][] = [['', newest], ['stations/', newest], ['about/'],
    ...LINE_IDS.filter((l) => posts.some((p) => p.lines.includes(l))).map((l): [string] => [`lines/${l}/`]),
    ...posts.filter((p) => !p.externalUrl).map((p): [string, string] => [p.path, p.day])];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(([p, d]) => `<url><loc>${new URL(url(p), site).href}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('')}</urlset>`, { headers: { 'Content-Type': 'application/xml' } });
};
