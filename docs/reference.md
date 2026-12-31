# Reference

How the theme works, and everything you can set. The [README](../README.md)
has the tour.

## Post types

Indiekit writes each post under `content/<type>/<slug>.md`, one directory per
post type:

| Directory | Post type |
|---|---|
| `content/articles/` | article |
| `content/audio/` | audio |
| `content/bookmarks/` | bookmark |
| `content/events/` | event |
| `content/jams/` | jam |
| `content/likes/` | like |
| `content/notes/` | note |
| `content/photos/` | photo |
| `content/replies/` | reply |
| `content/reposts/` | repost |
| `content/rsvps/` | rsvp |
| `content/videos/` | video |
| `content/pages/` | page (see below) |

Posts are typed by the directory they sit in, not by anything in the
directory itself — `content/content.11tydata.js` derives layout, post type,
tags and permalink from a post's own directory — so the twelve post
directories hold nothing but posts, and a deployment can mount a content
store over each one without hiding any of the theme's own files.

`indiekit.config.js` loads the preset, the file-system store, the seven post
types Indiekit does not load by default (repost, rsvp, event, jam, audio, video,
page) and the Microsub endpoint; the other six types are in Indiekit's own
defaults, and listing a default again would install it twice. The Webmention.io
endpoint switches on with `WEBMENTION_IO_TOKEN` (without it its admin page
answers 401). `INDIEKIT_LOCALE` (e.g. `en`) pins the admin interface's
language; unset, Indiekit follows the browser. Syndicators switch on when their environment is set: Bluesky with
`BLUESKY_HANDLE` and `BLUESKY_PASSWORD`, Mastodon with `MASTODON_URL`,
`MASTODON_USER` and `MASTODON_ACCESS_TOKEN`, the Internet Archive with
`INTERNET_ARCHIVE_ACCESS_KEY` and `INTERNET_ARCHIVE_SECRET_KEY`.

### Post bodies and tags

A post's body is plain Markdown. Template code in it (`{{ … }}`, `{% … %}`) is
shown as text, never run, so a post about Liquid or Jinja cannot break the
build.

Each category gets a page at `/tags/<slug>/`. A comma always separates
tags, even inside a single category. Letters of any script are kept
(`/tags/日本語/`); accents and symbols are not, so `Café` is at `/tags/cafe/` and
`c++` shares `/tags/c/` with `C`. A tag with no letters or digits has no page.

### Webmentions

With `WEBMENTION_IO_TOKEN` set in the environment of the *build*, the theme
fetches mentions from webmention.io and shows reposts, likes, bookmarks, RSVPs
(grouped by answer) and replies on each post. Mentions are fetched at build
time, so a new one appears at the next build. If webmention.io cannot be
reached and nothing is cached, the site builds without them and logs a warning.

### Pages

Indiekit's page post type (`@indiekit/post-type-page`, beta 30) is for
`/about`, `/now`, `/uses`: a titled, dateless document that is not a post.
Indiekit writes one to `content/pages/<slug>.md` and the theme serves it at
`/<slug>/`, through `_includes/layouts/page.liquid`: no `h-entry`, no date,
no author card, no webmentions, and no place in the post collection, the
feeds, the archive or the type indexes. It is in the sitemap and the search
index, and its `summary` becomes the page's meta description. A slug the
theme already serves (`archive`, `search`, `media`, …) fails the build with a
message naming the page.

Every page is listed at `/pages/` by title with its summary, whether or not
it is in the menu, and the Collections hub links there with the count. That
is where an operator finds everything they have created.

Two pages come with the theme until you write your own:

- `/about/` is made from the `author` details in `site.json`.
- `/now/` is made from your recent posts, and appears once you have one.

Create a page in Indiekit with the slug `about` or `now` and it replaces the
theme's one. To have neither, set `"defaultPages": []` in `site.json`; to keep
only one, list it (`["about"]`).

### Pages from optional plugins

`extras` in `site.json` names optional plugins that are installed on your Indiekit,
and adds a page for each, in this order in the menu (`comments` has none):

```json
"extras": ["cv", "conversations", "comments", "github", "funkwhale", "lastfm", "podroll", "blogroll", "rss", "youtube"]
```

