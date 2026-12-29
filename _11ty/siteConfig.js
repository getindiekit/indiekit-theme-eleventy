import { readFileSync } from "node:fs";
import { DEFAULT_PAGES, EXTRA_PAGES, POST_EXTRAS } from "./sitePages.js";
import { DEFAULT_LOOK, LOOKS, themeDefaults } from "./looks.js";

/**
 * Site configuration, with an optional overlay.
 *
 * `_data/site.json` is the neutral default and stays the source of truth. When
 * SITE_FIXTURE names a JSON file, its values are deep-merged over that default.
 *
 * WHY: the theme ships neutral, so everything identity-shaped — the h-card, the
 * rel=me links, the feed author — renders as nothing on a fresh checkout. That
 * is correct, and it also makes those parts impossible to preview, review or
 * restyle. `npm run demo` supplies a fixture so the populated state can be seen
 * without editing a tracked file, which is the same reason the webmention demo
 * fixture exists.
 *
 * Six modules read site config (eleventy.config.js, _data/eleventyComputed.js,
 * _data/speedlify.js, _data/webmentions.js, _11ty/imagePlugin.js,
 * _11ty/webmentionsPlugin.js). They all go through here so the overlay cannot
 * apply to some of them and not others — a half-overlaid build would render an
 * h-card for one identity and a feed author for another.
 *
 * Templates receive it through _data/eleventyComputed.js's computed `site`:
 * computed data is the only tier that outranks a `_data/*` global, so replacing
 * `site` there is what makes the overlay visible to markup at all.
 */

/** Deep-merge plain objects; arrays and scalars are replaced wholesale. */
function merge(base, overlay) {
	const out = { ...base };
	for (const [key, value] of Object.entries(overlay)) {
		const isPlainObject = (v) =>
			v !== null && typeof v === "object" && !Array.isArray(v);
		out[key] =
			isPlainObject(value) && isPlainObject(base[key])
				? merge(base[key], value)
				: value;
	}
	return out;
}

const HEX = /^#[0-9a-f]{6}$/i;
// A plain length, or a clamp()/min()/max()/calc() expression — matches the
// README's "a CSS length (rem, em, px, ch, vw, vh, %) or a clamp/min/max/calc
// expression". The bare-argument branch deliberately excludes `;`/`}` so a
// malformed expression can't smuggle extra declarations into the emitted
// :root block the way an unescaped font name once could.
const LENGTH = /^(0|\d+(\.\d+)?(rem|em|px|ch|vw|vh|svw|dvw|%)|(clamp|min|max|calc)\([^;}]+\))$/;

function fail(key, reason, source) {
	throw new Error(`${source ?? "site.json"} theme.${key}: ${reason}`);
}

// Same shape as fail(), for a top-level config key rather than a theme.* one
// — the message must read "site.json indiekit:", not "site.json theme.indiekit:".
function failTopLevel(key, reason, source) {
	throw new Error(`${source ?? "site.json"} ${key}: ${reason}`);
}

const SERVER_URL = /^https?:\/\/[^\s/]+$/;

function validateLook(look) {
	if (!Object.hasOwn(LOOKS, look)) fail("look", `expected one of ${Object.keys(LOOKS).join(", ")}, got ${JSON.stringify(look)}`);
}

// Fail the build, name the key. The audience edits JSON and never CSS, so a
// silent fallback would hide the one mistake they can actually fix.
// `sources` names, per key, the environment variable a value actually came
// from (INDIEKIT_COLOR_PRIMARY etc.) — set by loadSiteConfig — so the error
// points at the place a deployer would actually go fix it rather than always
// blaming site.json even when site.json was never involved.
export function validateTheme(theme, sources = {}) {
	validateLook(theme.look);
	const defaults = themeDefaults(theme.look);
	for (const key of ["spectrum", "leader"]) {
		if (key in (theme.signature || {})) fail(`signature.${key}`, "no longer exists, no look uses it; delete it");
	}
	for (const key of ["primary", "secondary", "surface"]) {
		if (!HEX.test(theme[key])) fail(key, `expected a six-digit hex colour like #9435f4, got ${JSON.stringify(theme[key])}`, sources[key]);
	}
	if (!["light", "dark", "auto"].includes(theme.scheme)) fail("scheme", `expected light, dark or auto, got ${JSON.stringify(theme.scheme)}`);
	if (typeof theme.schemeToggle !== "boolean") fail("schemeToggle", `expected true or false, got ${JSON.stringify(theme.schemeToggle)}`);
	for (const key of ["heading", "body", "mono"]) {
		const value = theme.fonts?.[key];
		if (typeof value !== "string" || value.trim() === "" || /[;}]|\/\*|\*\//.test(value)) {
			fail(`fonts.${key}`, `expected a font-family list without ; or } or /* or */, got ${JSON.stringify(value)}`);
		}
	}
	if (!["sharp", "rounded"].includes(theme.shape)) fail("shape", `expected sharp or rounded, got ${JSON.stringify(theme.shape)}`);
	if (!["start", "end"].includes(theme.rail?.side)) fail("rail.side", `expected start or end, got ${JSON.stringify(theme.rail?.side)}`);
	if (!LENGTH.test(theme.rail?.width)) fail("rail.width", `expected a CSS length like 14rem or clamp(28em, 60vw, 40em), got ${JSON.stringify(theme.rail?.width)}`);
	if (!LENGTH.test(theme.measure)) fail("measure", `expected a CSS length like 14rem or clamp(28em, 60vw, 40em), got ${JSON.stringify(theme.measure)}`);
	if (typeof theme.signature?.anchors !== "boolean") fail("signature.anchors", `expected true or false, got ${JSON.stringify(theme.signature?.anchors)}`);

	// Unknown keys are typos otherwise silently ignored — a misspelled
	// `theme.raill` would just fall back to the default rail with no warning.
	for (const key of Object.keys(theme)) {
		if (!(key in defaults)) fail(key, `unknown key; valid keys are ${Object.keys(defaults).join(", ")}`);
	}
	for (const key of Object.keys(theme.fonts || {})) {
		if (!(key in defaults.fonts)) fail(`fonts.${key}`, `unknown key; valid keys are ${Object.keys(defaults.fonts).join(", ")}`);
	}
	for (const key of Object.keys(theme.rail || {})) {
		if (!(key in defaults.rail)) fail(`rail.${key}`, `unknown key; valid keys are ${Object.keys(defaults.rail).join(", ")}`);
	}
	for (const key of Object.keys(theme.signature || {})) {
		if (!(key in defaults.signature)) fail(`signature.${key}`, `unknown key; valid keys are ${Object.keys(defaults.signature).join(", ")}`);
	}

	return theme;
}

