// What the owner follows with the plugins named in site.json's `extras`: by page,
// the newest items and the list of sources. Read from the two open formats those
// plugins publish, JSON Feed and OPML.
import Fetch from "@11ty/eleventy-fetch";
import { htmlToText } from "../_11ty/htmlToText.js";
import { loadSiteConfig } from "../_11ty/siteConfig.js";
import { EXTRA_PAGES, sitePages } from "../_11ty/sitePages.js";

const site = loadSiteConfig();
// INDIEKIT_DATA_URL: Indiekit's address as the build sees it, when it is not the public one.
const base = process.env.INDIEKIT_DATA_URL || site.indiekit || site.url;

// With a duration, a failed fetch falls back to the last copy; "1s" still asks every build.
async function read(path, type, retry = true) {
	try {
		return await Fetch(`${base}/${path}`, { type, duration: "1s", fetchOptions: { signal: AbortSignal.timeout(30_000) } });
	} catch (error) {
		// Connections can time out while Eleventy is busy starting up.
		if (retry) return read(path, type, false);
		console.warn(`[extras] ${error.message}`);
		return {};
	}
}

// Feeds are other people's: only a web address may become a link.
const webUrl = (url) => (/^https?:\/\//i.test(url ?? "") ? url : undefined);

// OPML nests sources under their categories.
const outlines = (node, category = "") => (node.children ?? []).flatMap((child) => {
	const { text, htmlUrl, xmlUrl } = child.attributes ?? {};
	return xmlUrl
		? [{ category, title: text || xmlUrl, url: webUrl(htmlUrl), feed: webUrl(xmlUrl) }]
		: outlines(child, child.name === "outline" ? text : category);
});

async function followed(api) {
	const [feed, opml] = await Promise.all([read(`${api}/feed.json?limit=40`, "json"), read(`${api}/subscriptions.opml`, "parsed-xml")]);
	const sources = outlines(opml).sort((a, b) => a.title.localeCompare(b.title));
	return {
		items: (feed.items ?? [])
			.map((item) => ({
				title: item.title,
				url: webUrl(item.url),
				source: item.authors?.[0]?.name,
				// Without a summary, plugins repeat the title: JSON Feed asks for some content.
				summary: item.content_html ? htmlToText(item.content_html) : item.content_text === item.title ? "" : item.content_text,
				audio: webUrl(item.attachments?.find(({ mime_type }) => mime_type?.startsWith("audio/"))?.url),
				// The date filters take a Date for a local time, and text with a zone for what it says.
				published: item.date_published,
				date: new Date(item.date_published),
			}))
			// Some feeds announce posts ahead of their date; an invalid date fails this too.
			.filter(({ date }) => date <= Date.now()),
		count: sources.length,
		groups: [...Map.groupBy(sources, ({ category }) => category)]
			.map(([category, sources]) => ({ category, sources }))
			.sort((a, b) => a.category.localeCompare(b.category)),
	};
}

export default async function () {
	const { defaults } = sitePages(site);
	const pages = site.extras.map((name) => EXTRA_PAGES[name]).filter(({ slug }) => defaults.has(`/${slug}/`));
	return Object.fromEntries(await Promise.all(pages.map(async ({ slug, api }) => [slug, await followed(api)])));
}
