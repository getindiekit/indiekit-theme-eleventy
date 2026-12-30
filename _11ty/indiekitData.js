// Reads what optional plugins publish on Indiekit, for the pages in EXTRA_PAGES.
import { readFileSync } from "node:fs";
import Fetch from "@11ty/eleventy-fetch";
import { loadSiteConfig } from "./siteConfig.js";

const site = loadSiteConfig();
// INDIEKIT_DATA_URL: Indiekit's address as the build sees it, when it is not the public one.
const base = process.env.INDIEKIT_DATA_URL || site.indiekit || site.url;

// Whether a request got no answer, for the pages that have nothing to show
// (setupHelp.js). A refusal is an answer: a plugin gives one before its settings.
export const connection = { failed: false };

// With a duration, a failed fetch falls back to the last copy; "1s" still asks every build.
export async function read(path, type, retry = true) {
	// EXTRAS_FIXTURE: a directory with the answers of the plugins, for the demo. As a
	// data: address it goes through the same parser. A missing file fails the build.
	if (process.env.EXTRAS_FIXTURE) {
		const [name] = path.split("?");
		const file = `${process.env.EXTRAS_FIXTURE}/${/\.\w+$/.test(name) ? name : `${name}.json`}`;
		return Fetch(`data:,${encodeURIComponent(readFileSync(file, "utf8"))}`, { type, dryRun: true });
	}
	try {
		return await Fetch(`${base}/${path}`, { type, duration: "1s", fetchOptions: { signal: AbortSignal.timeout(30_000) } });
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
