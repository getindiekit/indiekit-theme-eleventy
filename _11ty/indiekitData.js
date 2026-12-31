// Reads what optional plugins publish on Indiekit, for the pages in EXTRA_PAGES.
import { readFileSync } from "node:fs";
import Fetch from "@11ty/eleventy-fetch";
import { loadSiteConfig } from "./siteConfig.js";
import { EXTRA_PAGES } from "./sitePages.js";

const site = loadSiteConfig();
// INDIEKIT_DATA_URL: Indiekit's address as the build sees it, when it is not the public one.
const base = process.env.INDIEKIT_DATA_URL || site.indiekit || site.url;

// Whether a request got no answer, for the pages that have nothing to show
// (setupHelp.js). A refusal is an answer: a plugin gives one before its settings.
export const connection = { failed: false };

const get = (path, type) => Fetch(`${base}/${path}`, { type, duration: "1s", fetchOptions: { signal: AbortSignal.timeout(30_000) } });

// For the demo: what to ask each plugin to know whether it has anything yet.
const FIRST = {
	blogroll: "blogrollapi/feed.json",
	cv: "cv/data.json",
	funkwhale: "funkwhale/api/listenings",
	github: "github/api/repos",
	lastfm: "lastfm/api/scrobbles",
	podroll: "podrollapi/feed.json",
	rss: "rssapi/feed.json",
	youtube: "youtube/api/videos",
};
const hasData = async (name) => {
	try {
		return Object.values(await get(FIRST[name], "json")).some((value) => Array.isArray(value) && value.length > 0);
	} catch {
		// Not installed, not set up, or no Indiekit at all
		return false;
	}
};

// Pages of the demo that show what a plugin has. The sample data is for the
// others: real and sample data are never on the same page.
export const ownData = new Set();
const checks = new Map();
const isOwnData = (path) => {
	if (!process.env.INDIEKIT_DATA_URL) return false;
	const root = path.split("/")[0];
	const { slug } = EXTRA_PAGES[Object.keys(FIRST).find((name) => FIRST[name].startsWith(`${root}/`))] ?? {};
	if (!slug) return false;
	if (!checks.has(slug)) {
		const names = Object.keys(FIRST).filter((name) => EXTRA_PAGES[name].slug === slug);
		checks.set(slug, Promise.all(names.map(hasData)).then((found) => {
			if (!found.includes(true)) return false;
			ownData.add(slug);
			return true;
		}));
	}
	return checks.get(slug);
};

// With a duration, a failed fetch falls back to the last copy; "1s" still asks every build.
export async function read(path, type, retry = true) {
	// EXTRAS_FIXTURE: a directory with the answers of the plugins, for the demo. As a
	// data: address it goes through the same parser. A missing file fails the build.
	// With INDIEKIT_DATA_URL too, a plugin that has something of its own goes first.
	if (process.env.EXTRAS_FIXTURE && !(await isOwnData(path))) {
		const [name] = path.split("?");
		const file = `${process.env.EXTRAS_FIXTURE}/${/\.\w+$/.test(name) ? name : `${name}.json`}`;
		return Fetch(`data:,${encodeURIComponent(readFileSync(file, "utf8"))}`, { type, dryRun: true });
	}
	try {
		return await get(path, type);
	} catch (error) {
		// Connections can time out while Eleventy is busy starting up.
		if (retry) return read(path, type, false);
		console.warn(`[extras] ${error.message}`);
		// 502 to 504 come from what is in front of Indiekit.
		const status = error.cause?.status;
		if (!status || (status >= 502 && status <= 504)) connection.failed = true;
		return {};
	}
}

// Feeds are other people's: only a web address may become a link.
export const webUrl = (url) => (/^https?:\/\//i.test(url ?? "") ? url : undefined);

// The build copies a picture it can read to the site. One it cannot is left out:
// its address on the page would send every visitor there.
export const readable = async (url) => {
	try {
		await Fetch(url, { type: "buffer", duration: "1d", fetchOptions: { signal: AbortSignal.timeout(30_000) } });
		return url;
	} catch {
		return;
	}
};
