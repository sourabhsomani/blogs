# Add a new post

One post is one file. You never need to edit the home page.

## 1. Make the file

```
npm run new -- "How I use AI to review my code"
```

This creates `src/content/posts/how-i-use-ai-to-review-my-code.mdx` with today's date. You can also copy an old post and rename it. The file name becomes the address of the post, so do not change it after publishing.

## 2. Fill in the top

```yaml
title: "How I use AI to review my code"
titleHi: "AI से कोड रिव्यू"      # optional, shown above the title
summary: "One line about the post"  # up to 200 characters
date: 2026-12-23                    # a later date keeps it hidden until then
lines: ["ai", "build"]              # python, build, csharp, web, ai. The first is the main one
tags: ["agents"]                    # these choose the giant object
popular: false                      # true puts it in Most read (three posts at most)
stationObject: ""                   # leave empty, or name an object
externalUrl: ""                     # only if the full article lives on another site
reads: 1200                         # optional, only a real number
```

**Objects you can name:** robot, wordtiles, blocks, database, browser, terminal, cloud, lock, phone, chart, gears, book, puzzle, gameboard, rocket, clock, bulb, toolbox.

If the post before it already uses the same object, the next match is used, so two neighbours never look the same.

## 3. Write

Normal Markdown. Start each part with `## A heading`. Every heading becomes a stop on the small track at the top.

**Code** with a file name and highlighted lines 2 and 4 to 6:

````
```csharp title="Program.cs" {2,4-6}
your code
```
````

**A small demo.** Put these lines in the post, below the top part:

```
import TicTacToe from '../../components/TicTacToe.astro';

<TicTacToe />
```

Make your own demos the same way, as files in `src/components/`.

**Hindi and English** can be mixed in one paragraph. Nothing to set.

## 4. Look, then publish

```
npm run dev
git add .
git commit -m "New post"
git push
```

A few minutes later the post is station 1. The others move one station down, and the sixth leaves the ride but stays in All stations. The departure board, line map, search, RSS and social image update too. The sitemap lists the post unless it has an `externalUrl`.

## Schedule posts

Write several, give each its own date and push them all. Each one appears on its morning, India time. To see hidden posts on your computer:

- Mac or Linux: `SHOW_SCHEDULED=1 npm run dev`
- Windows PowerShell: `$env:SHOW_SCHEDULED=1; npm run dev`

If your repository is public, people can still read a scheduled post's file on GitHub before its date.

## Move an old article here

Paste the full text into its file and set `externalUrl: ""`. The "On C# Corner" label goes away and search engines are told that this page is the original. If the article also stays on C# Corner, keep `externalUrl` as it is.
