// Builds the theme with posts an Indiekit client can really send and asserts
// on the result. Everything written into content/ is removed again.
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { existsSync, globSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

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

check("an invalid locale fails the build and names the key", () => {
  writeFileSync(TMP_SITE, JSON.stringify({ locale: "not a locale" }));
  try {
    assert.throws(
      () => execFileSync(process.execPath, ["--input-type=module", "-e",
        'import { loadSiteConfig } from "./_11ty/siteConfig.js"; loadSiteConfig();'],
      { stdio: "pipe", env: { ...process.env, SITE_FIXTURE: TMP_SITE } }),
      /site\.json locale:/,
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
    assert.match(output, /RESULT:\{"count":0,"mentions":\{\}\}/);
    assert.match(output, /Unable to fetch webmentions: .*503/);
    assert.ok(!output.includes("SECRET_TOKEN"), "the token was printed");
  } finally {
    rmSync(TMP_SITE, { force: true });
  }
});

console.log(`\n${total - failed}/${total} edge-case checks passed`);
process.exit(failed === 0 ? 0 : 1);
