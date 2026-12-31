import { globSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { DateTime } from "luxon";
import { resolveDate } from "./_11ty/dateResolver.js";
import contentDirectoryData from "./content/content.11tydata.js";
import { htmlToText } from "./_11ty/htmlToText.js";
import { sitePages } from "./_11ty/sitePages.js";
import { isDemo, isHiddenSample } from "./_11ty/samplePosts.js";
import { loadSiteConfig } from "./_11ty/siteConfig.js";
import { LOOKS } from "./_11ty/looks.js";
import pluginSass from "./_11ty/sassPlugin.js";
import pluginSyntaxHighlight from "./_11ty/syntaxHighlightPlugin.js";
import pluginImage, { OG_CARD_TEMPLATE } from "./_11ty/imagePlugin.js";
import pluginImageAvatar from "./_11ty/imageAvatarPlugin.js";
import pluginWebmentions from "./_11ty/webmentionsPlugin.js";
import pluginStream from "./_11ty/streamPlugin.js";
import pluginWebc from "@11ty/eleventy-plugin-webc";
import { feedPlugin } from "@11ty/eleventy-plugin-rss";
import markdownItToc from "markdown-it-table-of-contents";
import { IdAttributePlugin } from "@11ty/eleventy";
import fontAwesomePlugin from "@11ty/font-awesome";

// site.json's url has no trailing slash; the feed plugin's `base` needs one.
const siteData = loadSiteConfig();
const feedBase = siteData.url.endsWith("/") ? siteData.url : `${siteData.url}/`;

// Gates every script-emitting block in the layouts.
const JS_ENABLED = true;

// Path of an installed package's browser script.
function resolveModule(name) {
  return fileURLToPath(import.meta.resolve(name));
}

// Per process, not "does the index exist": a dev server restarted after edits
// must re-index.
let pagefindIndexed = false;

export default function (eleventyConfig) {
	eleventyConfig.addGlobalData("env", { MOCK: process.env.MOCK });
  // The real output directory for this run. `dir.output` ignores a CLI
  // `--output=`; `directories.output` honours it.
  const outputDirOf = ({ dir, directories }) =>
    String(directories?.output || dir?.output || "_site").replace(/\/+$/, "");

  eleventyConfig.addGlobalData("JS_ENABLED", () => JS_ENABLED);

  // Build the Pagefind index with every build, not in a separate script: the
  // search component removes its fallback form before loading /pagefind/, so a
  // site without an index has an empty search page.
  eleventyConfig.on("eleventy.after", async (hookArgs) => {
    const { runMode } = hookArgs;
    const outputDir = outputDirOf(hookArgs);
    // Edits made while serving are not searchable until the server restarts.
    if ((runMode === "serve" || runMode === "watch") && pagefindIndexed) return;
    const { createIndex } = await import("pagefind");
    const { index } = await createIndex();
    await index.addDirectory({
      path: outputDir,
      // Post permalinks only, not the per-type listing pages above them.
      glob: `{${Object.keys(contentDirectoryData.TYPES).join(",")}}/*/**/*.html`,
    });
    await index.writeFiles({ outputPath: `${outputDir}/pagefind` });
    pagefindIndexed = true;
  });

  eleventyConfig.addPreprocessor("real-title", "*", (data) => {
    // Runs on raw front matter, before eleventyComputed gives titleless posts a
    // "<Type> · <date>" title for the Atom feed. Templates use this flag to keep
    // that label out of p-name, JSON Feed and JSON-LD. An untitled bookmark is
    // titled by its URL, which counts as real.
    data.title_isReal = Boolean(data.title) || Boolean(data.bookmarkOf);
  });

  // `category` as a list of single tags. A comma separates tags in Indiekit, but
  // a list pasted into its form is saved as one: `- one, two` is two tags. A
  // plain string would otherwise be iterated by letter.
  eleventyConfig.addPreprocessor("category-list", "*", (data) => {
    if (data.category === undefined || data.category === null) return;
    const names = [data.category].flat().flatMap((name) => String(name).split(","));
    data.category = [...new Set(names.map((name) => name.trim()).filter(Boolean))];
  });

  // The theme's own About and Now give way to the owner's.
  eleventyConfig.addPreprocessor("default-pages", "liquid", (data) => {
    if (data.defaultPage && !sitePages(siteData).defaults.has(`/${data.defaultPage}/`)) return false;
  });

  // Indiekit writes `draft: true` for a draft. It shows while serving, marked as
  // a draft, and is left out of a build.
  eleventyConfig.addPreprocessor("drafts", "*", (data) => {
    if (data.draft) {
      if (data.draft === "ignore") {
        return false;
      }
      // Titleless drafts are marked in _data/eleventyComputed.js instead.
      if (data.title) {
        data.title = `${data.title} (Draft)`;
      }
    }

    if (data.draft && process.env.ELEVENTY_RUN_MODE === "build") {
      return false;
    }
  });

  // One extra render per post, and nothing links to the cards while serving.
  if (process.env.ELEVENTY_RUN_MODE !== "build") {
    eleventyConfig.ignores.add(OG_CARD_TEMPLATE);
  }

  // A live site must render none of the sample posts. Delete
  // content/*/fixture-*.md, or set THEME_SAMPLE_POSTS=0 at build.
  for (const file of globSync("content/*/fixture-*.md")) {
    if (isHiddenSample(file)) eleventyConfig.ignores.add(file);
  }

  eleventyConfig.setLiquidOptions({
    // Without this, Liquid treats "" and 0 as true.
    jsTruthy: true,
    // Liquid only includes files below these. content/static/defer.js.liquid
    // needs is-land; never widen this to ".", which exposes the whole project.
    root: ["_includes", "content", "node_modules/@11ty/is-land"],
  });

  // The Sass plugin needs the two configured colours to derive the token
  // ramps; siteData already carries site.json merged with any env override.
  eleventyConfig.addPlugin(pluginSass, { theme: siteData.theme });
  eleventyConfig.addPlugin(pluginSyntaxHighlight);
  eleventyConfig.addPlugin(pluginImage);
  eleventyConfig.addPlugin(pluginImageAvatar);
  eleventyConfig.addPlugin(pluginWebmentions);
  // Registered for its bundler: base.liquid's `{% getBundle 'css' %}` is this
  // plugin's. There are no components.
  eleventyConfig.addPlugin(pluginWebc, { components: "_components/**/*.webc" });
  eleventyConfig.addPlugin(IdAttributePlugin);

  // `[[toc]]` in Markdown. The same slugify filter IdAttributePlugin uses for
  // heading ids, so the links resolve.
  eleventyConfig.amendLibrary("md", (mdLib) => {
    const slugify = eleventyConfig.getFilter("slugify");
    mdLib.use(markdownItToc, {
      includeLevel: [2, 3, 4],
      slugify: (str) => slugify(str),
      format: (heading) => heading,
      transformLink: (link) =>
        typeof link === "string" ? link.replace(/%60/g, "") : link,
    });
  });

  eleventyConfig.addPlugin(fontAwesomePlugin, {
    transform: false,
    shortcode: "icon",
    defaultAttributes: {
      class: "z-icon",
      width: "20",
      height: "20",
    },
  });

  eleventyConfig.addPlugin(feedPlugin, {
    type: "atom",
    outputPath: "/feed.xml",
    collection: { name: "post", limit: 20 },
    metadata: {
      language: siteData.locale,
      title: siteData.name,
      subtitle: siteData.description,
      base: feedBase,
      // Atom requires a non-empty author name. An empty one is invalid and a
      // missing one becomes the plugin's "Your Name", so fall back to the site.
      author: {
        name: (siteData.author && siteData.author.name) || siteData.name,
        email: (siteData.author && siteData.author.email) || "",
      },
    },
  });

  // Micropub `category` to a tag page. The tagList collection (permalinks) and
  // the `slug` filter (links) must share this function, or links would point at
  // pages that were never built.
  // Letters of any script are kept: an address of a-z only would be empty for
  // "Кино". NFC puts back the marks that are part of a letter, as in "ガ".
  const slug = (value) =>
    String(value)
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .normalize("NFC")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\p{M}]+/gu, "-")
      .replace(/^-+|-+$/g, "");

  eleventyConfig.addFilter("slug", slug);
  eleventyConfig.addPlugin(pluginStream, { slug });

  // Post dates for the sitemap's lastmod. The eleventy.after hook that writes it
  // cannot see template data, so the postTypes collection records them here.
  const postDates = new Map();

  // One group per post type, keyed by the first segment of its posts' URLs
  // (/notes/<slug>/ -> "notes"), so an index always sits above its own posts.
  eleventyConfig.addCollection("postTypes", (collectionApi) => {
    const groups = new Map();
    for (const item of collectionApi.getFilteredByTag("post")) {
      const segment = item.url.split("/").filter(Boolean)[0];
      if (!segment) continue;
      if (!groups.has(segment)) {
        groups.set(segment, { segment, postType: item.data.postType, posts: [] });
      }
      groups.get(segment).posts.push(item);
      if (item.date) postDates.set(item.url, item.date.toISOString());
    }
    // Newest first.
    for (const group of groups.values()) group.posts.reverse();
    return [...groups.values()].sort((a, b) => a.segment.localeCompare(b.segment));
  });

  eleventyConfig.addCollection("tagList", (collectionApi) => {
    const tags = new Map();
    for (const item of collectionApi.getFilteredByTag("post")) {
      for (const category of item.data.category || []) {
        const key = slug(category);
        if (!key) continue;
        if (!tags.has(key)) tags.set(key, { name: category, slug: key, posts: [] });
        tags.get(key).posts.push(item);
      }
    }
    // Newest first.
    for (const tag of tags.values()) tags.get(tag.slug).posts.reverse();
    return [...tags.values()].sort((a, b) => a.name.localeCompare(b.name));
  });

  // sitemap.xml, written from the finished output: a template cannot see the
  // pages that consume collections (homepage, archive, indexes, tags). lastmod is
  // set for posts only, where the date means something.
  eleventyConfig.on("eleventy.after", async (hookArgs) => {
    const { results, incremental } = hookArgs;
    // An incremental build's `results` holds only the rebuilt pages. Keep the last
    // full sitemap rather than write a partial one.
    if (incremental) {
      return;
    }

    const escapeXml = (value) =>
      value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&apos;");

    const base = siteData.url.replace(/\/$/, "");
    const urls = (results || [])
      .filter((result) => {
        if (!result.url || !result.outputPath?.endsWith(".html")) return false;
        // OG cards are not pages. robots.txt lets crawlers fetch them so that they
        // see the noindex.
        if (result.url.startsWith("/opengraph/")) return false;
        if (result.url === "/404.html") return false;
        return !/<meta name="robots" content="noindex/.test(result.content || "");
      })
      .map((result) => result.url)
      .sort();

    const body = urls
      .map((url) => {
        const lastmod = postDates.get(url);
        return [
          "\t<url>",
          `\t\t<loc>${escapeXml(new URL(base + url).href)}</loc>`,
          ...(lastmod ? [`\t\t<lastmod>${lastmod}</lastmod>`] : []),
          "\t</url>",
        ].join("\n");
      })
      .join("\n");

    await writeFile(
      `${outputDirOf(hookArgs)}/sitemap.xml`,
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
    );
  });

  // The fallback avatar in webmention-avatar.liquid.
  eleventyConfig.addPassthroughCopy("web/img");

  // The default social image and scripts, copied to the site root.
  eleventyConfig.addPassthroughCopy({ static: "/" });

  // Only the chosen look's fonts, and a preload for each one the configured font
  // lists still use.
  const { fonts } = siteData.theme;
  const lookFonts = LOOKS[siteData.theme.look].fonts;
  for (const { dir } of lookFonts) {
    eleventyConfig.addPassthroughCopy({ [`fonts/${dir}`]: `fonts/${dir}` });
  }
  eleventyConfig.addGlobalData("fontPreloads", () =>
    lookFonts
      .filter(({ family }) => `${fonts.heading},${fonts.body}`.includes(family))
      .map(({ dir, preload }) => `/fonts/${dir}/${preload}`));

  // Sample media, at the URL real uploads use.
  eleventyConfig.addPassthroughCopy({ [isDemo ? "demo/media" : "content/_fixtures"]: "/media" });
  // Uploads: Indiekit's file-system store writes content/media/<type>/.
  eleventyConfig.addPassthroughCopy({ "content/media": "/media" });

  // Browser components, copied to the site root. carouscroll shows posts with
  // several photos.
  eleventyConfig.addPassthroughCopy({
    [resolveModule("@zachleat/heading-anchors")]: "heading-anchors.js",
  });

  eleventyConfig.addPassthroughCopy({
    [resolveModule("@zachleat/carouscroll")]: "carouscroll.js",
  });

  eleventyConfig.addPassthroughCopy({
    [resolveModule("@zachleat/pagefind-search")]: "pagefind-search.js",
  });

  // One timezone for every date, never the build machine's, so a build is
  // reproducible anywhere. See https://github.com/11ty/eleventy/issues/3668.
  const TIME_ZONE = siteData.timezone || "utc";

  // addDateParsing and the filters below all go through resolveDate(), so a page
  // and the feeds agree on a post's instant. The filters need `this.page`: the
  // zone rule re-reads that page's front matter.
  eleventyConfig.addDateParsing(function (dateValue) {
    return resolveDate(dateValue, this.page.inputPath, TIME_ZONE);
  });

  // For `datetime` attributes. Liquid's own `date` filter prints the build
  // machine's local time.
  eleventyConfig.addLiquidFilter("isoInstant", function (dateValue) {
    const parsed = resolveDate(dateValue, this.page?.inputPath, TIME_ZONE);
    return parsed ? parsed.toUTC().toISO({ suppressMilliseconds: true }) : "";
  });

  // The same instant as text, in the site's timezone and language.
  eleventyConfig.addLiquidFilter("humanDate", function (dateValue) {
    const parsed = resolveDate(dateValue, this.page?.inputPath, TIME_ZONE);
    return parsed ? parsed.setZone(TIME_ZONE).setLocale(siteData.locale).toFormat("d MMMM yyyy") : "";
  });

  // Also the heading of each group of RSVP webmentions.
  const RSVP_LABELS = { yes: "Going", no: "Not going", maybe: "Might go", interested: "Interested" };
  eleventyConfig.addLiquidFilter("rsvpLabel", (value) => RSVP_LABELS[value] || "RSVP");

  // The computed JSON-LD object as text for a <script>. "<" becomes \u003c
  // because an HTML parser ends the script at any "</script>", even in a string.
  // articleBody is for Article types only; ImageObject has `caption`.
  eleventyConfig.addFilter("jsonLdScript", (ld, content) => {
    if (!ld) {
      return "";
    }
    const isArticleLike = ld["@type"] === "Article" || ld["@type"] === "SocialMediaPosting";
    const body = htmlToText(String(content || "")
      // The table of contents is navigation, not body text.
      .replace(/<div class="table-of-contents">[\s\S]*?<\/div>/g, " "));
    const full = isArticleLike && body ? { ...ld, articleBody: body } : ld;
    return JSON.stringify(full).replace(/</g, "\\u003c");
  });

  // Short, for the fixed column in listing rows. The year appears only when it
  // is not the current one in the site's timezone.
  eleventyConfig.addLiquidFilter("listingDate", function (dateValue) {
    const parsed = resolveDate(dateValue, this.page?.inputPath, TIME_ZONE);
    if (!parsed) {
      return "";
    }
    const inZone = parsed.setZone(TIME_ZONE).setLocale(siteData.locale);
    const currentYear = DateTime.now().setZone(TIME_ZONE).year;
    return inZone.toFormat(inZone.year === currentYear ? "d MMM" : "d MMM yyyy");
  });

  // The time of day, for looks that print the day once above its posts. Empty at
  // midnight: that is a date written without a time.
  eleventyConfig.addLiquidFilter("postTime", function (dateValue) {
    const inZone = resolveDate(dateValue, this.page?.inputPath, TIME_ZONE)?.setZone(TIME_ZONE).setLocale(siteData.locale);
    return !inZone || inZone.hour + inZone.minute === 0 ? "" : inZone.toLocaleString(DateTime.TIME_SIMPLE);
  });

  return {
    dir: {
      input: "content",
      output: "_site",
      includes: "../_includes",
      data: "../_data",
    },
    // Post bodies come from a Micropub client: they are text, never template code.
    markdownTemplateEngine: false,
    htmlTemplateEngine: "liquid",
  };
}
