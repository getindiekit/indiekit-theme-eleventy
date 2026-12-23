// Builds the theme with posts an Indiekit client can really send and asserts
// on the result. Everything written into content/ is removed again.
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";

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
  ],
}, (it) => {
  it("a webmention counts with or without the trailing slash", (read) => {
    assert.match(read("notes/edge-mentioned/index.html"), />2 Likes</);
    assert.match(read("notes/edge-mentioned/index.html"), />1 Comment</);
    assert.match(read("notes/index.html"), /title="2 likes"/);
  });
});

withBuild("tags", {
  posts: {
    "notes/edge-one-tag": post(`${DATE}\ncategory: Solo`),
    "notes/edge-comma-tags": post(`${DATE}\ncategory:\n  - edgeone, edgetwo, edgethree\n  - edgeone`),
  },
}, (it) => {
  it("tags separated by commas inside one category are separate tags", (read) => {
    const html = read("notes/edge-comma-tags/index.html");
    const links = [...html.matchAll(/p-category" href="([^"]+)">([^<]+)</g)].map(([, href, name]) => [href, name]);
    assert.deepEqual(links, [
      ["/tags/edgeone/", "edgeone"],
      ["/tags/edgetwo/", "edgetwo"],
      ["/tags/edgethree/", "edgethree"],
    ]);
    for (const [href] of links) {
      assert.equal(read(`${href.slice(1)}index.html`).match(/<li class="h-entry"/g)?.length, 1, `${href} lists the post once`);
    }
    assert.throws(() => read("tags/edgeone-edgetwo-edgethree/index.html"), /ENOENT/);
  });
  it("a category written as a plain string is one tag, not one per letter", (read) => {
    assert.ok(read("notes/edge-one-tag/index.html").includes('href="/tags/solo/">Solo</a>'));
    assert.ok(read("tags/solo/index.html").includes("/notes/edge-one-tag/"));
    assert.throws(() => read("tags/s/index.html"), /ENOENT/);
  });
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
