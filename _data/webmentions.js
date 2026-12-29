import { DateTime } from "luxon";
import Fetch from "@11ty/eleventy-fetch";

import { read } from "../_11ty/indiekitData.js";
import { loadSiteConfig } from "../_11ty/siteConfig.js";

const siteData = loadSiteConfig();
import getBaseUrl from "../_includes/getBaseUrl.js";
import getHostname from "../_includes/getHostname.js";

// Configuration Parameters
// site.json has no `domain` key (its keys are name/url/author/speedlify) —
// derive it from `url` instead of adding a second key that could drift out
// of sync with it.
const domain = getHostname(siteData.url);
const API_ORIGIN = 'https://webmention.io/api/mentions.jf2';
const TOKEN = process.env.WEBMENTION_IO_TOKEN;
// process.env.ELEVENTY_RUN_MODE is not a guess: Eleventy's own CoreMinimal.js
// (initializeConfig -> initializeEnvironmentVariables -> EnvironmentVars.cjs's
// setEnvValue("RUN_MODE", ...)) sets this exact var from its internal runMode
// ("build"/"watch"/"serve") before any _data/*.js file is imported — verified
// by reading that source and, separately, by probing it live: a data file
// printed this var's value from inside a real `--serve`-style build
// (`new Eleventy(input, output, { runMode: "serve" })`) and from a real CLI
// build with no flags, and both matched exactly.
const CACHE_DURATION = process.env.ELEVENTY_RUN_MODE === "serve" ? "30d" : "2h";

async function getWebmentionPage(pageNumber = 0) {
	// https://github.com/aaronpk/webmention.io#api
	// TODO move to use since_id instead of since date
	let url = `${API_ORIGIN}?domain=${domain}&token=${TOKEN}&per-page=9999&page=${pageNumber}`;
	// if (since) {
	// 	url += `&since=${since}`;
	// }

	return Fetch(url, {
		type: "json",
		duration: CACHE_DURATION,
	});
}

async function fetchWebmentions() {
	if (!domain || domain === 'myurl.com') {
		// If we dont have a domain name, abort
		console.warn(
			'[indiekit-theme-eleventy-reference] unable to fetch webmentions: no domain specified in metadata.'
		);
		return [];
	}
	if (!TOKEN) {
		// If we dont have a domain access token, abort
		console.warn(
			'[indiekit-theme-eleventy-reference] unable to fetch webmentions: no access token specified in environment.'
		);
		return [];
	}

	let results = [];
	let keepFetching = true;
	let page = 0;
	while(keepFetching) {
		let feed = await getWebmentionPage(page);
		let resultCount = feed?.children?.length || 0;
		results.push(...feed?.children || []);

		if(resultCount === 0 || resultCount < 9999) {
			keepFetching = false;
			break;
		}
		page++;
	}

	if(process.env.ELEVENTY_RUN_MODE === "build") {
		console.log( `[indiekit-theme-eleventy-reference] Found ${results.length} total webmentions.` );
	}

	return results;
}

// Named (not anonymous) solely so CACHE_DURATION can be attached below as a
// property of the exported function, rather than as a second named export —
// Eleventy's data-file loader (Util/Require.js's dynamicImportAbsolutePath)
// only unwraps a module straight to its default export when `default` is
// the module's ONLY key; a second top-level export makes it hand the whole
// `{ default, CACHE_DURATION }` namespace to the template as this file's
// global data instead of calling the function, silently breaking every page
// (verified: this is exactly what happened when CACHE_DURATION was first
// tried as `export const`).
export default async function getWebmentionsData({ eleventy }) {
	// A build with no token — CI, a fresh clone, an offline machine — must
	// still produce pages, and must never touch the network. Both offline
	// paths below skip fetchWebmentions() (and therefore the network fetch)
	// entirely, and feed the same raw webmention.io "children" shape into the
	// grouping/dedup/sort logic below, so every path returns the identical
	// { count, mentions } shape the webmentionsForUrl filter expects.
	let webmentionsResults;
	if (process.env.WEBMENTIONS_FIXTURE) {
		const { readFileSync } = await import("node:fs");
		let fixture = JSON.parse(readFileSync(process.env.WEBMENTIONS_FIXTURE, "utf8"));
		webmentionsResults = fixture.children || [];
	} else if (siteData.extras.includes("conversations")) {
		// Everything in one place, webmentions included, each once and moderated.
		webmentionsResults = (await read("conversations/api/responses?per-page=10000", "json")).children || [];
	} else if (!TOKEN) {
		webmentionsResults = [];
	} else {
		// With no cached copy to fall back on, an outage must not stop the site from
		// publishing. Only the message: the full error holds the URL, with the token.
		webmentionsResults = await fetchWebmentions().catch((e) => {
			console.warn("[indiekit-theme-eleventy-reference] Unable to fetch webmentions:", e.message);
			return [];
		});
	}

	let mentions = {};
	// The owner's replies, by the address of the response they answer.
	let answers = {};
	for(let webmention of webmentionsResults) {
		if(webmention.parent_url) {
			(answers[webmention.parent_url] ??= []).unshift(webmention);
			continue;
		}
		let url = getBaseUrl(webmention["wm-target"]);
		if(!mentions[url]) {
			mentions[url] = [];
		}

		mentions[url].push(webmention);
	}

	let totalCount = 0;
	for(let url in mentions) {
		// De-dupe by wm-id (replaces lodash.uniqBy — lodash isn’t a dependency
		// of this theme). Map preserves first-seen key order like uniqBy, but
		// unlike uniqBy it keeps the LAST value seen for a repeated key, not
		// the first. Kept deliberately: a later duplicate in the feed is a
		// more current copy of that webmention, so preferring it over the
		// first-seen one is the more correct behaviour here.
		mentions[url] = [...new Map(mentions[url].map(entry => [entry["wm-id"], entry])).values()];

		totalCount += mentions[url].length;
		mentions[url].sort((a, b) => {
			return DateTime.fromISO(b.published || b["wm-received"], { zone: "utc" }).toJSDate().getTime() - DateTime.fromISO(a.published || a["wm-received"], { zone: "utc" }).toJSDate().getTime();
		});
	}

	// IF YOU’RE WANTING TO FILTER A HOST OUT OF BEING LISTED IN WEBMENTIONS
	// DO THIS IN eleventy.config.js -> webmentionsForUrl filter
	return {
		count: totalCount,
		mentions,
		answers,
	};
}

// test/build.mjs reads this off the default export (not a separate named
// export — see the comment above the function for why) to assert the real
// computed value against real builds in both run modes, not just scan
// source text for the string "ELEVENTY_RUN_MODE".
getWebmentionsData.CACHE_DURATION = CACHE_DURATION;
