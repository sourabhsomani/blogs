import type { APIRoute } from 'astro';
import { Resvg } from '@resvg/resvg-js';
import { getPosts, type Post } from '../../lib/posts';
import { LINES } from '../../lib/lines';
import { outline } from '../../lib/outline';
import { SITE, readsText } from '../../lib/site';

export const getStaticPaths = async () => [
  { params: { slug: 'home' }, props: {} },
  ...(await getPosts()).map((post) => ({ params: { slug: post.slug }, props: { post } })),
];
const widthOf = (s: string, size: number) => outline(s, size).width;
const line = (s: string, y: number, size: number) => outline(s, size).svg(600, y, 0.5);

/** The biggest size at which the title fits in at most three lines. */
const fit = (title: string) => {
  for (const [size, rows] of [[118, 1], [104, 2], [88, 2], [74, 3], [60, 3], [48, 4]]) {
    const out = [''];
    for (const word of title.split(' ')) {
      const next = `${out.at(-1)} ${word}`.trim();
      if (widthOf(next, size) > 1000 && out.at(-1)) out.push(word); else out[out.length - 1] = next;
    }
    if (out.length <= rows && out.every((l) => widthOf(l, size) <= 1000)) return { size, out };
  }
  return { size: 48, out: [title.slice(0, 44)] };
};

export const GET: APIRoute<{ post?: Post }> = ({ props }) => {
  const post = props.post;
  const { size, out } = fit(post?.title ?? 'Every post is a station.');
  const gap = size * 0.98;
  const y0 = 338 - ((out.length - 1) * gap) / 2 + size * 0.2;
  const letters = post?.lines ?? (Object.keys(LINES) as (keyof typeof LINES)[]);
  const note = post ? (post.reads ? readsText(post.reads) : `${post.minutes} min read`) : 'by Sourabh Somani';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <rect width="1200" height="630" fill="#A9BF68"/><rect width="1200" height="470" fill="#BFE0EA"/>
    <rect x="150" y="500" width="34" height="130" fill="#15181C"/><rect x="1016" y="500" width="34" height="130" fill="#15181C"/>
    <rect x="50" y="40" width="1100" height="500" rx="18" fill="#FFC815" stroke="#15181C" stroke-width="14"/>
    <g fill="#15181C">${line(post ? post.titleHi : SITE.nameHi, 135, 62)}${out.map((l, i) => line(l, y0 + i * gap, size)).join('')}
    <rect x="90" y="446" width="1020" height="5"/>
    ${outline(note, 32, 'text').svg(1106, 505, 1)}
    ${letters.length === 1 ? outline(LINES[letters[0]].name, 32, 'text').svg(152, 505) : ''}</g>
    ${letters.map((l, i) => `<circle cx="${116 + i * 58}" cy="494" r="24" fill="${LINES[l].color}"/><g fill="#fff">${outline(LINES[l].letter, 36).svg(116 + i * 58, 506, 0.5)}</g>`).join('')}
  </svg>`;
  return new Response(new Uint8Array(new Resvg(svg).render().asPng()), { headers: { 'Content-Type': 'image/png' } });
};
