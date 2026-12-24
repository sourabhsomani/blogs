import type { APIContext } from 'astro';
import { url } from '../lib/site';
export const GET = ({ site }: APIContext) => new Response(`User-agent: *\nAllow: /\nSitemap: ${new URL(url('sitemap.xml'), site).href}\n`);
