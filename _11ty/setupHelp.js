// What to do about a page of EXTRA_PAGES that has nothing to show yet.
import { connection, ownData } from "./indiekitData.js";
import { EXTRA_PAGES } from "./sitePages.js";

const guide = (name) => `https://github.com/rmdes/indiekit-endpoint-${name}#configuration`;

// By plugin: its name, what fills the page, the address in Indiekit, and either what to do
// there or the settings Indiekit needs from its environment.
export const SETUP_HELP = {
	blogroll: { label: "Blogroll", shows: "the blogs you follow and their latest posts", path: "/blogrollapi", todo: "Add the blogs you follow" },
	cv: { label: "CV", shows: "your CV, ready to print", path: "/cv", todo: "Write your CV", sample: "This is the life of Ada Lovelace." },
	conversations: {
		label: "Interactions",
		shows: "the replies, likes and reposts you receive from other sites",
		path: "/conversations",
		settings: ["WEBMENTION_IO_TOKEN", "MASTODON_URL", "MASTODON_USER", "MASTODON_ACCESS_TOKEN", "BLUESKY_HANDLE", "BLUESKY_PASSWORD"],
		note: "One service is enough: Webmention.io, Mastodon or Bluesky. The page fills when someone responds to a post.",
		guide: guide("conversations"),
	},
	funkwhale: {
		label: "Funkwhale",
		shows: "the music you play on Funkwhale", path: "/funkwhale",
		settings: ["FUNKWHALE_INSTANCE", "FUNKWHALE_USERNAME", "FUNKWHALE_TOKEN"], guide: guide("funkwhale"),
	},
	github: {
		label: "GitHub",
		shows: "your projects and latest work on GitHub", path: "/github",
		settings: ["GITHUB_USERNAME"], guide: guide("github"),
	},
	lastfm: {
		label: "Last.fm",
		shows: "the music you play, from Last.fm", path: "/lastfm",
		settings: ["LASTFM_USERNAME", "LASTFM_API_KEY"],
		note: "Last.fm gives your plays only to accounts with a paid Pro subscription.", guide: guide("lastfm"),
	},
	podroll: { label: "Podroll", shows: "the podcasts you follow and their latest episodes", path: "/podrollapi", todo: "Give it the podcasts you follow, such as the OPML file your podcast app exports" },
	rss: { label: "News", shows: "the latest from the feeds you follow", path: "/rssapi", todo: "Add the feeds you follow" },
	youtube: {
		label: "YouTube",
		shows: "your YouTube channel and latest videos", path: "/youtube",
		settings: ["YOUTUBE_API_KEY", "YOUTUBE_CHANNEL_HANDLE"], note: "The API key is free.", guide: guide("youtube"),
	},
};

const none = (...lists) => lists.every((list) => !list || list.length === 0);
const nothingFollowed = (page) => (data) => !data.followed?.[page]?.count && none(data.followed?.[page]?.items);

// By page, from the data its template shows.
const IS_EMPTY = {
	blogroll: nothingFollowed("blogroll"),
	news: nothingFollowed("news"),
	podroll: nothingFollowed("podroll"),
	channel: ({ channel }) => !channel?.live && none(channel?.channels, channel?.videos),
	code: ({ code }) => none(code?.projects, code?.activity),
	interactions: ({ webmentions }) => !webmentions?.count,
	listening: ({ listening }) => none(listening?.recent, listening?.artists),
	resume: ({ cv }) => none(cv?.experience, cv?.projects, cv?.skills, cv?.education, cv?.languages, cv?.interests),
};

/**
 * @param {string} page - Slug of a page of EXTRA_PAGES
 * @returns {object|undefined} What the demo says above sample data
 */
export function sampleData(page) {
	const names = Object.keys(EXTRA_PAGES).filter((name) => EXTRA_PAGES[name].slug === page);
	if (!process.env.EXTRAS_FIXTURE || names.length === 0 || ownData.has(page)) return;
	return { names, shows: SETUP_HELP[names[0]].shows, about: SETUP_HELP[names[0]].sample };
}

/**
 * @param {object} data - Data of the page
 * @param {object} site - Site configuration
 * @returns {object|undefined} What the page has to say, when it has nothing to show
 */
export function setupHelp(data, site) {
	if (!IS_EMPTY[data.defaultPage]?.(data)) return;
	return {
		unreachable: connection.failed,
		address: site.indiekit || site.url,
		plugins: site.extras.filter((name) => EXTRA_PAGES[name].slug === data.defaultPage).map((name) => ({ name, ...SETUP_HELP[name] })),
	};
}
