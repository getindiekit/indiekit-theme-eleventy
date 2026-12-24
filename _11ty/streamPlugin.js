import { DateTime } from "luxon";
import { loadSiteConfig } from "./siteConfig.js";
import contentDirectoryData from "../content/content.11tydata.js";

const siteData = loadSiteConfig();
const defaults = { zone: siteData.timezone || "utc", locale: siteData.locale };

// Everything the sidebar and the stream show is worked out from collections.post
// by filters. A layout may read that collection; reading one of its own would
// make every post page depend on a collection built from post pages.

const SEGMENTS = Object.fromEntries(Object.entries(contentDirectoryData.TYPES).map(([segment, type]) => [type, segment]));

const TYPES = {
	article: { label: "Article", icon: "far:file-lines" },
	audio: { label: "Audio", icon: "fas:microphone", plural: "Audio" },
	bookmark: { label: "Bookmark", icon: "far:bookmark" },
	event: { label: "Event", icon: "far:calendar" },
	jam: { label: "Jam", icon: "fas:music" },
	like: { label: "Like", icon: "far:heart" },
	note: { label: "Note", icon: "far:comment" },
	photo: { label: "Photo", icon: "far:image" },
	reply: { label: "Reply", icon: "fas:reply", plural: "Replies" },
	repost: { label: "Repost", icon: "fas:retweet" },
	rsvp: { label: "RSVP", icon: "far:calendar-check" },
	video: { label: "Video", icon: "fas:video" },
};
const typeInfo = (type) => TYPES[type] || TYPES.note;

const inZone = (date, { zone, locale }) => DateTime.fromJSDate(date, { zone }).setLocale(locale);

/** Posts, already in order, as a list of days in the site's time zone. */
export function groupByDay(posts, options = defaults) {
	const days = new Map();
	for (const post of posts || []) {
		const date = inZone(post.date, options);
		const iso = date.toISODate();
		if (!days.has(iso)) {
			days.set(iso, { iso, day: date.toFormat("d"), weekday: date.toFormat("cccc"), month: date.toFormat("LLLL"), year: date.toFormat("yyyy"), posts: [] });
		}
		days.get(iso).posts.push(post);
	}
	return [...days.values()];
}

export function groupByYear(posts, options = defaults) {
	const years = new Map();
	for (const post of posts || []) {
		const { year } = inZone(post.date, options);
		if (!years.has(year)) years.set(year, { year, posts: [] });
		years.get(year).posts.push(post);
	}
	return [...years.values()];
}

/** The most used post types, and posts per month for the last twelve months. */
export function postActivity(posts, { now = new Date(), ...options } = defaults) {
	const thisMonth = inZone(now, options).startOf("month");
	const months = Array.from({ length: 12 }, (_, i) => {
		const month = thisMonth.minus({ months: 11 - i });
		return { key: month.toFormat("yyyy-LL"), initial: month.toFormat("LLLLL"), name: month.toFormat("LLLL yyyy"), count: 0 };
	});
	const byKey = new Map(months.map((month) => [month.key, month]));
	const types = new Map();
	for (const { date, data } of posts || []) {
		const month = byKey.get(inZone(date, options).toFormat("yyyy-LL"));
		if (month) month.count++;
		types.set(data.postType, (types.get(data.postType) || 0) + 1);
	}
	const most = Math.max(1, ...months.map((month) => month.count));
	return {
		total: posts?.length || 0,
		recent: months.reduce((sum, month) => sum + month.count, 0),
		months: months.map((month) => ({ ...month, percent: Math.round((month.count / most) * 100) })),
		types: [...types]
			.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
			.slice(0, 6)
			.map(([type, count]) => ({ type, count, segment: SEGMENTS[type], label: typeInfo(type).plural || `${typeInfo(type).label}s`, icon: typeInfo(type).icon })),
	};
}

/** The newest post of each type named in a comma-separated list, newest first. */
export function latestPerType(posts, types) {
	const wanted = new Set(types.split(","));
	const latest = [];
	for (const post of (posts || []).toReversed()) {
		if (wanted.delete(post.data.postType)) latest.push(post);
	}
	return latest;
}