let cached;

export function loadSiteConfig() {
	if (cached) {
		return cached;
	}
	const base = JSON.parse(
		readFileSync(new URL("../_data/site.json", import.meta.url), "utf8"),
	);
	// SITE_FIXTURE may name several files, comma-separated, merged left to right.
	// That is what lets the demo scripts stack the sample identity with a theme
	// variant (see package.json's demo:serve:* scripts) without duplicating the
	// identity block into every variant fixture.
	let config = base;
	for (const fixture of (process.env.SITE_FIXTURE || "").split(",").map((f) => f.trim()).filter(Boolean)) {
		config = merge(config, JSON.parse(readFileSync(fixture, "utf8")));
	}

	// Colour inputs may also come from the environment, which is how an Indiekit
	// deployment sets them without editing a tracked file. Same precedence as
	// everything else here: the JSON file is the source, the environment
	// overlays it. Only these two are read — every other token is derived, so
	// there is nothing else to override.
	const envColors = {
		primary: "INDIEKIT_COLOR_PRIMARY",
		secondary: "INDIEKIT_COLOR_SECONDARY",
		surface: "INDIEKIT_COLOR_SURFACE",
	};
	// Which env var (if any) actually supplied each colour, so a validation
	// error can name it instead of always blaming site.json.
	const sources = {};
	for (const [key, envVarName] of Object.entries(envColors)) {
		const value = process.env[envVarName];
		if (value) {
			config = merge(config, { theme: { [key]: value } });
			sources[key] = envVarName;
		}
	}

	// The Indiekit server URL may likewise come from the environment — same
	// file-first, env-on-top precedence as the colours above.
	let indiekitSource;
	if (process.env.INDIEKIT_URL) {
		config = merge(config, { indiekit: process.env.INDIEKIT_URL });
		indiekitSource = "INDIEKIT_URL";
	}

	// Last wins: the look's defaults, site.json, the environment.
	const look = config.theme?.look ?? DEFAULT_LOOK;
	validateLook(look);
	config = merge(config, { theme: merge(themeDefaults(look), config.theme || {}) });
	validateTheme(config.theme, sources);

	if (config.indiekit && !SERVER_URL.test(config.indiekit)) {
		failTopLevel(
			"indiekit",
			`expected the Indiekit server URL without a path or trailing slash, like https://indiekit.example.com, got ${JSON.stringify(config.indiekit)}`,
			indiekitSource,
		);
	}

	// The owner's address is the site itself unless they name another.
	if (config.author?.name && !config.author.url && config.url) {
		config = merge(config, { author: { url: new URL("/", config.url).href } });
	}

	// A BCP 47 tag: <html lang>, both feeds and the month names in dates.
	config = merge(config, { locale: config.locale ?? "en" });
	try {
		new Intl.Locale(config.locale);
	} catch {
		failTopLevel("locale", `expected a language tag like en, fr or pt-BR, got ${JSON.stringify(config.locale)}`);
	}

	// The menu: a list of page paths, in order. Paths are normalised to /slug/ so
	// "/about" and "/about/" mean the same page. Left out, the menu has the default
	// pages; whether each path is a real page is checked in _data/navigation.js.
	if (config.navigation !== undefined) {
		const { navigation } = config;
		if (!Array.isArray(navigation) || !navigation.every((p) => typeof p === "string" && p.trim())) {
			failTopLevel("navigation", `expected a list of paths like ["/about/", "/now/"], got ${JSON.stringify(navigation)}`);
		}
		config = merge(config, { navigation: navigation.map((p) => `/${p.trim().replace(/^\/+|\/+$/g, "")}/`) });
	}

	config = merge(config, { defaultPages: config.defaultPages ?? Object.keys(DEFAULT_PAGES), extras: config.extras ?? [] });
	for (const [key, pages] of [["defaultPages", Object.keys(DEFAULT_PAGES)], ["extras", [...Object.keys(EXTRA_PAGES), ...POST_EXTRAS]]]) {
		if (!Array.isArray(config[key]) || !config[key].every((slug) => pages.includes(slug))) {
			failTopLevel(key, `expected a list with any of ${pages.map((slug) => `"${slug}"`).join(", ")}, got ${JSON.stringify(config[key])}`);
		}
	}
	// `extras` are the ones with a page from here on.
	config = merge(config, { comments: config.extras.includes("comments"), extras: config.extras.filter((name) => EXTRA_PAGES[name]) });

	// Only cache once validation has passed, so a throw here does not poison a
	// later call — with `cached` set before validating, a second
	// loadSiteConfig() after a failed build would return the invalid config
	// instead of re-validating and throwing again.
	cached = config;
	return cached;
}

export default loadSiteConfig;
