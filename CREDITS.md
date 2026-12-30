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

The pictures, the film and the recording in `demo/media/` are resized or shortened
from these originals:

| File | What | By | Licence |
|---|---|---|---|
| [`portrait-1836.jpg`](https://commons.wikimedia.org/wiki/File:Ada_Lovelace.jpg) | Ada Lovelace, detail of a painting, 1836 | Margaret Sarah Carpenter | Public domain |
| [`portrait-1832.jpg`](https://commons.wikimedia.org/wiki/File:Ada_Byron_aged_seventeen_(1832).jpg) | Ada Byron at seventeen, 1832 | Unknown | Public domain |
| [`portrait-1840.jpg`](https://commons.wikimedia.org/wiki/File:Ada_Lovelace_portrait_circa_1840.jpg) | Ada Lovelace, about 1840 | Unknown | Public domain |
| [`daguerreotype.jpg`](https://commons.wikimedia.org/wiki/File:Ada_Byron_daguerreotype_by_Antoine_Claudet_1843_or_1850_-_cropped.png) | Ada Lovelace, daguerreotype, 1843 or 1850 | Antoine Claudet | Public domain |
| [`diagram.jpg`](https://commons.wikimedia.org/wiki/File:Diagram_for_the_computation_of_Bernoulli_numbers.jpg) | The table of Note G, 1843 | Ada Lovelace | Public domain |
| [`engine-plan.jpg`](https://commons.wikimedia.org/wiki/File:Babbage_Analytical_Engine_Plan_1840_CHM.agr.jpg) | Plan of the Analytical Engine, 1840 | Photo: ArnoldReinhold | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [`engine-columns.jpg`](https://commons.wikimedia.org/wiki/File:Babbage_Difference_Engine_Detail_(6224956233).jpg) | Difference Engine No. 2, detail | Don DeBold | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| [`difference-engine.jpg`](https://commons.wikimedia.org/wiki/File:Cranking_the_Difference_Engine_(5119474042).jpg) | Difference Engine No. 2 at work | Steve Jurvetson | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| [`jacquard-loom.jpg`](https://commons.wikimedia.org/wiki/File:A_Jacquard_loom_showing_information_punchcards,_National_Museum_of_Scotland.jpg) | Jacquard loom, National Museum of Scotland | Stephencdickson | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [`carpets.mp4`](https://commons.wikimedia.org/wiki/File:Computer(tapijten)_Weeknummer_66-18_-_Open_Beelden_-_23025.ogv) | Computer (tapijten), 1966, first 54 seconds | Netherlands Institute for Sound and Vision | [CC BY-SA 3.0 NL](https://creativecommons.org/licenses/by-sa/3.0/nl/) |
| `carpets.jpg` | A frame of the same film | The same | CC BY-SA 3.0 NL |
| [`babbage-on-lovelace.mp3`](https://archive.org/details/life_of_a_philosopher_1909_librivox) | Passages from the Life of a Philosopher, chapter VIII, 110 seconds | Charles Babbage, read for LibriVox | Public domain |

The posts are about Ada Lovelace and not by her. Her own words are in quotation
marks, and [`demo/SOURCES.md`](demo/SOURCES.md) says where each of them, and each
fact, comes from. The people who reply are samples. Their pictures and the mark of
the demo were drawn for it.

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
