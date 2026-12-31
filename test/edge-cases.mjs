// Builds the theme with posts an Indiekit client can really send and asserts
// on the result. Everything written into content/ is removed again.
import { strict as assert } from "node:assert";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, globSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { SETUP_HELP } from "../_11ty/setupHelp.js";
import { EXTRA_PAGES } from "../_11ty/sitePages.js";

const OUT = "_site-edge-cases";
const TMP_SITE = "_edge-cases-site.json";
const TMP_MENTIONS = "_edge-cases-webmentions.json";

let failed = 0;
let total = 0;
const check = (name, fn) => {
  total++;
  try {
    fn();
    console.log(`ok   ${name}`);
  } catch (error) {
    failed++;
    console.log(`FAIL ${name} — ${error.message.slice(0, 600)}`);
  }
};

// Build with extra posts, a site.json overlay and webmentions, then hand the
// checks a reader for the output. A failed build fails every check inside.
const withBuild = (label, { posts = {}, site = {}, mentions = [], env = {} }, checks) => {
  const files = Object.entries(posts).map(([path, body]) => [`content/${path}.md`, body]);
  try {
    for (const [path, body] of files) {
      assert.ok(!existsSync(path), `${path} already exists`);
      writeFileSync(path, body);
    }
    writeFileSync(TMP_SITE, JSON.stringify(site));
    writeFileSync(TMP_MENTIONS, JSON.stringify({ children: mentions }));
    rmSync(OUT, { recursive: true, force: true });
    let buildError;
    let log = "";
    try {
      log = execFileSync(process.execPath, ["node_modules/.bin/eleventy", `--output=${OUT}`, "--quiet"], {
        stdio: "pipe",
        env: {
          ...process.env,
          SITE_FIXTURE: TMP_SITE,
          WEBMENTIONS_FIXTURE: TMP_MENTIONS,
          SPEEDLIFY_OFFLINE: "1",
          ...env,
        },
      }).toString();
    } catch (error) {
      buildError = `${label}: build failed: ${error.stdout}${error.stderr}`;
    }
    checks((name, fn) =>
      check(name, () => {
        assert.ok(!buildError, buildError);
        fn((path) => readFileSync(`${OUT}/${path}`, "utf8"), log);
      }));
  } finally {
    for (const [path] of files) rmSync(path, { force: true });
    for (const path of [TMP_SITE, TMP_MENTIONS]) rmSync(path, { force: true });
    rmSync(OUT, { recursive: true, force: true });
  }
};

const post = (frontMatter, body = "Body") => `---\n${frontMatter}\n---\n${body}\n`;
const DATE = "date: 2026-09-01T10:00:00.000Z";

const ORIGIN = "http://localhost:8080";
const mention = (id, property, target, extra = {}) => ({
  "wm-id": id, "wm-property": property, "wm-target": `${ORIGIN}${target}`,
  url: `https://sender${id}.example/`, author: { name: `Sender ${id}`, photo: "" }, ...extra,
});

withBuild("liquid", {
  posts: { "notes/edge-liquid": post(DATE, "Hugo has {% shortcode %} and Vue has {{ message }}.") },
}, (it) => {
  it("Liquid syntax in a post body is text, not code", (read) => {
    const html = read("notes/edge-liquid/index.html");
    assert.match(html, /<p>Hugo has \{% shortcode %\} and Vue has \{\{ message \}\}\.<\/p>/);
  });
});

withBuild("webmentions", {
  posts: { "notes/edge-mentioned": post(DATE) },
  mentions: [
    mention(1, "like-of", "/notes/edge-mentioned"),
    mention(2, "like-of", "/notes/edge-mentioned/"),
    mention(3, "in-reply-to", "/notes/edge-mentioned?utm=x#top", {
      published: "2026-09-02T10:00:00Z",
      content: { text: "A reply" },
    }),
    mention(4, "rsvp", "/events/fixture-event", { rsvp: "yes" }),
    mention(5, "rsvp", "/events/fixture-event/", { rsvp: "yes" }),
    mention(6, "rsvp", "/events/fixture-event/", { rsvp: "no" }),
  ],
}, (it) => {
  it("a webmention counts with or without the trailing slash", (read) => {
    assert.match(read("notes/edge-mentioned/index.html"), />2 Likes</);
    assert.match(read("notes/edge-mentioned/index.html"), />1 Comment</);
    assert.match(read("notes/index.html"), /title="2 likes"/);
  });
  it("RSVP webmentions show on the event, grouped by answer", (read) => {
    const html = read("events/fixture-event/index.html");
    assert.match(html, />2 Going</);
    assert.match(html, />1 Not going</);
  });
});

const TITLE = 'Using <script> & "quoted" <b> tags';
const TITLE_HTML = "Using &lt;script&gt; &amp; &#34;quoted&#34; &lt;b&gt; tags";
withBuild("markup", {
  posts: {
    "articles/edge-title": post(`title: '${TITLE}'\nsummary: 'A <i> & b'\n${DATE}\ncategory:\n  - 'a<b'`),
    "pages/edge-page": post(`title: '${TITLE}'\nsummary: 'A <i> & b'`),
    "photos/edge-photo": post(`${DATE}\nphoto:\n  - url: /media/sample.png\n    alt: 'A "quoted" <b> alt'`),
  },
  site: { navigation: ["/edge-page/"] },
}, (it) => {
  it("a title with markup characters is escaped everywhere it is printed", (read) => {
    const html = read("articles/edge-title/index.html");
    assert.ok(html.includes(`<title>${TITLE_HTML}—`), html.match(/<title>.*<\/title>/)?.[0]);
    for (const page of [
      "articles/edge-title/index.html", "articles/index.html", "archive/index.html",
      "edge-page/index.html", "pages/index.html", "index.html", "feed.xml",
    ]) {
      const text = read(page).replace(/<script\b[\s\S]*?<\/script>/g, "");
      assert.ok(!text.includes("Using <script>"), `${page} prints the title as markup`);
    }
    const heading = html.match(/<h1[^>]*>/)[0];
    assert.ok(heading.length < 200, `the heading swallowed the page: ${heading.slice(0, 300)}`);
  });
  it("summaries, categories and alt text are escaped", (read) => {
    assert.ok(read("articles/edge-title/index.html").match(/<p class="[^"]*p-summary[^"]*">A &lt;i&gt; &amp; b<\/p>/));
    assert.ok(read("articles/edge-title/index.html").includes(">a&lt;b</a>"));
    assert.ok(read("pages/index.html").includes("<p>A &lt;i&gt; &amp; b</p>"));
    for (const page of ["photos/edge-photo/index.html", "photos/index.html"]) {
      assert.match(read(page), /alt="A (&quot;|&#34;)quoted(&quot;|&#34;) (&lt;|<)b(&gt;|>) alt"/, page);
    }
    assert.ok(!read("photos/index.html").includes('A "quoted" <b> alt</a>'), "alt text printed as markup");
  });
});