| Name | Page | Plugin |
|---|---|---|
| `cv` | `/resume/`: your work, projects, skills, education, languages and interests. It prints without the menu, with your name and contact details from `author` | [`@rmdes/indiekit-endpoint-cv`](https://github.com/rmdes/indiekit-endpoint-cv) |
| `conversations` | `/interactions/`: the replies, likes and reposts all your posts received, by day. They also replace the [webmentions](#webmentions) under each post: those of webmention.io and of your Mastodon and Bluesky accounts, each shown once, without what you hid or blocked, and with your answers under what they answer | [`@rmdes/indiekit-endpoint-conversations`](https://github.com/rmdes/indiekit-endpoint-conversations), with [`@rmdes/indiekit-endpoint-webmention-io`](https://github.com/rmdes/indiekit-endpoint-webmention-io) for webmentions |
| `comments` | None: a form under each post, for visitors to sign in with their own website and comment, and for you to reply. It needs JavaScript, and `/comments` has to be served from the same address as your site | [`@rmdes/indiekit-endpoint-comments`](https://github.com/rmdes/indiekit-endpoint-comments) |
| `github` | `/code/`: your projects, then your latest commits, pull requests and issues by day. Projects you feature in the plugin replace the latest ones | [`@rmdes/indiekit-endpoint-github`](https://github.com/rmdes/indiekit-endpoint-github) |
| `funkwhale`, `lastfm` | `/listening/`: the last track you played, your top albums and artists of the last 30 days, and your latest plays by day. With both, a play that is in both shows once, and the numbers come from the first of the two in `extras`. Covers are copied to your site. Last.fm needs a paid Pro subscription | [`@rmdes/indiekit-endpoint-funkwhale`](https://github.com/rmdes/indiekit-endpoint-funkwhale), [`@rmdes/indiekit-endpoint-lastfm`](https://github.com/rmdes/indiekit-endpoint-lastfm) |
| `podroll` | `/podroll/`: the podcasts you follow and their latest episodes, with covers and lengths from version 1.4.0 on | [`@rmdes/indiekit-endpoint-podroll`](https://github.com/rmdes/indiekit-endpoint-podroll) |
| `blogroll` | `/blogroll/`: the blogs you follow and their latest posts | [`@rmdes/indiekit-endpoint-blogroll`](https://github.com/rmdes/indiekit-endpoint-blogroll) |
| `rss` | `/news/`: the latest from the feeds you follow | [`@rmdes/indiekit-endpoint-rss`](https://github.com/rmdes/indiekit-endpoint-rss) |
| `youtube` | `/channel/`: your channel, a stream that is live or scheduled, and your latest videos. Pictures are copied to your site, and a video opens on YouTube, so the page itself contacts nobody | [`@rmdes/indiekit-endpoint-youtube`](https://github.com/rmdes/indiekit-endpoint-youtube) |

A page of yours with the same slug replaces the theme's.

Until a plugin has something to show, its page says how to set it up, or that
Indiekit did not answer. Everyone can see that text, but the page is `noindex` and
left out of the sitemap until it has data. The text is in `_11ty/setupHelp.js`.

Each build reads what the plugins publish from `indiekit`, or from `url` when that
is empty. If the build reaches Indiekit at another address, such as a container
name, set it in the `INDIEKIT_DATA_URL` environment variable. When Indiekit does
not answer, the build prints a warning and uses the last copy it has. These pages
only change when the site is built, so build on a schedule to keep them fresh.

Other pages people often add: `/uses/`, `/colophon/`, `/blogroll/`. See
[slashpages.net](https://slashpages.net/) for more.

### Menu

The menu is Home, then pages, then each type of post you have published with its
count, then Collections and Search. The pages are About, Now and those of your `extras`, when they exist.
To choose the pages yourself, name their paths in `site.json`, in the order you
want:

```json
"navigation": ["/about/", "/uses/"]
```

The menu then has exactly those pages; `[]` means none. Each entry must be a
page that exists: a path that is not one, or a draft, fails the build with a
message naming it, so the menu can never hold a dead link. The label is the
page's title. Every build prints one line naming the pages you wrote that are
not in the menu.

Eleventy's input directory is `content/`; the built site is written to
`_site/`.

## `_data/site.json` — the configuration surface

All site identity and feature configuration lives in `_data/site.json`.
Every key:

| Key | Purpose |
|---|---|
| `name` | Site name, used in the page `<title>`, feed title, and OG meta. |
| `url` | The site's canonical, publicly reachable URL (no trailing slash). Used for feed links, canonical URLs, and to decide whether OG screenshot cards can run (see below). |
| `indiekit` | URL of your Indiekit server, no trailing slash (e.g. `https://indiekit.example.com`, or your site's own URL when Indiekit is proxied under it). When set, the homepage advertises the Micropub, authorization and token endpoints so clients can find it. Also settable as `INDIEKIT_URL`. Empty by default. |
| `locale` | The site's language as a tag (`en`, `fr`, `pt-BR`). Sets `<html lang>`, the feed language and the month names in dates. The theme's own words ("Home", "Newest", "Search") stay English. Defaults to `en`. |
| `description` | Default site/page description, used as a fallback for OG/Twitter meta. |
| `navigation` | The pages in the menu, in order, as a list of paths (`["/about/", "/now/"]`). Left out, the menu has About and Now; `[]` means no pages. See [Menu](#menu). |
| `defaultPages` | Which of the theme's own pages to publish while you have not written yours: any of `"about"` and `"now"`. Both by default. See [Pages](#pages). |
| `extras` | Optional plugins to build a page for, or to use: any of `"cv"`, `"conversations"`, `"comments"`, `"github"`, `"funkwhale"`, `"lastfm"`, `"podroll"`, `"blogroll"`, `"rss"` and `"youtube"`. None by default. See [Pages from optional plugins](#pages-from-optional-plugins). |
| `author.name`, `author.url` | Site owner identity. Left empty, `author.url` is the site's own `url`. It also renders a `rel="me"` link for IndieAuth. |
| `author.photo`, `.pronoun`, `.jobTitle`, `.locality`, `.country`, `.note`, `.org`, `.keyUrl` | Optional details for the profile card in the side menu. An empty one is left out. |
| `author.email` | Shown on the profile card and published in the Atom feed. |
| `author.me` | A list of your other profile URLs. Each becomes a `rel="me"` link. |
| `author.fediverse` | Your fediverse handle, for the `fediverse:creator` meta tag. |
| `timezone` | An IANA timezone name (e.g. `Europe/Brussels`). All dates render in this zone, regardless of what timezone the build machine is in, so a build is reproducible no matter where it runs. Falls back to UTC if unset. |
| `theme.look` | The design of the site. `blocks` (the default): solid colour panels and geometric shapes. `daybook`: a diary, with a coloured sidebar on the left, white pages and the posts under one large number per day. `front`: a dark magazine cover, with your newest photo post behind your name and headlines in heavy capitals; without a photo post the opening is your primary colour, and a photo at least 1200 pixels wide looks best. A look brings its own defaults for the `theme.*` keys below; any key you set wins over them. |
| `theme.primary`, `theme.secondary`, `theme.surface` | Six-digit hex. Every colour on the site is derived from these three; contrast is enforced, so a pale primary is darkened until links pass 4.5:1. Also settable as `INDIEKIT_COLOR_PRIMARY` / `_SECONDARY` / `_SURFACE`. |
| `theme.scheme` | `auto` (follows the visitor's OS), `light`, or `dark`. Dark is derived from the same three colours. |
| `theme.schemeToggle` | `true` shows a light/dark toggle beside the site title. A visitor's choice is remembered in their browser and wins over `theme.scheme`; choosing what the site would show anyway clears it. |
| `theme.fonts.heading`, `.body`, `.mono` | Font-family lists. Blocks has Gabarito and Figtree, Daybook has Newsreader, Front page has Archivo and Source Serif 4. They are shipped with the theme and downloaded only when used. System fallbacks are added for you. |
| `theme.shape` | `sharp` (square corners) or `rounded`. |
| `theme.rail.side`, `theme.rail.width` | The side the menu is on, `start` (left in English) or `end`, and its width: a CSS length (rem, em, px, ch, vw, vh, %) or a clamp/min/max/calc expression. |
| `theme.measure` | Content column width — a CSS length (rem, em, px, ch, vw, vh, %) or a clamp/min/max/calc expression. |
| `theme.signature.anchors` | The `#` links on headings. On by default. |
| `speedlify.enabled` | Turns the `<speedlify2-score>` Lighthouse-score widget on or off, site-wide. |
| `speedlify.url` | Base URL of the Speedlify instance to query, e.g. `https://www.speedlify.dev/`. |
| `opengraph.defaultImage` | The bundled fallback `og:image`/`twitter:image`, used whenever a screenshot card isn't available. |
| `opengraph.screenshotUrlTemplate` | A URL template (with a `{url}` placeholder) for an external screenshot service. When set **and** `site.url` is publicly reachable (not `localhost`, `127.*`, `0.0.0.0`, `::1`, or a private `10.*`/`192.168.*`/`172.16-31.*` address), `og:image` uses a generated screenshot card instead of the default image. A `localhost` URL can never be screenshotted by an external service, so this is skipped automatically rather than shipping a broken image link — check your build logs for a `[opengraph]` warning if it doesn't kick in. |
| `bridgy.enabled`, `bridgy.targets` | For sites that syndicate with Bridgy Publish: marks a post's summary as the text to send to each listed target. Off by default; Indiekit's own syndicators don't need it. |

A bad value fails the build with a message naming the key, e.g. `site.json theme.scheme: expected light, dark or auto, got "dim"`.

A Speedlify instance is not a public submission service — it is a self-hosted
Eleventy project that measures a URL list its owner configures, published at
`<instance>/api/urls.json`. The badge is gated on that index
(`_data/speedlify.js`), so a page the instance does not measure renders no
badge rather than an empty box. `www.speedlify.dev` is the canonical public
instance but only covers its own curated set, so to get scores for your own
domain you run your own instance and point `speedlify.url` at it.

Build-time escape hatches, matching the other network-backed data files:
`SPEEDLIFY_OFFLINE=1` skips the fetch, and `SPEEDLIFY_FIXTURE=<path>` reads a
local `urls.json` instead. A disabled site never fetches at all.

`_data/webmentionsBlockList.json` is a plain JSON array of source URLs to
suppress from the incoming webmentions list — it starts empty (`[]`) and is
the site owner's to populate as spam/abuse shows up.

## Running standalone

```sh
npm ci               # the exact versions in package-lock.json
npm run build      # one-off production build to _site/
npm start           # eleventy --serve --incremental, dev server on :8090
                    # (incremental: a post's prev/next links can go stale when a
                    # neighbouring post changes, until the next full build)
npm run demo        # build the demo site (see below)
npm run demo:serve  # same, with the dev server on :8090
npm test            # checks the built site (see Testing)
# (the search index is built automatically as part of every build)
```

### Going live

The theme ships `indiekit.config.js`: the upstream Eleventy preset, the
file-system store writing to `content/`, and one post type per directory the
theme renders. It names no `@rmdes` package and installs nothing itself. Run it
with the official image (`ghcr.io/getindiekit/indiekit`) or any Indiekit
install that mounts the file at its working directory alongside `content/`,
with `PUBLICATION_URL`, `MONGO_URL`, `SECRET` and `PASSWORD_SECRET` set as
environment variables. The config also reads a `.env` file when one exists in
its working directory, which in a container means mounting it beside the config;
plain environment variables are the simpler path there. Run the container as
your own user (`user: "<uid>:<gid>"` in compose) so posts written to `content/`
belong to you. Set `indiekit` (or `INDIEKIT_URL`) to the server's URL so Micropub
clients can discover it.

The sample posts under `content/*/fixture-*.md` are there for the demo
(`fixture-demo-*.md`) and the test suite (the others). On a live site either
delete them or build with `THEME_SAMPLE_POSTS=0`, which leaves the files in
place and renders none of them. Uploads land in `content/media/` and are served at `/media/`.

### Previewing the demo site

`npm run demo` builds a whole site about Ada Lovelace, so that you can look at
every part of the theme without publishing anything:

- `content/*/fixture-demo-*.md`: 41 posts of all twelve types, and a Now page.
- `demo/site.json`: the owner's details. They are merged over
  `_data/site.json`, which is not changed.
- `demo/webmentions.json`: likes, reposts, replies and RSVPs from sample visitors,
  read from disk instead of webmention.io.
- `demo/extras/`: what the optional plugins would answer, so that their pages have
  something to show. `EXTRAS_FIXTURE` names the directory. With `INDIEKIT_DATA_URL`
  set as well, the page of a plugin that has something of its own shows that instead.
- `demo/media/`: the photos, the video and the audio, served at `/media/`.
- `demo/SOURCES.md`: where every quotation and fact in the posts comes from.

It builds into `_site-demo/`, so it never mixes with your own `_site/`. Start
with `/articles/fixture-demo-note-g/`, which has a bit of everything. Keep
`site.url` as it is: the webmentions point at `http://localhost:8080`, and
would match no post at another address.

### Previewing a different palette

The colour inputs are environment variables, and `npm run demo` passes the
environment through, so any palette can be previewed without editing anything:

```sh
INDIEKIT_COLOR_PRIMARY="#0d7d7d" INDIEKIT_COLOR_SURFACE="#fdf6ec" npm run demo
npm run demo    # back to the committed default
```

```sh
SITE_FIXTURE=demo/site.json,test/fixtures/theme-knobs.json npm run demo   # every knob at its non-default, with the demo identity
```

Every colour follows from these three values, except in code blocks, where the
colours show the grammar of the language. The surface value tints the neutral
colours; its lightness is normalised, so a dark surface does not make a dark
page. Use `theme.scheme` for that. Contrast is enforced: a primary too pale to
read is darkened until it meets 4.5:1.

### Previewing the theme variants side by side

Five dev servers, five ports, each a live Eleventy watcher over the same
source with the demo identity and webmentions loaded:

```sh
npm run demo:serve         # :8090  the shipped default — theme.scheme "auto" follows your OS
npm run demo:serve:light   # :8091  the same default forced to light, for comparing against dark
npm run demo:serve:daybook # :8093  the Daybook look
npm run demo:serve:front   # :8094  the Front page look
npm run demo:serve:knobs   # :8092  every knob at its non-default: dark, rounded, menu on the left,
                           #        other fonts, no anchors, no toggle
```

Run them in separate terminals; each watches the source and rebuilds its own
output directory (`_site-demo`, `_site-demo-light`,
`_site-demo-daybook`, `_site-demo-front`, `_site-demo-knobs`). If a
port is taken, Eleventy steps to the next free one and prints the URL it chose,
so read the `Server at` line rather than assuming the number.

`SITE_FIXTURE` accepts a comma-separated list merged left to right, which is
how the variants stack `demo/site.json` (identity) with `theme-light.json` or
`theme-knobs.json` (theme). Any combination of fixtures works the same way.

Two things a dev server does not do until restarted: pick up a new key added
to `_data/site.json` or `_11ty/looks.js` (the loaded config is cached for the
life of the process), and re-index Pagefind after content edits (the index is
built once, on the first build of the session).

`node_modules` must exist before building — the deferred JS bundle
`{% include %}`s `@11ty/is-land` directly out of `node_modules`, so
installing is not optional even for a "just render the templates" build.

### Drafts

When Indiekit is configured with `post-status: draft`,
`@indiekit/preset-eleventy` converts that into a `draft: true` front-matter
key on the file it writes (not a literal `post-status` field — verified
against the preset's own template code). This theme:

- **drops** draft posts entirely from a production build (`npm run build` /
  `npx @11ty/eleventy`);
- **keeps** them visible under `npm start` (`--serve`/`--watch`), so an
  author can preview a draft before publishing;
- marks a visible draft's title with a trailing `(Draft)` suffix so it's
  never mistaken for a published post while previewing.

### Two CSS bundles

- `content/_css/initial.scss` is the above-the-fold critical CSS. In a
  production build it's compiled and **inlined** directly into a `<style>`
  tag on every page. Under `--serve` it's instead linked as a normal
  stylesheet (`/_css/initial.css`) — livereload can't hot-swap an inlined
  `<style>` block, so dev mode trades the inlining for a working live reload.
- `content/_css/defer.scss` is everything else. It's loaded non-blocking
  (`media="print"` swapped to `all` on load) with a `<noscript>` fallback
  `<link>` for visitors without JavaScript.

### `JS_ENABLED`

`eleventy.config.js` sets a global `JS_ENABLED` flag (currently hardcoded
`true`) that gates every script-emitting block in the layouts, including the
deferred module bundle that loads `<is-land>` (`@11ty/is-land`) for
client-side progressive enhancement (search, heading anchors, etc.).

## Search

Search is client-side, powered by [Pagefind](https://pagefind.app/), and
**requires JavaScript** — there is no server-side search fallback. The
`/search/` page ships a plain, unguarded `<form>` for visitors without JS, so
the page never looks broken, but it won't actually return results until
Pagefind's client bundle loads.

The index is built as part of the build itself, from an `eleventy.after` hook,
so there is no separate step to forget:

```sh
npm run build          # builds the site and its search index into _site/
```

This matters more than it looks. `pagefind-search.js` replaces its own light-DOM
children before loading Pagefind's UI — so if the index is missing, the
component has already removed the no-JS form and cannot replace it, and the
page renders empty. Indexing from the build means that cannot happen. Under
`--serve` the index is built once, on the first build of the session.

## Open Graph cards

Every built post gets an `og:image`/`twitter:image`. Which mechanism it uses
depends on configuration:

- By default, every page uses the bundled static `opengraph.defaultImage`.
- If `opengraph.screenshotUrlTemplate` is configured **and** `site.url` is a
  publicly reachable address, `og:image` instead points at a generated
  per-post OG card page (`content/opengraph-images.liquid`, one render per
  built, non-draft post) via the screenshot service.
- A `localhost` (or other private/loopback) `site.url` can never be
  screenshotted by an outside service, so the screenshot mechanism is
  skipped automatically and the default image is used instead — this is by
  design, not a bug, and it's logged.

The OG card page set only builds in **production build mode**
(`npx @11ty/eleventy`, no `--serve`) — under `--serve` it's skipped entirely,
since nothing needs it there and it costs a full extra render per post.

## Testing

```sh
npm test
```

Runs three files, one after the other:

- `test/stream.mjs` checks the functions behind the homepage and the Now page.
- `test/build.mjs` checks the site in `_site/`, and makes extra builds of its
  own for some checks.
- `test/edge-cases.mjs` builds it again with difficult input written for the
  run and removed afterwards: markup and Liquid in titles and post bodies,
  non-Latin tags, odd dates, RSVPs, a webmention.io outage.

**`WEBMENTIONS_FIXTURE=test/fixtures/webmentions.json`** points the webmentions
data file at a local fixture instead of the webmention.io API. Set it for the
build as well as the tests, or the webmention checks fail. CI sets it for both.

`test/build.mjs` reads an existing build, so build before testing:

```sh
export WEBMENTIONS_FIXTURE=test/fixtures/webmentions.json
rm -rf _site && npm run build
npm test
```

Always `rm -rf _site` before treating a build as a clean baseline — Eleventy
reuses `_site/` incrementally, so a stale directory can hide a regression.

## Consumed as a submodule

This theme is designed to be added to an Indiekit config repo (such as
`example-config-local`) as a **git submodule**, alongside a small
build-watcher + static-file-server pair — the same pattern the project's
other starters use: a `site` service that runs `npm install && npx @11ty/eleventy --watch`
against the submodule directory, and a `static` service that serves the
resulting `_site/` output. The theme itself has no opinion on how it's
served in that setup; it only needs `content/` to be where Indiekit writes
files and `_site/` to be where the static server points.

## Eleventy version

This theme pins **`@11ty/eleventy` `4.0.0-alpha.10`** exactly, deliberately
— not a caret range. Eleventy 4 is still in alpha; the other Indiekit
starters (Hugo, Jekyll, and the plain Eleventy starter) remain on Eleventy
3.x. This theme intentionally tracks the newer major version, which means
its dependency versions may need re-verifying against each new Eleventy 4
alpha/beta release rather than upgrading automatically.

No dependency in this repo is added, removed, re-versioned, or imported
transitively without deliberately updating `package.json` — treat the
current dependency set as pinned.
