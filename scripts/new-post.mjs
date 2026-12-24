// npm run new -- "My post title"   makes a new post file dated today (India time).
import { existsSync, writeFileSync } from 'node:fs';
const title = process.argv.slice(2).join(' ').trim();
if (!title) { console.error('Give the post a title: npm run new -- "My post title"'); process.exit(1); }
const slug = title.toLowerCase().replace(/c#/g, 'csharp').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `post-${Date.now()}`;
const file = `src/content/posts/${slug}.mdx`;
if (existsSync(file)) { console.error(`${file} already exists.`); process.exit(1); }
const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
writeFileSync(file, `---
title: ${JSON.stringify(title)}
titleHi: ""
summary: "One line about the post"
date: ${date}
lines: ["ai"]
tags: []
popular: false
stationObject: ""
externalUrl: ""
---

Write here.
`);
console.log(`Created ${file}`);
