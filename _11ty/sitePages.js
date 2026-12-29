// The pages of the site: the ones the owner wrote in Indiekit
// (content/pages/<slug>.md), and the theme's defaults for the ones they have not.
// The owner's page always replaces the default at the same address.
import { globSync, readFileSync } from "node:fs";
import { basename } from "node:path";
import { isHiddenSample } from "./samplePosts.js";
import contentDirectoryData from "../content/content.11tydata.js";

// In menu order. Each has a template of the same name, content/<slug>.liquid.
export const DEFAULT_PAGES = { about: "About", now: "Now" };

// Pages for optional Indiekit plugins, built when site.json's `extras` names them:
// the page and, for those that follow other sites, where the plugin publishes what
// is on it (_data/followed.js).
export const EXTRA_PAGES = {
	blogroll: { slug: "blogroll", title: "Blogroll", api: "blogrollapi" },
	cv: { slug: "resume", title: "CV" },
	conversations: { slug: "interactions", title: "Interactions" },
	funkwhale: { slug: "listening", title: "Listening" },
	github: { slug: "code", title: "Code" },
	lastfm: { slug: "listening", title: "Listening" },
	podroll: { slug: "podroll", title: "Podroll", api: "podrollapi" },
	rss: { slug: "news", title: "News", api: "rssapi" },
	youtube: { slug: "channel", title: "YouTube" },
};

// Without a page: what they add is under each post (webmentionlist.liquid).
export const POST_EXTRAS = ["comments"];

const POST_DIRS = Object.keys(contentDirectoryData.TYPES).join(",");

const frontMatter = (file) => /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(file, "utf8"))?.[1] ?? "";
const isDraft = (head) => /^draft:[ \t]*(?!false\b)\S/m.test(head);

// Indiekit quotes a title only when YAML needs it.
const titleOf = (head) => /^title:[ \t]*(.+?)[ \t]*$/m.exec(head)?.[1].replace(/^(['"])(.*)\1$/, "$2");

// Same rule as eleventy.config.js: drafts are built only while serving.
const isBuilt = (draft) => !draft || process.env.ELEVENTY_RUN_MODE !== "build";

const hasPosts = () =>
	globSync(`content/{${POST_DIRS}}/*.md`).some((file) => !isHiddenSample(file) && isBuilt(isDraft(frontMatter(file))));

export function sitePages(site) {
	const written = new Map();
	for (const file of globSync("content/pages/*.md").sort()) {
		if (isHiddenSample(file)) continue;
		const head = frontMatter(file);
		const slug = /^permalink:[ \t]*\/(.+)\/[ \t]*$/m.exec(head)?.[1] ?? basename(file, ".md");
		const draft = isDraft(head);
		written.set(`/${slug}/`, { url: `/${slug}/`, title: titleOf(head) || slug, draft, built: isBuilt(draft), file });
	}

	const defaults = new Map();
	const pages = [
		...site.defaultPages.map((slug) => ({ slug, title: DEFAULT_PAGES[slug] })),
		...site.extras.map((name) => EXTRA_PAGES[name]),
	];
	for (const { slug, title } of pages) {
		const url = `/${slug}/`;
		if (written.get(url)?.built) continue;
		// A Now page is made of recent posts: without any there is nothing to say.
		if (slug === "now" && !hasPosts()) continue;
		defaults.set(url, { url, title, built: true });
	}
	return { written, defaults };
}
