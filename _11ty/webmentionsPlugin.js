import { DateTime } from "luxon";

import webmentionBlockList from "../_data/webmentionsBlockList.json" with { type: "json" };
import { loadSiteConfig } from "./siteConfig.js";

const siteData = loadSiteConfig();
import getBaseUrl from "../_includes/getBaseUrl.js";
import getHostname from "../_includes/getHostname.js";

const isBlocked = (entry, blockList) => blockList.some((blocked) => `${entry.url}`.includes(blocked));

/** The newest replies to any page, for the sidebar. */
export function latestReplies(webmentions, limit, blockList = webmentionBlockList) {
	const received = (entry) => entry.published || entry["wm-received"] || "";
	return Object.values(webmentions?.mentions || {})
		.flat()
		.filter((entry) => entry["wm-property"] === "in-reply-to" && entry.content?.text && !isBlocked(entry, blockList))
		.sort((a, b) => received(b).localeCompare(received(a)))
		.slice(0, limit);
}

const KINDS = {
	"in-reply-to": { verb: "replied to", icon: "fas:reply", own: true },
	"mention-of": { verb: "mentioned", icon: "fas:quote-left", own: true },
	"like-of": { verb: "liked", icon: "far:heart" },
	"repost-of": { verb: "reposted", icon: "fas:retweet" },
	"bookmark-of": { verb: "bookmarked", icon: "far:bookmark" },
	"rsvp": { verb: "answered the invitation to", icon: "far:calendar-check" },
};

/**
 * Responses to the whole site, newest first. A reply is an entry of its own;
 * likes and the like of one post on one day are one entry, with everyone in it.
 */
export function interactions(webmentions, limit, { zone, blockList = webmentionBlockList }) {
	const received = (entry) => entry.published || entry["wm-received"] || "";
	const entries = new Map();
	const all = Object.values(webmentions?.mentions || {}).flat()
		.filter((entry) => KINDS[entry["wm-property"]] && !isBlocked(entry, blockList) && DateTime.fromISO(received(entry)).isValid)
		.sort((a, b) => received(b).localeCompare(received(a)));
	for (const entry of all) {
		const kind = KINDS[entry["wm-property"]];
		const target = getBaseUrl(entry["wm-target"]);
		const day = DateTime.fromISO(received(entry), { zone }).toISODate();
		const key = kind.own ? entry["wm-id"] : [day, entry["wm-property"], target].join(" ");
		if (!entries.has(key)) entries.set(key, { ...kind, type: entry["wm-property"], target, date: new Date(received(entry)), people: [], first: entry });
		entries.get(key).people.push(entry);
	}
	return [...entries.values()].slice(0, limit);
}

