# Credits

This theme started as a port, and much of what makes it work was written by
other people. This file
records who, and what they are owed.

## Zach Leatherman — the theme this was ported from

**[zachleat.com](https://zachleat.com/)** is where this theme's implementation
comes from: the template structure, the webmention templates and facepiles, the
search UI, the Open Graph card mechanism, the image and avatar plugins, the
critical/deferred CSS split, and the accessibility floor. Its design was used
too, until the theme got looks of its own (`_11ty/looks.js`). Where this port diverges it says so in a comment,
usually citing the source file and line it is departing from.

That codebase is MIT licensed, and its notice is reproduced in full at the
bottom of this file, as the licence requires.

It declares `"license": "MIT"` in its `package.json` but ships no `LICENSE`
file. Files translated closely from it say so in a comment, and where code is
used close to verbatim (for example `static/js/speedlify2-score.js`, from
[zachleat/speedlify-score](https://github.com/zachleat/speedlify-score)) the
credit in the file is kept: do not remove or reword it. What is specific to
Zach's own site was not ported: his content, analytics, fundraising and talk
pages, and his `eleventy-*.html` partials.

Zach also wrote **Eleventy**, which this theme is built on, and **12 of the 18
npm dependencies** it installs (see the table below). Attribution here is not a
formality: without that body of work this theme would not exist in any form.

## Paul Robert Lloyd — Indiekit

**[Indiekit](https://getindiekit.com/)** is the Micropub/IndieAuth server this
theme exists to serve. Its post types, its store layout, its JF2 front matter
and its `post-status: draft` convention are what the templates are shaped
around. Most of those types are titleless by design, and that single fact
drove most of this port's genuine divergences from the source.

## The IndieWeb community

- **[microformats2](https://microformats.org/wiki/microformats2)** — the `h-entry`
  / `h-feed` / `u-url` / `p-author` vocabulary this theme emits.
- **[Webmention](https://www.w3.org/TR/webmention/)** (W3C Recommendation) and
  **[webmention.io](https://webmention.io/)** by **Aaron Parecki**, which this
  theme reads replies, likes and reposts from.
- **[Bridgy](https://brid.gy/)** by **Ryan Barrett**, which is why syndicated
  conversation can come home at all, and why `u-syndication` matters.

## Dependencies

Every dependency is MIT licensed.

| Package | Author |
|---|---|
| `@11ty/eleventy`, `-fetch`, `-img`, `-plugin-rss`, `-plugin-syntaxhighlight`, `-plugin-webc`, `font-awesome`, `is-land` | Zach Leatherman |
| `@zachleat/carouscroll`, `heading-anchors`, `pagefind-search` | Zach Leatherman |
| `pagefind` | Pagefind (CloudCannon) |
| `sass` | Natalie Weizenbaum |
| `luxon` | Isaac Cambron |
| `markdown-it` | markdown-it contributors |
| `markdown-it-table-of-contents` | Chris Maas |
| `sanitize-html` | Apostrophe Technologies |

Fonts: **[Gabarito](https://github.com/naipefoundry/gabarito)** by Naipe Foundry,
**[Figtree](https://github.com/erikdkennedy/figtree)** by Erik Kennedy,
**[Newsreader](https://github.com/productiontype/Newsreader)** by Production Type,
**[Instrument Sans](https://github.com/Instrument/instrument-sans)** by Instrument,
**[Archivo](https://github.com/Omnibus-Type/Archivo)** by Omnibus-Type, and
**[Source Serif 4](https://github.com/adobe-fonts/source-serif)** and
**[Source Sans 3](https://github.com/adobe-fonts/source-sans)** by Adobe, all
under the SIL Open Font License, shipped in `fonts/` with their licences.

Icons are **Font Awesome**, via `@11ty/font-awesome`. Avatars in webmention
facepiles are resolved at view time by `v1.indieweb-avatar.11ty.dev`.

## The demo site

The photos in `demo/media/`, and in the screenshots, are from
[Unsplash](https://unsplash.com/license), under its licence:

| Photo | Photographer |
|---|---|
| [`canal.jpg`](https://unsplash.com/photos/agkblvPff5U) | Linh Nguyen |
| [`teapot.jpg`](https://unsplash.com/photos/hGO27G5tZJ8) | Vee O |
| [`clock.jpg`](https://unsplash.com/photos/8hgm6mKK04U) | petradr |
| [`camera.jpg`](https://unsplash.com/photos/irUQaBK3ydI) | Nicola Perantoni |
| [`letters.jpg`](https://unsplash.com/photos/B6yDtYs2IgY) | Joanna Kosinska |
| [`london.jpg`](https://unsplash.com/photos/xS_RzdD5CFE) | Vadim Sherbakov |
| [`hills.jpg`](https://unsplash.com/photos/Kt5hRENuotI) | Andrew Ridley |
| [`rails.jpg`](https://unsplash.com/photos/vCqmY3bfqfo) | Tiago Gerken |
| [`stars.jpg`](https://unsplash.com/photos/55xd_uiUYEE) | ahmadreza sajadi |
| [`typewriter.jpg`](https://unsplash.com/photos/E0Spm6XXn2Y) | Sergey Zolkin |

The portrait of Ada Lovelace (`ada.jpg`) is by Alfred Edward Chalon, about
1840, and is in the public domain. The posts are not Lovelace's words: they were
written for the demo, as were the people who reply. The video, the melody and
the faces were generated for it.

## What this port adds

Not a claim of ownership — the licence above governs the whole of it. Simply a
record of which parts were written for Indiekit rather than carried over, so
the next person can tell them apart: the microformats2 templates for Indiekit's
post types and their data cascade; the titleless-post handling (synthetic
feed titles, conditional `p-name`, per-type listing excerpts); the looks and
their stylesheets; the date
resolution across YAML forms, explicit offsets and timezones; the neutral
configuration surface in `_data/site.json`; the `p-author` / `u-syndication` /
`p-category` layer the source has no equivalent of; and the test suite.

---

## MIT License notice — zachleat.com

The MIT License (MIT)

Copyright © 2018 Zach Leatherman

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies
of the Software, and to permit persons to whom the Software is furnished to do
so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
