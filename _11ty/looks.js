// A look is a stylesheet (content/_css/sass/looks/_<name>.scss, plus its
// _<name>-defer.scss and _<name>-card.scss) and the defaults below. Templates never ask which look is
// active: the HTML is the same for all of them.

// Shared by every look.
const SHARED = {
	schemeToggle: true,
	shape: "sharp",
	measure: "38em",
	signature: { anchors: true },
};

export const LOOKS = {
	blocks: {
		theme: {
			primary: "#5a2be2",
			secondary: "#ffb31a",
			surface: "#8d80b8",
			scheme: "auto",
			// The generic fallbacks are appended in _tokens.scss.
			fonts: { heading: "Gabarito", body: "Figtree", mono: "Consolas, Monaco" },
			rail: { side: "end", width: "17rem" },
		},
		// Folders of /fonts to publish, and the file to preload while the
		// configured font lists still name the family.
		fonts: [
			{ family: "Gabarito", dir: "gabarito", preload: "gabarito-latin.woff2" },
			{ family: "Figtree", dir: "figtree", preload: "figtree-latin.woff2" },
		],
	},
	daybook: {
		theme: {
			primary: "#1b3a8f",
			secondary: "#ffdf70",
			surface: "#8a94ad",
			scheme: "auto",
			fonts: { heading: "Newsreader, Georgia, serif", body: "Newsreader, Georgia, serif", mono: "Consolas, Monaco" },
			rail: { side: "start", width: "16.5rem" },
			measure: "32em",
		},
		fonts: [
			{ family: "Newsreader", dir: "newsreader", preload: "newsreader-latin.woff2" },
			{ family: "Instrument Sans", dir: "instrument-sans", preload: "instrument-sans-latin.woff2" },
		],
	},
	front: {
		theme: {
			primary: "#ff6a45",
			secondary: "#e9dfd2",
			surface: "#91857a",
			scheme: "dark",
			fonts: { heading: "Archivo", body: "Source Serif 4, Georgia, serif", mono: "Consolas, Monaco" },
			rail: { side: "end", width: "17.5rem" },
		},
		fonts: [
			{ family: "Archivo", dir: "archivo", preload: "archivo-latin.woff2" },
			{ family: "Source Serif 4", dir: "source-serif-4", preload: "source-serif-4-latin.woff2" },
			{ family: "Source Sans 3", dir: "source-sans-3", preload: "source-sans-3-latin.woff2" },
		],
	},
};

export const DEFAULT_LOOK = "blocks";

export function themeDefaults(look) {
	return { look, ...SHARED, ...LOOKS[look].theme };
}
