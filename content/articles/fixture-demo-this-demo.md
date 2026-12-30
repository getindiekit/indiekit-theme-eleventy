---
date: 2026-11-28T17:00:00Z
title: "How this demo works"
summary: "Indiekit, Eleventy and the IndieWeb, and which parts of this site are samples."
category:
  - indiekit
  - indieweb
  - eleventy
---

This site is a demo of three things that work together. [Indiekit](https://getindiekit.com/) receives the posts, [Eleventy](https://www.11ty.dev/) builds the pages, and the [IndieWeb](https://indieweb.org/why) is why both exist: your posts live at your own address, and copies can go elsewhere.

## What happens when you post

1. You write in Indiekit, or in any app that speaks [Micropub](https://www.w3.org/TR/micropub/)
2. Indiekit saves the post as a Markdown file
3. Eleventy notices the new file and builds the site again

The files are yours. You can read them without Indiekit, and move them to another site generator.

## What is real here

The facts and quotations about Ada Lovelace come from the sources that each post links to. The people who reply and like are not real: they are called “Sample visitor”, and show you where responses appear.

## Start your own

The [quickstart](https://github.com/getindiekit/indiekit-quickstart) sets up all of this on one machine, with this demo or with an empty site.