/** The tags used most in the last `days` days. */
export function topTags(posts, limit, days, { slug, now = new Date() }) {
	const since = now.getTime() - days * 864e5;
	const tags = new Map();
	for (const post of posts || []) {
		if (post.date.getTime() < since) continue;
		for (const name of post.data.category || []) {
			const key = slug(name);
			if (!key) continue;
			if (!tags.has(key)) tags.set(key, { name, slug: key, count: 0 });
			tags.get(key).count++;
		}
	}
	return [...tags.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, limit);
}

const SITES = {
	"bsky.app": ["Bluesky", "fab:bluesky"],
	"codeberg.org": ["Codeberg", "fas:code-branch"],
	"facebook.com": ["Facebook", "fab:facebook"],
	"flickr.com": ["Flickr", "fab:flickr"],
	"github.com": ["GitHub", "fab:github"],
	"gitlab.com": ["GitLab", "fab:gitlab"],
	"instagram.com": ["Instagram", "fab:instagram"],
	"last.fm": ["Last.fm", "fab:lastfm"],
	"linkedin.com": ["LinkedIn", "fab:linkedin"],
	"mastodon.social": ["Mastodon", "fab:mastodon"],
	"medium.com": ["Medium", "fab:medium"],
	"reddit.com": ["Reddit", "fab:reddit"],
	"threads.net": ["Threads", "fab:threads"],
	"tiktok.com": ["TikTok", "fab:tiktok"],
	"twitch.tv": ["Twitch", "fab:twitch"],
	"twitter.com": ["X", "fab:x-twitter"],
	"vimeo.com": ["Vimeo", "fab:vimeo"],
	"x.com": ["X", "fab:x-twitter"],
	"youtube.com": ["YouTube", "fab:youtube"],
};

/** A profile or a syndicated copy: a name for the site, and its icon. */
export function profileLink(url) {
	if (!URL.canParse(url)) return { url, label: url, icon: "fas:link" };
	const { hostname, pathname } = new URL(url);
	const host = hostname.replace(/^www\./, "");
	const [label, icon] = SITES[host] || [host, pathname.startsWith("/@") ? "fab:mastodon" : "fas:link"];
	return { url, label, icon };
}

/** An event's place: plain text, or the address Indiekit's form writes, any part of which may be missing. */
export function placeName(location) {
	if (!location || typeof location !== "object") return location || "";
	return [location.name, location.locality, location.countryName].filter(Boolean).slice(0, 2).join(", ");
}

export default function (eleventyConfig, { slug }) {
	eleventyConfig.addLiquidFilter("groupByDay", (posts) => groupByDay(posts));
	eleventyConfig.addLiquidFilter("groupByYear", (posts) => groupByYear(posts));
	// The layout asks on every page for the same list.
	const activity = new WeakMap();
	eleventyConfig.addLiquidFilter("postActivity", (posts) => {
		if (!posts) return postActivity([]);
		if (!activity.has(posts)) activity.set(posts, postActivity(posts));
		return activity.get(posts);
	});
	eleventyConfig.addLiquidFilter("latestPerType", latestPerType);
	eleventyConfig.addLiquidFilter("topTags", (posts, limit, days) => topTags(posts, limit, days, { slug }));
	eleventyConfig.addLiquidFilter("placeName", placeName);
	eleventyConfig.addLiquidFilter("profileLink", profileLink);
	eleventyConfig.addLiquidFilter("typeLabel", (type) => typeInfo(type).label);
	eleventyConfig.addLiquidFilter("typeIcon", (type) => typeInfo(type).icon);
	eleventyConfig.addLiquidFilter("typeSegment", (type) => SEGMENTS[type]);
	// "example.com/notes/42" for a link that has no name of its own.
	eleventyConfig.addLiquidFilter("prettyUrl", (url) => String(url ?? "").replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""));
	// Part of an ISO date that carries its own offset (an event's start).
	eleventyConfig.addLiquidFilter("isoPart", (iso, format) =>
		iso ? DateTime.fromISO(iso, { setZone: true }).setLocale(defaults.locale).toFormat(format) : "");
}
