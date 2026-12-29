# Eleventy theme for Indiekit

Your own website, with everything you post on it: notes, photos, articles,
bookmarks, replies, events, music. Write from any
[Micropub](https://indieweb.org/Micropub) app or from
[Indiekit](https://getindiekit.com/)'s own admin, and this
[Eleventy](https://www.11ty.dev/) theme turns it into a fast, static site.

![The Blocks look: a purple panel with the owner's name and portrait, above a grid of cards for a photo, a note, a song, an article and a bookmark](docs/blocks.webp)

## Three looks

Not three colour schemes: three designs, each with its own layout and
typefaces. Change one word in `_data/site.json` to switch, and your posts stay
as they are.

| Blocks | Daybook | Front page |
|---|---|---|
| ![Blocks: solid panels and a grid of cards](docs/blocks.webp) | ![Daybook: a blue sidebar, and posts on white under a large number for the day](docs/daybook.webp) | ![Front page: the newest photo fills the top, behind the owner's name in heavy capitals](docs/front.webp) |
| Solid colour, geometric shapes, a card for each post. | A diary: one large number per day, and calm pages to read. | A magazine cover: your newest photo behind your name. |
| `"look": "blocks"` | `"look": "daybook"` | `"look": "front"` |

## Make it yours

Pick two or three colours and the rest of the palette follows. Contrast is
checked for you, so text and links stay readable whatever you choose. Corners,
fonts, and the side the menu is on are settings too.

![Four versions of the same homepage: teal and yellow, rounded and pink with the menu on the left, a green Daybook, and a yellow Front page](docs/palettes.webp)

```json
"theme": {
  "look": "blocks",
  "primary": "#c2255c",
  "secondary": "#ffdeeb",
  "shape": "rounded",
  "rail": { "side": "start" }
}
```

Dark mode comes from the same colours. It follows the visitor's system, and a
switch in the menu lets them choose.

![Blocks and Daybook in dark mode](docs/dark.webp)

## Every kind of post

Twelve post types, each drawn for what it is. A bookmark shows the page it
points to, an event has its date, a song looks like a record, and a set of
photos becomes a gallery. A note needs no title.

![Cards for a gallery of three photos, a reply, an event, a note, a like and a repost](docs/post-types.webp)

Photos get the room they deserve, on their own page and together:

| A photo | All your photos |
|---|---|
| ![A photo of green hills across the full width of the page, with its caption below](docs/photo.webp) | ![A page of photos, two by two](docs/photos.webp) |

Articles are made for reading, with syntax highlighting for code, and tables,
quotes and images that match the look:

| An article in Daybook | Code, quotes and tables in Blocks |
|---|---|
| ![The top of an article: a large serif headline and an italic summary](docs/article.webp) | ![A quote on a yellow panel, a list, a highlighted code block and a table](docs/code.webp) |

## Conversations come home

When people reply to, like or repost you from their own sites, it appears under
your post, through [webmentions](https://indieweb.org/Webmention). With
[Bridgy](https://brid.gy/), so do the answers from Mastodon and Bluesky.

The optional [conversations plugin](docs/reference.md#pages-from-optional-plugins)
collects them for you, adds a page with everything people said, and leaves out
whom you blocked. With the comments plugin, visitors can also comment on your site
itself, signed in with their own.

![Under an article: the faces of 5 people who reposted it and 12 who liked it, and three comments](docs/responses.webp)

Events collect their guest list the same way:

![An event page with its date and place, and who is going, might go, and is not going](docs/event.webp)

## Good on a phone

![Four phone screens: the three homepages, and an article in dark mode](docs/phones.webp)

## And the rest

- **Search** that runs in the visitor's browser, with no service to sign up for.

  ![Search results for "engine", with the word highlighted](docs/search.webp)

- **Share cards**, so that a link to your post looks like your site. They need
  a [screenshot service](docs/reference.md#open-graph-cards).

  ![The share card of the same article in each of the three looks](docs/share-cards.webp)

- **About and Now pages** made from your details and recent posts, until you
  write your own.
- **Atom and JSON feeds**, tags, an archive and a sitemap.
- **microformats2** throughout, so that feed readers and other IndieWeb sites
  understand your posts.
- **Little JavaScript**: every page can be read without it; only search needs it.

## Try it

You need Node.js 22.15 or later.

```sh
git clone https://github.com/getindiekit/indiekit-theme-eleventy.git
cd indiekit-theme-eleventy
npm ci
npm run demo:serve
```

Open <http://localhost:8090> for the site in these screenshots. For the other
looks, run `npm run demo:serve:daybook` (port 8093) or
`npm run demo:serve:front` (port 8094).

## Use it

**To start a new site**, use
[indiekit-quickstart](https://github.com/getindiekit/indiekit-quickstart). It
runs Indiekit, a database and this theme together with Docker, and asks which
look you want.

**If you already run Indiekit**, point its file-system store at this theme's
`content/` folder, put your name and address in `_data/site.json`, and build:

```sh
THEME_SAMPLE_POSTS=0 npm run build    # your posts, without the samples, in _site/
```

[docs/reference.md](docs/reference.md) has the details:
[every setting](docs/reference.md#_datasitejson--the-configuration-surface),
[post types and pages](docs/reference.md#post-types),
[webmentions](docs/reference.md#webmentions),
[going live](docs/reference.md#going-live) and
[testing](docs/reference.md#testing).

## Credit

The looks are this theme's own. What they are built on is not: the build setup,
the webmention handling, the search, the image and share-card plugins and much
of the template code come from
[Zach Leatherman's own site](https://github.com/zachleat/zachleat.com). Zach
also makes Eleventy. The theme exists to serve
[Indiekit](https://getindiekit.com/) by Paul Robert Lloyd.

See [CREDITS.md](CREDITS.md) for everyone, the photographers included, and
[LICENSE](LICENSE) for the terms (MIT).