withBuild("plain text", {
  posts: {
    "notes/edge-chars": post(DATE, 'Salt & pepper, "quoted" and 2 < 3, **bold**ly\n\n<ul><li>one</li><li>two</li></ul>'),
    "notes/edge-cut": post(DATE, `${"a".repeat(66)} & a tail long enough to be cut`),
  },
}, (it) => {
  it("the description and JSON-LD hold the post's text, not its entities", (read) => {
    const html = read("notes/edge-chars/index.html");
    const description = "Salt &amp; pepper, &#34;quoted&#34; and 2 &lt; 3, boldly one two";
    assert.ok(html.includes(`<meta name="description" content="${description}">`), html.match(/<meta name="description[^>]*>/)?.[0]);
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
    assert.equal(ld.articleBody, 'Salt & pepper, "quoted" and 2 < 3, boldly one two');
  });
  it("an excerpt never ends inside an entity", (read) => {
    assert.match(read("archive/index.html"), /a{66} …/);
  });
});

withBuild("updated", {
  posts: {
    "articles/edge-updated-local": post("title: One\ndate: 2026-09-01T10:00:00+02:00\nupdated: 2026-09-02T10:00:00"),
    "articles/edge-updated-utc": post("title: Two\ndate: 2026-09-01T10:00:00\nupdated: 2026-09-02T10:00:00Z"),
  },
}, (it) => {
  it("updated follows its own offset, not the date's, in every output", (read) => {
    const feed = JSON.parse(read("feed.json"));
    for (const [slug, instant] of [["local", "2026-09-02T08:00:00Z"], ["utc", "2026-09-02T10:00:00Z"]]) {
      const html = read(`articles/edge-updated-${slug}/index.html`);
      const same = (value, where) => assert.equal(new Date(value).getTime(), new Date(instant).getTime(), `${slug} ${where}: ${value}`);
      same(html.match(/dt-updated" datetime="([^"]+)"/)[1], "dt-updated");
      same(html.match(/"dateModified":"([^"]+)"/)[1], "dateModified");
      same(feed.items.find((item) => item.url.endsWith(`edge-updated-${slug}/`)).date_modified, "feed.json");
    }
  });
});

withBuild("tags", {
  posts: {
    "notes/edge-one-tag": post(`${DATE}\ncategory: Solo`),
    "notes/edge-tags": post(`${DATE}\ncategory:\n  - Кино\n  - 日本語\n  - ガイド\n  - Edgecafé\n  - '🎬'`),
    "notes/edge-comma-tags": post(`${DATE}\ncategory:\n  - edgeone, edgetwo, edgethree\n  - edgeone`),
  },
}, (it) => {
  it("a tag in any script links to its own page; one without letters is plain text", (read) => {
    const html = read("notes/edge-tags/index.html");
    const links = [...html.matchAll(/p-category" href="([^"]+)">([^<]+)</g)].map(([, href, name]) => [href, name]);
    assert.deepEqual(links, [["/tags/кино/", "Кино"], ["/tags/日本語/", "日本語"], ["/tags/ガイド/", "ガイド"], ["/tags/edgecafe/", "Edgecafé"]]);
    for (const [href, name] of links) {
      assert.ok(read(`${href.slice(1)}index.html`).includes(`Tagged “${name}”`), `${name} -> ${href}`);
    }
    assert.ok(html.includes('<span class="tag p-category">🎬</span>'));
    const sitemap = read("sitemap.xml");
    assert.ok(sitemap.includes(`/tags/${encodeURI("кино")}/</loc>`));
    for (const [, loc] of sitemap.matchAll(/<loc>(.*?)<\/loc>/g)) {
      assert.match(loc, /^[\x21-\x7e]+$/, `sitemap URL is not ASCII: ${loc}`);
    }
  });
  it("tags separated by commas inside one category are separate tags", (read) => {
    const html = read("notes/edge-comma-tags/index.html");
    const links = [...html.matchAll(/p-category" href="([^"]+)">([^<]+)</g)].map(([, href, name]) => [href, name]);
    assert.deepEqual(links, [
      ["/tags/edgeone/", "edgeone"],
      ["/tags/edgetwo/", "edgetwo"],
      ["/tags/edgethree/", "edgethree"],
    ]);
    for (const [href] of links) {
      assert.equal(read(`${href.slice(1)}index.html`).match(/<article class="h-entry post /g)?.length, 1, `${href} lists the post once`);
    }
    assert.throws(() => read("tags/edgeone-edgetwo-edgethree/index.html"), /ENOENT/);
  });
  it("a category written as a plain string is one tag, not one per letter", (read) => {
    assert.ok(read("notes/edge-one-tag/index.html").includes('href="/tags/solo/">Solo</a>'));
    assert.ok(read("tags/solo/index.html").includes("/notes/edge-one-tag/"));
    assert.throws(() => read("tags/s/index.html"), /ENOENT/);
  });
});

withBuild("locale", {
  posts: { "notes/edge-french": post("date: 2020-08-30T10:00:00.000Z") },
  site: { locale: "fr", theme: { fonts: { heading: "Georgia", body: "Verdana" } } },
}, (it) => {
  it("site.json locale reaches pages, dates and both feeds", (read) => {
    assert.match(read("index.html"), /<html lang="fr"/);
    assert.match(read("opengraph/notes/edge-french/index.html"), /<html lang="fr"/);
    assert.match(read("notes/edge-french/index.html"), />30 août 2020</);
    assert.match(read("feed.xml"), /xml:lang="fr"/);
    assert.equal(JSON.parse(read("feed.json")).language, "fr");
  });
  it("a bundled font is preloaded only while the site uses it", (read) => {
    assert.doesNotMatch(read("index.html"), /rel="preload"/);
  });
});

for (const [photo, absolute] of [
  ["https://ada.example/me.jpg", "https://ada.example/me.jpg"],
  ["/img/ada.jpg", "https://site.example/img/ada.jpg"],
]) {
  withBuild("author photo", {
    posts: { "notes/edge-author": post(DATE) },
    site: { url: "https://site.example", author: { name: "Ada", photo } },
  }, (it) => {
    it(`the author photo ${photo} reaches posts and the JSON feed`, (read) => {
      const card = /<span class="p-author h-card[^>]*>(.*?)<\/span>/s.exec(read("notes/edge-author/index.html"))[1];
      assert.match(card, new RegExp(`<img class="u-photo" src="${photo}"`));
      assert.equal(JSON.parse(read("feed.json")).authors[0].avatar, absolute);
    });
  });
}

withBuild("default pages", {
  posts: {
    "pages/now": post("title: What I am doing\nsummary: Moving house.", "Boxes everywhere."),
    "notes/edge-long": post(DATE, "word ".repeat(150)),
    "events/edge-place": post(`${DATE}\ntitle: Meetup\nstart: 2026-09-05T18:00:00+02:00\nlocation:\n  type: adr\n  locality: Ghent\n  countryName: Belgium`),
  },
}, (it) => {
  it("the owner's Now page replaces the default, and the homepage quotes it", (read) => {
    assert.ok(read("now/index.html").includes("Boxes everywhere."));
    assert.ok(!read("now/index.html").includes("Put together from recent posts"));
    assert.match(read("index.html"), /<p class="hero-now"><a href="\/now\/"><b>Now<\/b> Moving house\./);
    assert.match(read("index.html"), /<a href="\/now\/"[^>]*>[\s\S]*?What I am doing<\/a>/);
    assert.ok(read("about/index.html").includes("What I publish here"), "the About default went with it");
  });
  it("a long note is cut in the stream and whole on its own page", (read) => {
    const card = read("notes/index.html").match(/<p class="p-summary words">([\s\S]*?)<\/p>/)[1];
    assert.match(card, /<a href="\/notes\/edge-long\/">Read more<\/a>/);
    assert.ok(card.length < 700);
    assert.equal(read("notes/edge-long/index.html").match(/<div class="e-content[\s\S]*?<\/div>/)[0].match(/word/g).length, 150);
  });
  it("an event's address without a name is its place, on the page and in JSON-LD", (read) => {
    const html = read("events/edge-place/index.html");
    assert.ok(html.includes('<p class="p-location">Ghent, Belgium</p>'));
    assert.ok(html.includes('"location":{"@type":"Place","name":"Ghent, Belgium"}'));
  });
});

withBuild("no default pages", { site: { defaultPages: [] } }, (it) => {
  it("an empty defaultPages builds none and leaves them out of the menu", (read) => {
    for (const slug of ["about", "now"]) {
      assert.throws(() => read(`${slug}/index.html`), /ENOENT/);
      assert.ok(!read("index.html").includes(`href="/${slug}/"`), slug);
    }
  });
});

withBuild("a menu without pages", { site: { navigation: [] } }, (it) => {
  it("an empty navigation keeps the pages and drops them from the menu", (read) => {
    assert.ok(read("about/index.html").includes("What I publish here"));
    assert.ok(!read("index.html").includes('href="/about/"'));
  });
});

withBuild("dated address", {
  posts: { "notes/edge-dated": post(`${DATE}\npermalink: /notes/2026/09/01/edge-dated/`) },
}, (it) => {
  it("search finds a post whose address has the date in it, and no listing page", () => {
    const urls = globSync(`${OUT}/pagefind/fragment/*`)
      .map((path) => JSON.parse(gunzipSync(readFileSync(path)).toString().replace(/^pagefind_dcd/, "")).url);
    assert.ok(urls.includes("/notes/2026/09/01/edge-dated/"), `indexed: ${urls.join(" ")}`);
    assert.ok(!urls.includes("/notes/"), "the notes listing was indexed");
  });
});

// A stand-in for Indiekit with podroll. Builds block this process, so it has one of its own.
const FEED = {
  version: "https://jsonfeed.org/version/1.1",
  items: [
    {
      id: "1", url: "https://pod.example/1", title: "Looms <b>", date_published: "2026-09-02T10:00:00Z",
      content_html: "<p>About &amp; around <em>looms</em>.</p>", authors: [{ name: "Fibre & Co" }],
      image: "ORIGIN/loom.png", attachments: [{ url: "https://pod.example/1.mp3", mime_type: "audio/mpeg", duration_in_seconds: 4350 }],
    },
    {
      id: "1b", url: "https://pod.example/1b", title: "Shuttles", date_published: "2026-09-01T12:00:00Z", content_text: "On shuttles",
      image: "ORIGIN/missing.png", authors: [{ name: "Fibre & Co" }], attachments: [{ url: "https://pod.example/1b.mp3", mime_type: "audio/mpeg", duration_in_seconds: 25 }],
    },
    {
      id: "1c", url: "https://pod.example/1c", title: "Threads", date_published: "2026-09-01T11:00:00Z", content_text: "Threads",
      image: "ORIGIN/thread.png", authors: [{ name: "Fibre & Co" }], attachments: [{ url: "https://pod.example/1c.mp3", mime_type: "audio/mpeg", duration_in_seconds: 7200 }],
    },
    {
      id: "2", url: "javascript:alert(1)", title: "Bad links", date_published: "2026-09-01T10:00:00Z", content_text: "Bad links",
      authors: [{ name: "Shady" }], attachments: [{ url: "javascript:alert(2)", mime_type: "audio/mpeg" }],
    },
    { id: "3", url: "https://pod.example/3", title: "Undated", content_text: "Undated" },
    { id: "4", url: "https://pod.example/4", title: "Not out yet", date_published: "2999-01-01T10:00:00Z", content_text: "Soon" },
    { id: "5", url: "https://pod.example/5", date_published: "2026-08-30T10:00:00Z", content_text: "Using <b> & <i>", authors: [{ name: "Shady" }] },
  ],
};
const OPML = `<?xml version="1.0"?><opml version="2.0"><head><title>Podroll</title></head><body>
  <outline text="Crafts"><outline text="Fibre &amp; Co" type="rss" xmlUrl="https://pod.example/feed" htmlUrl="https://pod.example/"/></outline>
  <outline text="Shady" type="rss" xmlUrl="javascript:alert(3)" htmlUrl="javascript:alert(4)"/>
</body></opml>`;
const CV = {
  experience: [
    { title: "Weaver <b>", company: "Loom & Co", location: "Ghent", type: "full-time", startDate: "2020-01", endDate: null, description: "One.\n\nTwo & <i>.", highlights: ["Wove it"] },
    { title: "Undated job", company: "Somewhere", location: "", type: "", startDate: "", endDate: null, description: "", highlights: [] },
    { title: "Only an end", company: "Elsewhere", startDate: "", endDate: "2019-05" },
  ],
  projects: [
    { name: "Safe", url: "https://project.example/", description: "", technologies: ["Wool", "Silk"], status: "maintained", startDate: "2018-02", endDate: null },
    { name: "Unsafe", url: "javascript:alert(5)", description: "", technologies: [], status: "archived", startDate: "2017-02", endDate: "2018-01" },
  ],
  skills: { "R & D": ["Dyeing"], Nothing: [] }, skillTypes: {}, education: [], languages: [{ name: "Dutch", level: "native" }], interests: {}, interestTypes: {},
};
const GITHUB = {
  repos: { repos: [
    { name: "loom", html_url: "https://github.example/ada/loom", description: "Cards & <b>", language: "Python", stargazers_count: 7, updated_at: "2026-09-02T10:00:00Z" },
    { name: "bare", html_url: "https://github.example/ada/bare", description: null, language: null, stargazers_count: 0, updated_at: "2026-08-02T10:00:00Z" },
  ] },
  featured: { featured: [] },
  commits: { commits: [{ sha: "a93f1c2", message: "Carry <the> one", url: "https://github.example/c/1", repo: "ada/loom", date: "2026-09-02T10:00:00Z" }] },
  contributions: { contributions: [
    { type: "pr", title: "Explain the store", url: "https://github.example/pr/1", repo: "society/docs", number: 118, date: "2026-09-03T10:00:00Z" },
    { type: "issue", title: "Cards jam", url: "javascript:alert(6)", repo: "society/docs", number: 42, date: "2026-09-01T10:00:00Z" },
  ] },
};
const FEATURED = { ...GITHUB, featured: { featured: [{ name: "note-g", fullName: "ada/note-g", url: "https://github.example/ada/note-g", description: "", language: "Cards", stars: 1, pushedAt: "2026-09-01T10:00:00Z", commits: [] }] } };
const video = (id, extra = {}) => ({
  id, title: `Video ${id}`, url: `https://www.youtube.com/watch?v=${id}`, thumbnailHigh: `ORIGIN/${id}.png`,
  publishedAt: "2026-09-02T10:00:00Z", durationFormatted: "14:32", viewCount: 12804, isLive: false, isUpcoming: false, ...extra,
});
const YOUTUBE = {
  channel: { channel: { id: "UC1", title: "Ada <Explains>", description: "Films & looms", subscriberCount: 0, videoCount: 64 } },
  live: { isLive: false, isUpcoming: true, stream: { title: "Threading <live>", url: "https://www.youtube.com/watch?v=soon", scheduledStart: "2026-09-04T18:00:00Z" } },
  videos: { videos: [
    video("soon", { isUpcoming: true, durationFormatted: "0:00" }), video("one", { title: "One <b>" }), video("two", { thumbnailHigh: "ORIGIN/missing.png" }),
    ...Array.from({ length: 10 }, (_, i) => video(`more${i}`)),
  ] },
};
const response = (id, property, name, extra = {}) => ({
  "wm-id": id, "wm-property": property, "wm-target": "http://localhost:8080/notes/zz-heard", published: "2026-09-02T10:00:00Z",
  author: { name, url: `https://${name.toLowerCase()}.example/`, photo: "" }, url: `https://${name.toLowerCase()}.example/${id}`, ...extra,
});
const played = (track, time, extra = {}) => ({ track, artist: "Paper <Moth>", album: "The Loom", coverUrl: "ORIGIN/loom.png", trackUrl: "https://music.example/1", ...extra, ...time });
const top = (plays) => ({ topArtists: { month: plays > 0 ? [{ name: "Paper <Moth>", playCount: plays }, { name: "Ada", playCount: plays / 2 }] : [], all: [{ name: "Forever", playCount: 1200 }] },
  topAlbums: { month: plays > 0 ? [{ title: "The Loom", artist: "Paper Moth", coverUrl: "ORIGIN/missing.png", playCount: 1 }, { title: null, artist: "Ada", playCount: 1 }] : [], all: [{ title: "Always", artist: "Forever", coverUrl: null, playCount: 1200 }] },
  summary: { month: { totalPlays: plays, uniqueArtists: 2 }, all: { totalPlays: 1200, uniqueArtists: 9 } } });
const MUSIC = {
  "/funkwhale/api/listenings": { listenings: [played("Waltz", { listenedAt: "2026-09-02T10:00:00Z" }), played("Waltz", { listenedAt: "2026-09-02T09:55:00Z" }), played("No links", { listenedAt: "2026-09-01T10:00:00Z" }, { trackUrl: "javascript:alert(1)", album: null, coverUrl: null })] },
  "/funkwhale/api/stats": top(8),
  "/lastfm/api/scrobbles": { scrobbles: [played("waltz", { scrobbledAt: "2026-09-02T10:03:00Z" }), played("Only there", { scrobbledAt: "2026-09-02T11:00:00Z" }, { coverUrl: "https://lastfm.example/2a96cbd8b46e442fc41c2b86b821562f.png" })] },
  "/lastfm/api/stats": top(0),
};
const RESPONSES = { children: [
  response("mastodon:1", "in-reply-to", "Grace", { platform: "mastodon", content: { text: "Lovely <b>looms</b> & cards" } }),
  response("bluesky:2", "in-reply-to", "Owner", { is_owner: true, content: { text: "Said on Bluesky" } }),
  ...["Joan", "Mary", "Ruth"].map((name) => response(name, "like-of", name)),
  response("owner-reply-1", "in-reply-to", "Owner", {
    is_owner: true, parent_url: "https://grace.example/mastodon:1", url: "http://localhost:8080/replies/thanks", content: { text: "Thanks <i>Grace</i>" },
  }),
] };
const server = spawn(process.execPath, ["--input-type=module", "-e", `
  import { createServer } from "node:http";
  import { readFileSync } from "node:fs";
  const [feed, opml, cv, github, featured, youtube, responses, music] = process.argv.slice(1);
  const image = readFileSync("content/_fixtures/sample.png");
  const files = Object.fromEntries(["podrollapi", "blogrollapi", "rssapi"].flatMap((api) =>
    [["/" + api + "/feed.json", feed], ["/" + api + "/subscriptions.opml", opml]]));
  files["/cv/data.json"] = cv;
  files["/conversations/api/responses"] = responses;
  for (const [path, body] of Object.entries(JSON.parse(music))) files[path] = JSON.stringify(body);
  for (const [base, data] of [["", github], ["/featured", featured]])
    for (const [name, body] of Object.entries(JSON.parse(data))) files[base + "/github/api/" + name] = JSON.stringify(body);
  for (const [name, body] of Object.entries(JSON.parse(youtube))) files["/youtube/api/" + name] = JSON.stringify(body);
  // Under /some, not every plugin has something. An empty CV is still an answer.
  for (const path of ["/podrollapi/feed.json", "/podrollapi/subscriptions.opml", "/lastfm/api/scrobbles", "/lastfm/api/stats", "/youtube/api/channel", "/youtube/api/live", "/youtube/api/videos"])
    if (files[path]) files["/some" + path] = files[path];
  files["/some/cv/data.json"] = JSON.stringify({ experience: [], skills: {}, lastUpdated: "2026-12-01" });
  files["/some/github/api/repos"] = "<!doctype html>";
  const server = createServer((request, response) => {
    const path = request.url.split("?")[0];
    const body = path.endsWith(".png") ? path !== "/missing.png" && image : files[path]?.replaceAll("ORIGIN", "http://" + request.headers.host);
    response.writeHead(body ? 200 : 404).end(body);
  }).listen(0, "127.0.0.1", () => console.log(server.address().port));
`, "--", JSON.stringify(FEED), OPML, JSON.stringify(CV), JSON.stringify(GITHUB), JSON.stringify(FEATURED), JSON.stringify(YOUTUBE), JSON.stringify(RESPONSES), JSON.stringify(MUSIC)], { stdio: ["ignore", "pipe", "inherit"] });
const INDIEKIT = `http://127.0.0.1:${String((await once(server.stdout, "data"))[0]).trim()}`;

for (const look of ["blocks", "daybook", "front"]) {
  withBuild(`podroll, ${look}`, { site: { extras: ["podroll"], indiekit: INDIEKIT, theme: { look } } }, (it) => {
    it(`podroll has its page and its place in the menu (${look})`, (read) => {
      const html = read("podroll/index.html");
      const [latest, others] = html.split('<div class="stream episodes">');
      assert.match(latest, /<h2 class="post-title"[^>]*><a href="https:\/\/pod\.example\/1">Looms &lt;b&gt;<\/a>/);
      assert.match(latest, /<time datetime="2026-09-02T10:00:00Z">[^<]*2026<\/time> · 1 h 13 min</);
      assert.match(latest, /<p class="summary">About &amp; around looms\.<\/p>/);
      assert.match(latest.split('class="latest"')[1], /<img/, "its cover");
      assert.ok(!others.includes("Looms"), "the newest episode twice");
      assert.match(others, /Listen · 1 min</, "a very short episode");
      assert.match(others, /Listen · 2 h</, "whole hours");
      const row = (title) => others.split("<li").find((part) => part.includes(title));
      assert.match(row("Threads"), /<img/);
      assert.doesNotMatch(row("Shuttles"), /<img/, "a cover that cannot be read");
      assert.match(row("Shuttles"), /class="plain"/);
      assert.match(html, /<audio [^>]*src="https:\/\/pod\.example\/1\.mp3"/);
      assert.match(html, /<a href="https:\/\/pod\.example\/">Fibre &amp; Co<\/a>/);
      assert.match(html, />2 podcasts</);
      assert.ok(html.includes("Bad links") && !html.includes("javascript:"), "a link that is not a web address");
      assert.ok(!html.includes("Undated"), "an episode without a date");
      assert.ok(!html.includes("Not out yet"), "an episode from the future");
      assert.match(html, /<a href="https:\/\/pod\.example\/5">pod\.example\/5<\/a>/, "an item without a title");
      assert.match(html, /<p class="summary">Using &lt;b&gt; &amp; &lt;i&gt;<\/p>/, "plain text is not markup");
      assert.match(html, /<h3[^>]*>Crafts<\/h3>/, "the category of a podcast");
      assert.match(read("index.html"), /href="\/now\/"[\s\S]*href="\/podroll\/"[^>]*>[\s\S]*?Podroll<\/a>/);
      assert.match(read("pages/index.html"), /href="\/podroll\/"/);
    });
  });
}

withBuild("blogroll and rss", { site: { extras: ["rss", "blogroll"], indiekit: INDIEKIT } }, (it) => {
  it("blogroll and rss have their pages, in the menu in the order given", (read) => {
    for (const [slug, title, count] of [["blogroll", "Blogroll", "2 blogs"], ["news", "News", "2 sources"]]) {
      const html = read(`${slug}/index.html`);
      assert.ok(html.includes(`<h1 class="page-title">${title}</h1>`) || html.includes(`>${title}</h1>`), slug);
      assert.match(html, /Looms &lt;b&gt;<\/a>/);
      assert.ok(html.includes(`>${count}<`), count);
    }
    assert.match(read("index.html"), /href="\/now\/"[\s\S]*href="\/news\/"[\s\S]*href="\/blogroll\/"/);
    assert.throws(() => read("podroll/index.html"), /ENOENT/);
  });
});

withBuild("cv", { site: { extras: ["cv"], indiekit: INDIEKIT, author: { name: "Ada" } } }, (it) => {
  it("the CV has its page at /resume/, in the menu as CV", (read) => {
    const html = read("resume/index.html");
    assert.match(read("index.html"), /href="\/resume\/"[^>]*>[\s\S]*?CV<\/a>/);
    assert.ok(html.includes("Weaver &lt;b&gt;</h3>") && html.includes("Two &amp; &lt;i&gt;."), "text from the CV is escaped");
    assert.match(html, /<time datetime="2020-01">Jan 2020<\/time> – now/);
    assert.equal(html.match(/class="post t-article is-current"/g).length, 1, "a job without any date is not a current one");
    assert.match(html, /<span class="cv-dates"><time datetime="2019-05">May 2019<\/time><\/span>/);
    assert.ok(!html.includes("Invalid DateTime"));
    assert.match(html, /<a href="https:\/\/project\.example\/">Safe<\/a>/);
    assert.ok(html.includes("Unsafe") && !html.includes("javascript:"), "a link that is not a web address");
    assert.match(html, /<dt>R &amp; D<\/dt><dd>Dyeing<\/dd>/);
    assert.ok(!html.includes("Nothing"), "a category with nothing in it");
    for (const empty of ["Education", "Interests"]) assert.doesNotMatch(html, new RegExp(`<h2[^>]*>${empty}<`), `${empty} is empty`);
  });
});

withBuild("cv without an answer", { site: { extras: ["cv"], indiekit: "http://127.0.0.1:1" } }, (it) => {
  it("a CV that cannot be read leaves an empty page, not a failed build", (read) => {
    assert.match(read("resume/index.html"), /Indiekit did not answer/);
  });
});

withBuild("github", { site: { extras: ["github"], indiekit: INDIEKIT } }, (it) => {
  it("github has its page at /code/: projects, then the work on them, newest first", (read) => {
    const html = read("code/index.html");
    assert.match(read("index.html"), /href="\/code\/"[^>]*>[\s\S]*?Code<\/a>/);
    assert.match(html, /<a href="https:\/\/github\.example\/ada\/loom">loom<\/a>/);
    assert.ok(html.includes("Cards &amp; &lt;b&gt;") && html.includes("Carry &lt;the&gt; one"), "text from GitHub is escaped");
    assert.equal(html.match(/class="stars"/g).length, 1, "a project without stars does not count them");
    assert.ok(html.indexOf("Explain the store") < html.indexOf("Carry") && html.indexOf("Carry") < html.indexOf("Cards jam"), "not newest first");
    for (const text of ["Pull request #118 in society/docs", "Commit a93f1c2 in ada/loom", "Issue #42 in society/docs"]) assert.ok(html.includes(text), text);
    assert.ok(!html.includes("javascript:"), "a link that is not a web address");
  });
});

withBuild("github with featured projects", { site: { extras: ["github"] }, env: { INDIEKIT_DATA_URL: `${INDIEKIT}/featured` } }, (it) => {
  it("projects chosen in the plugin replace the latest ones", (read) => {
    const html = read("code/index.html");
    assert.match(html, />note-g<\/a>/);
    assert.doesNotMatch(html, />loom<\/a>/);
  });
});

withBuild("youtube", { site: { extras: ["youtube"], indiekit: INDIEKIT } }, (it) => {
  it("youtube has its page at /channel/, and nothing on it comes from another site", (read) => {
    const html = read("channel/index.html");
    assert.match(read("index.html"), /href="\/channel\/"[^>]*>[\s\S]*?YouTube<\/a>/);
    assert.ok(html.includes("Ada &lt;Explains&gt;") && html.includes("Films &amp; looms") && html.includes("One &lt;b&gt;"), "text from YouTube is escaped");
    assert.ok(html.includes("64 videos") && !html.includes("subscriber"), "a channel can hide its subscribers");
    assert.match(html, /Live on 4 September 2026, 8:00/);
    assert.ok(!html.includes("Video soon"), "a stream that has not started is not a video yet");
    assert.equal(html.match(/class="post"/g).length, 9);
    assert.match(html, /12,804 views/);
    assert.equal(html.match(/class="thumb"/g).length, 8, "a video whose picture cannot be read has none");
    for (const [, src] of html.matchAll(/<img[^>]* src="([^"]+)"/g)) assert.ok(src.startsWith("/"), `${src} is on another site`);
    assert.doesNotMatch(html, /srcset="https?:/);
  });
});

withBuild("conversations", {
  posts: { "notes/zz-heard": post("date: 2026-09-01T10:00:00Z", "About looms.") },
  site: { extras: ["conversations"], indiekit: INDIEKIT }, env: { WEBMENTIONS_FIXTURE: "" },
}, (it) => {
  it("conversations has its page at /interactions/, with likes of a day together", (read) => {
    const html = read("interactions/index.html");
    assert.match(read("index.html"), /href="\/interactions\/"[^>]*>[\s\S]*?Interactions<\/a>/);
    assert.match(html, /Grace<\/a><\/b> replied to <a class="about" href="\/notes\/zz-heard\/">“About looms\.”<\/a>/);
    assert.ok(html.includes("Lovely &lt;b&gt;looms&lt;/b&gt; &amp; cards"), "text from elsewhere is escaped");
    assert.match(html, /<\/b> and 2 others liked/);
    assert.ok(!html.includes("Said on Bluesky") && !html.includes("Thanks &lt;i&gt;"), "what the owner said is not a response to the owner");
  });
  it("a post has the responses, with the owner's answer under the one it answers", (read) => {
    const html = read("notes/zz-heard/index.html");
    assert.match(html, />2 Comments</);
    assert.match(html, /3 Likes/);
    assert.match(html, /From the fediverse/);
    assert.match(html, /Lovely[\s\S]*?static-comments-answers[\s\S]*?href="\/replies\/thanks"[\s\S]*?Thanks &lt;i&gt;Grace&lt;\/i&gt;/);
    assert.ok(!read("index.html").match(/class="heard"[\s\S]*?<\/section>/)[0].includes("Said on Bluesky"), "the sidebar has what others said");
  });
});

withBuild("funkwhale and lastfm", { site: { extras: ["funkwhale", "lastfm"], indiekit: INDIEKIT } }, (it) => {
  it("funkwhale and lastfm share one page, where a play in both shows once", (read) => {
    const html = read("listening/index.html");
    assert.equal(read("index.html").match(/href="\/listening\/"/g).length, 1);
    assert.match(html, /<h2 class="post-title"[^>]*><a href="https:\/\/music\.example\/1">Only there<\/a>/);
    assert.equal(html.match(/>waltz<\/a>/gi).length, 2, "played twice, five minutes apart");
    assert.ok(html.includes("Paper &lt;Moth&gt;") && html.includes("<b>No links</b>") && !html.includes("javascript:"));
    assert.match(html, /Albums of the last 30 days<\/h2>\s*<ul class="albums">\s*<li><b>The Loom<\/b>/, "no picture when it cannot be read");
    assert.match(html, /8 plays in the last 30 days, by 2 artists\./, "numbers of the first one");
    assert.match(html, /--share:50%/);
    for (const [, src] of html.matchAll(/<img[^>]* src="([^"]+)"/g)) assert.ok(src.startsWith("/"), `${src} is on another site`);
  });
});

withBuild("lastfm, nothing lately", { site: { extras: ["lastfm"], indiekit: INDIEKIT } }, (it) => {
  it("after a month without music, albums and artists are those of all time", (read) => {
    const html = read("listening/index.html");
    assert.ok(html.includes("Albums of all time") && html.includes("Always") && html.includes("1,200 plays in all, by 9 artists."));
  });
});

withBuild("comments", {
  posts: { "notes/zz-comments": post(DATE, "Say something.") }, site: { extras: ["comments"] },
}, (it) => {
  it("comments adds a form under each post, and no page", (read) => {
    const html = read("notes/zz-comments/index.html");
    assert.match(html, /<div data-comments="http:\/\/localhost:8080\/notes\/zz-comments\/" id="leave-comment"><\/div>/);
    assert.match(html, /<script src="\/comments\/comments\.js" defer><\/script>/);
    assert.ok(!read("about/index.html").includes("comments.js"), "a page is not a post");
    assert.ok(!existsSync(`${OUT}/comments`) && !/href="\/(comments|undefined)\//.test(read("index.html")), "nothing in the menu");
  });
});

withBuild("podroll read from another address", {
  site: { extras: ["podroll"], indiekit: "http://127.0.0.1:1" }, env: { INDIEKIT_DATA_URL: INDIEKIT },
}, (it) => {
  it("INDIEKIT_DATA_URL is where the data is read, not what the site advertises", (read) => {
    assert.match(read("podroll/index.html"), /Looms/);
    assert.match(read("index.html"), /<link rel="micropub" href="http:\/\/127\.0\.0\.1:1\/micropub">/);
  });
});

withBuild("the owner's podroll page", {
  posts: { "pages/podroll": post("title: What I listen to", "By hand.") },
  site: { extras: ["podroll"], indiekit: INDIEKIT },
}, (it) => {
  it("the owner's Podroll page replaces the theme's", (read) => {
    assert.ok(read("podroll/index.html").includes("By hand."));
    assert.ok(!read("podroll/index.html").includes("Looms"));
    assert.match(read("index.html"), /href="\/podroll\/"[^>]*>[\s\S]*?What I listen to<\/a>/);
  });
});

withBuild("podroll without an answer", { site: { extras: ["podroll"], indiekit: "http://127.0.0.1:1" } }, (it) => {
  it("an Indiekit that does not answer leaves an empty page, not a failed build", (read) => {
    assert.match(read("podroll/index.html"), /Indiekit did not answer/);
  });
});

withBuild("no extras", { site: { indiekit: INDIEKIT } }, (it) => {
  it("without extras there is no Podroll page", (read) => {
    assert.ok(!globSync(`${OUT}/**/index.html`).some((file) => readFileSync(file, "utf8").includes("comments.js")), "nor comments");
    assert.throws(() => read("podroll/index.html"), /ENOENT/);
    assert.ok(!read("index.html").includes("odroll"));
  });
});
// Every plugin is there and none has anything: 404 is what they say before their settings.
withBuild("extras without data", { site: { extras: Object.keys(EXTRA_PAGES), indiekit: INDIEKIT }, env: { INDIEKIT_DATA_URL: `${INDIEKIT}/nothing` } }, (it) => {
  it("a page without data says how to fill it, and stays out of search engines", (read) => {
    for (const [name, { slug, title }] of Object.entries(EXTRA_PAGES)) {
      const html = read(`${slug}/index.html`);
      const [help] = html.match(new RegExp(`<section class="setup-help" id="setup-${name}">[\\s\\S]*?</section>`)) ?? [];
      assert.ok(help, `${title} has no help for ${name}`);
      assert.ok(help.includes(`href="${INDIEKIT}${SETUP_HELP[name].path}"`), `${name}: where in Indiekit`);
      for (const setting of SETUP_HELP[name].settings ?? []) assert.ok(help.includes(`<code>${setting}</code>`), setting);
      assert.match(html, /<meta name="robots" content="noindex">/, slug);
      assert.ok(!read("sitemap.xml").includes(`/${slug}/`), `${slug} is in the sitemap`);
      assert.doesNotMatch(html, /Indiekit did not answer|(Nothing|No \w+) (\w+ )?yet/, slug);
    }
    assert.doesNotMatch(read("about/index.html"), /setup-help|content="noindex"/);
  });
});

withBuild("extras with data", { site: { extras: Object.keys(EXTRA_PAGES), indiekit: INDIEKIT }, env: { WEBMENTIONS_FIXTURE: "" } }, (it) => {
  it("a page with data has no help, and is for search engines", (read) => {
    for (const { slug } of Object.values(EXTRA_PAGES)) {
      assert.doesNotMatch(read(`${slug}/index.html`), /setup-help|content="noindex"/, slug);
      assert.ok(read("sitemap.xml").includes(`/${slug}/`), slug);
    }
  });
});
// The demo, with Indiekit there: podroll and YouTube have data, the others none.
withBuild("demo with data of its own", {
  site: { extras: Object.keys(EXTRA_PAGES), indiekit: "http://127.0.0.1:1" },
  env: { INDIEKIT_DATA_URL: `${INDIEKIT}/some`, EXTRAS_FIXTURE: "demo/extras" },
}, (it) => {
  it("a page of the demo shows what the plugin has, and the sample data only when it has none", (read) => {
    const note = /Sample data: on your own site/;
    const podroll = read("podroll/index.html");
    assert.match(podroll, /https:\/\/pod\.example\/1/);
    assert.doesNotMatch(podroll, note);
    assert.doesNotMatch(podroll, /shoptalkshow/i, "sample data next to real data");
    assert.doesNotMatch(read("channel/index.html"), note);
    assert.doesNotMatch(read("listening/index.html"), note, "one of its two plugins has data");
    assert.doesNotMatch(read("listening/index.html"), /Delia Derbyshire/, "sample data next to real data");
    for (const slug of ["blogroll", "news", "code", "resume"]) {
      assert.match(read(`${slug}/index.html`), note, slug);
      assert.doesNotMatch(read(`${slug}/index.html`), /setup-help/, slug);
    }
  });
});
withBuild("demo without Indiekit", {
  site: { extras: ["podroll", "cv"], indiekit: "http://127.0.0.1:1" },
  env: { INDIEKIT_DATA_URL: "http://127.0.0.1:1", EXTRAS_FIXTURE: "demo/extras" },
}, (it) => {
  it("the demo has its sample data when Indiekit does not answer", (read) => {
    for (const slug of ["podroll", "resume"]) assert.match(read(`${slug}/index.html`), /Sample data: on your own site/, slug);
  });
});
server.kill();

for (const [name, config, message] of [
  ["an invalid locale", { locale: "not a locale" }, /site\.json locale:/],
  ["an unknown extra", { extras: ["podrol"] }, /site\.json extras: .*"podroll".*"rss".*, got .*podrol"/],
]) check(`${name} fails the build and names the key`, () => {
  writeFileSync(TMP_SITE, JSON.stringify(config));
  try {
    assert.throws(
      () => execFileSync(process.execPath, ["--input-type=module", "-e",
        'import { loadSiteConfig } from "./_11ty/siteConfig.js"; loadSiteConfig();'],
      { stdio: "pipe", env: { ...process.env, SITE_FIXTURE: TMP_SITE } }),
      message,
    );
  } finally {
    rmSync(TMP_SITE, { force: true });
  }
});

check("every dependency is used", () => {
  const { dependencies, devDependencies } = JSON.parse(readFileSync("package.json", "utf8"));
  const sources = execFileSync("git", ["ls-files", "-co", "--exclude-standard",
    "_11ty", "_data", "_includes", "content", "eleventy.config.js", "package.json"]).toString().trim().split("\n")
    .filter((path) => existsSync(path) && /\.(js|liquid|json)$/.test(path))
    .map((path) => readFileSync(path, "utf8")
      .replace(/\{%-? comment[\s\S]*?endcomment -?%\}/g, "")
      .replace(/^\s*(\/\/|"@?[\w/.-]+": "\d).*$/gm, ""))
    .join("\n");
  const unused = Object.keys({ ...dependencies, ...devDependencies }).filter((name) => !sources.includes(name));
  assert.deepEqual(unused, []);
});

check("a webmention.io outage neither fails the build nor prints the token", () => {
  // fetch() is stubbed before the module loads, so nothing leaves the machine.
  const script = `
    globalThis.fetch = async (url) => {
      const response = new Response("", { status: 503, statusText: "Service Unavailable" });
      return Object.defineProperty(response, "url", { value: String(url) });
    };
    const { default: load } = await import("./_data/webmentions.js");
    console.log("RESULT:" + JSON.stringify(await load({})));`;
  const env = { ...process.env, WEBMENTION_IO_TOKEN: "SECRET_TOKEN", SITE_FIXTURE: TMP_SITE };
  delete env.WEBMENTIONS_FIXTURE;
  writeFileSync(TMP_SITE, JSON.stringify({ url: "https://outage.example" }));
  try {
    const output = execFileSync("sh", ["-c", `"${process.execPath}" --input-type=module -e "$1" 2>&1`, "sh", script], { env }).toString();
    assert.match(output, /RESULT:\{"count":0,"mentions":\{\},"answers":\{\}\}/);
    assert.match(output, /Unable to fetch webmentions: .*503/);
    assert.ok(!output.includes("SECRET_TOKEN"), "the token was printed");
  } finally {
    rmSync(TMP_SITE, { force: true });
  }
});

console.log(`\n${total - failed}/${total} edge-case checks passed`);
process.exit(failed === 0 ? 0 : 1);
