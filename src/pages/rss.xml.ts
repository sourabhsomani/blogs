import type { APIContext } from 'astro';
import { getPosts } from '../lib/posts';
import { SITE, url } from '../lib/site';
const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);
export const GET = async ({ site }: APIContext) => {
  const abs = (p: string) => new URL(url(p), site).href;
  const items = (await getPosts()).slice(0, 50).map((p) => `<item><title>${esc(p.title)}</title><link>${abs(p.path)}</link><guid>${abs(p.path)}</guid><pubDate>${p.date.toUTCString()}</pubDate><description>${esc(p.summary)}</description>${p.lines.map((l) => `<category>${l}</category>`).join('')}</item>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${SITE.name}</title><link>${abs('')}</link><atom:link href="${abs('rss.xml')}" rel="self" type="application/rss+xml"/><description>${esc(SITE.description)}</description><language>en-in</language>${items.join('')}</channel></rss>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
