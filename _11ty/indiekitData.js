// Reads what optional plugins publish on Indiekit, for the pages in EXTRA_PAGES.
import Fetch from "@11ty/eleventy-fetch";
import { loadSiteConfig } from "./siteConfig.js";

const site = loadSiteConfig();
// INDIEKIT_DATA_URL: Indiekit's address as the build sees it, when it is not the public one.
const base = process.env.INDIEKIT_DATA_URL || site.indiekit || site.url;

// With a duration, a failed fetch falls back to the last copy; "1s" still asks every build.
export async function read(path, type, retry = true) {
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
