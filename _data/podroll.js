// The podcasts followed with @rmdes/indiekit-endpoint-podroll and their newest
// episodes, read from the two open formats it publishes: JSON Feed and OPML.
import Fetch from "@11ty/eleventy-fetch";
import { loadSiteConfig } from "../_11ty/siteConfig.js";
import { sitePages } from "../_11ty/sitePages.js";

const site = loadSiteConfig();
// INDIEKIT_DATA_URL: Indiekit's address as the build sees it, when it is not the public one.
const base = process.env.INDIEKIT_DATA_URL || site.indiekit || site.url;

// With a duration, a failed fetch falls back to the last copy; "1s" still asks every build.
async function read(path, type, retry = true) {
	try {
		return await Fetch(`${base}/podrollapi/${path}`, { type, duration: "1s", fetchOptions: { signal: AbortSignal.timeout(30_000) } });
	} catch (error) {
		// Connections can time out while Eleventy is busy starting up.
		if (retry) return read(path, type, false);
		console.warn(`[podroll] ${error.message}`);
		return {};
	}
}

// Feeds are other people's: only a web address may become a link.
const webUrl = (url) => (/^https?:\/\//i.test(url ?? "") ? url : undefined);

// OPML nests podcasts under their categories.
const outlines = (node) => (node.children ?? []).flatMap((child) => [...(child.attributes?.xmlUrl ? [child.attributes] : []), ...outlines(child)]);

export default async function () {
	if (!sitePages(site).defaults.has("/podroll/")) return {};

	const [feed, opml] = await Promise.all([read("feed.json?limit=40", "json"), read("subscriptions.opml", "parsed-xml")]);
	return {
		episodes: (feed.items ?? [])
			.map((item) => ({
				title: item.title,
				url: webUrl(item.url),
				podcast: item.authors?.[0]?.name,
				summary: item.content_html,
				audio: webUrl(item.attachments?.find(({ mime_type }) => mime_type?.startsWith("audio/"))?.url),
				// The date filters take a Date for a local time, and text with a zone for what it says.
				published: item.date_published,
				date: new Date(item.date_published),
			}))
			.filter(({ date }) => !Number.isNaN(date.valueOf())),
		podcasts: outlines(opml)
			.map(({ text, htmlUrl, xmlUrl }) => ({ title: text || xmlUrl, url: webUrl(htmlUrl), feed: webUrl(xmlUrl) }))
			.sort((a, b) => a.title.localeCompare(b.title)),
	};
}
