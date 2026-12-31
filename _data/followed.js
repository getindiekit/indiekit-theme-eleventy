// What the owner follows with the plugins named in site.json's `extras`: by page,
// the newest items and the list of sources. Read from the two open formats those
// plugins publish, JSON Feed and OPML.
import { htmlToText } from "../_11ty/htmlToText.js";
import { read, readable, webUrl } from "../_11ty/indiekitData.js";
import { loadSiteConfig } from "../_11ty/siteConfig.js";
import { EXTRA_PAGES, sitePages } from "../_11ty/sitePages.js";

const site = loadSiteConfig();

// OPML nests sources under their categories.
const outlines = (node, category = "") => (node.children ?? []).flatMap((child) => {
	const { text, htmlUrl, xmlUrl } = child.attributes ?? {};
	return xmlUrl
		? [{ category, title: text || xmlUrl, url: webUrl(htmlUrl), feed: webUrl(xmlUrl) }]
		: outlines(child, child.name === "outline" ? text : category);
});

// "48 min", "1 h 12 min"
const lengthOf = (seconds) => {
	const minutes = Math.max(1, Math.round(seconds / 60));
	const [hours, rest] = [Math.floor(minutes / 60), minutes % 60];
	return [hours && `${hours} h`, (rest || !hours) && `${rest} min`].filter(Boolean).join(" ");
};

async function followed(api) {
	const [feed, opml] = await Promise.all([read(`${api}/feed.json?limit=40`, "json"), read(`${api}/subscriptions.opml`, "parsed-xml")]);
	const sources = outlines(opml).sort((a, b) => a.title.localeCompare(b.title));
	const items = (feed.items ?? [])
		.map((item) => ({
			title: item.title,
			url: webUrl(item.url),
			source: item.authors?.[0]?.name,
			// Without a summary, plugins repeat the title: JSON Feed asks for some content.
			summary: item.content_html ? htmlToText(item.content_html) : item.content_text === item.title ? "" : item.content_text,
			image: webUrl(item.image),
			length: item.attachments?.[0]?.duration_in_seconds > 0 ? lengthOf(item.attachments[0].duration_in_seconds) : undefined,
			audio: webUrl(item.attachments?.find(({ mime_type }) => mime_type?.startsWith("audio/"))?.url),
			// The date filters take a Date for a local time, and text with a zone for what it says.
			published: item.date_published,
			date: new Date(item.date_published),
		}))
		// Some feeds announce posts ahead of their date; an invalid date fails this too.
		.filter(({ date }) => date <= Date.now());
	return {
		items: await Promise.all(items.map(async (item) => ({ ...item, image: item.image && (await readable(item.image)) }))),
		count: sources.length,
		groups: [...Map.groupBy(sources, ({ category }) => category)]
			.map(([category, sources]) => ({ category, sources }))
			.sort((a, b) => a.category.localeCompare(b.category)),
	};
}

export default async function () {
	const { defaults } = sitePages(site);
	const pages = site.extras.map((name) => EXTRA_PAGES[name]).filter(({ slug, api }) => api && defaults.has(`/${slug}/`));
	return Object.fromEntries(await Promise.all(pages.map(async ({ slug, api }) => [slug, await followed(api)])));
}