export default function(eleventyConfig) {
	eleventyConfig.addLiquidFilter("interactions", (webmentions, limit) => interactions(webmentions, limit, { zone: siteData.timezone || "utc" }));

	// What a response is about: the post's title, or its first words.
	eleventyConfig.addLiquidFilter("postAt", (posts, url) => (posts || []).find((post) => getBaseUrl(siteData.url + post.url) === url));

	// The owner's own replies to a response, wherever it came from.
	eleventyConfig.addLiquidFilter("answersTo", (posts, url) =>
		url ? (posts || []).filter((post) => getBaseUrl(String(post.data.inReplyTo ?? "")) === getBaseUrl(url)) : []);

	// The source registers htmlEntities/hostnameFromUrl/readableDateFromISO in
	// its main eleventy.config.js (using the `html-entities` and `memoize` npm
	// packages), not alongside the webmention templates. Neither package is a
	// dependency of this theme, so these are native equivalents scoped to the
	// webmention templates that need them — not stubs, real implementations.
	eleventyConfig.addLiquidFilter('htmlEntities', str => {
		return String(str).replace(/[&<>"']/g, char => ({
			"&": "&amp;",
			"<": "&lt;",
			">": "&gt;",
			'"': "&quot;",
			"'": "&#39;",
		}[char]));
	});

	// Used both on our own site.json url (webmentionlist.liquid's webmention.io
	// form action) and on remote, untrusted `webmention.url`/`wm-target`
	// values — a malformed remote URL must not crash the build, so this
	// deliberately returns "" instead of the source's throwing `new
	// URL(url).hostname`.
	eleventyConfig.addLiquidFilter('hostnameFromUrl', url => {
		return getHostname(url);
	});

	eleventyConfig.addLiquidFilter('readableDateFromISO', (dateStr, formatStr = "dd LLL yyyy 'at' hh:mma") => {
		return DateTime.fromISO(dateStr, { locale: siteData.locale }).toFormat(formatStr);
	});

	// Source registers this in its main eleventy.config.js, not here — ported
	// alongside the other webmention-only filters since nothing else uses it.
	// Without registering it at all, `| truncate` in webmention.liquid silently
	// resolves to LiquidJS's own built-in `truncate` (default length 50), which
	// clips comment bodies mid-word with no visual indicator.
	// `showBadge` opts out of the "Truncated" pill. The badge is a WEBMENTION
	// affordance — it tells a reader a visitor's comment was clipped, in a
	// context where the full text lives elsewhere. A post listing reuses this
	// filter to build its excerpts, and there the badge reads as noise: every
	// note longer than 70 characters grew a "Truncated" label mid-row, and
	// (before p-name was corrected) that label was literally inside the post's
	// machine-readable name. Listings pass false; comments keep the default.
	eleventyConfig.addLiquidFilter('truncate', (str, len = 280, showBadge = true) => { // tweet sized default
		if (str.length <= len) {
			return str;
		}
		const suffix = showBadge ? `… <span class="tag-inline">Truncated</span>` : "…";
		// The input is already HTML: a cut must not leave half an entity behind.
		return str.slice(0, len).replace(/&[#\w]*$/, "") + suffix;
	});

	// Source hardcodes its own domain here; use this theme's own site.json url
	// instead, since the theme is shared and must stay neutral.
	eleventyConfig.addLiquidFilter('localUrl', absoluteUrl => {
		return absoluteUrl.replace(siteData.url, "");
	});

	eleventyConfig.addLiquidFilter('latestReplies', (webmentions, limit) => latestReplies(webmentions, limit));

	eleventyConfig.addFilter('webmentionIsType', (webmention, type) => {
		return type === webmention['wm-property'];
	});

	eleventyConfig.addFilter('webmentionsForUrl', (webmentions, url, allowedTypes) => {
		if( !allowedTypes ) {
			// all types
			allowedTypes = ['mention-of', 'in-reply-to', 'like-of', 'repost-of', 'bookmark-of', 'rsvp'];
		} else {
			allowedTypes = allowedTypes.split(",");
		}

		url = getBaseUrl(url || "");
		if(!url || !webmentions.mentions || !webmentions.mentions[url]) {
			return [];
		}

		let knownUrls = {};
		return webmentions.mentions[url]
			.filter(entry => {
				if(!allowedTypes.includes(entry['wm-property'])) {
					return false;
				}

				if(isBlocked(entry, webmentionBlockList)) {
					return false;
				}
				if(getBaseUrl(entry['wm-target']) !== url) {
					return false;
				}
				// no dupes
				if(entry.url) {
					if(knownUrls[entry.url]) {
						return false;
					}
					knownUrls[entry.url] = true;
				}
				return true;
			}).sort((a, b) => {
				// Show oldest entries first
				// Deliberate divergence from source: source reads `a['wm-received']`
				// here too (a faithfully-ported bug), which effectively ignores `b`'s
				// wm-received value in the fallback. Fixed to read `b`'s own field —
				// do not "restore" this to match source.
				let adate = a.published || a['wm-received'];
				let bdate = b.published || b['wm-received'];
				if(bdate < adate) {
					return 1;
				} else if(bdate > adate) {
					return -1;
				}
				return 0;
			});
	});
};
