// Music played, collected by @rmdes/indiekit-endpoint-funkwhale and -lastfm.
import { read, readable, webUrl } from "../_11ty/indiekitData.js";
import { loadSiteConfig } from "../_11ty/siteConfig.js";
import { sitePages } from "../_11ty/sitePages.js";

const site = loadSiteConfig();
const count = (number) => (number ?? 0).toLocaleString(site.locale);

const SOURCES = { funkwhale: "listenings", lastfm: "scrobbles" };
// What Last.fm sends for an album without a cover: a grey star.
const cover = async (url) => (webUrl(url) && !url.includes("2a96cbd8b46e442fc41c2b86b821562f") ? readable(url) : undefined);

// Funkwhale can pass plays on to Last.fm: one track at nearly the same time in
// both is one play. Twice in the same service is two.
const TEN_MINUTES = 6e5;
const isSamePlay = (a, b) =>
	a.source !== b.source && a.key === b.key && Math.abs(a.date - b.date) < TEN_MINUTES;

export default async function () {
	if (!sitePages(site).defaults.has("/listening/")) return {};

	const sources = site.extras.filter((name) => SOURCES[name]);
	const [plays, stats] = await Promise.all([
		Promise.all(sources.map(async (source) =>
			((await read(`${source}/api/${SOURCES[source]}?limit=20`, "json"))[SOURCES[source]] ?? []).map((item) => ({
				...item, source, date: new Date(item.listenedAt ?? item.scrobbledAt), key: `${item.track} ${item.artist}`.toLowerCase(),
			})))),
		Promise.all(sources.map((source) => read(`${source}/api/stats`, "json"))),
	]);

	const recent = plays.flat()
		.filter(({ date }) => !Number.isNaN(date.valueOf()))
		.filter((play, index, all) => !all.slice(0, index).some((other) => isSamePlay(other, play)))
		.sort((a, b) => b.date - a.date)
		.slice(0, 20);

	// From one service only: adding them up would count what is in both twice.
	const { summary = {}, topAlbums = {}, topArtists = {} } = stats.find(({ summary }) => summary?.all?.totalPlays > 0) ?? {};
	const period = summary.month?.totalPlays > 0 ? "month" : "all";
	const artists = (topArtists[period] ?? []).slice(0, 5);

	return {
		recent: await Promise.all(recent.map(async (item) => ({
			track: item.track, artist: item.artist, album: item.album, date: item.date, url: webUrl(item.trackUrl), cover: await cover(item.coverUrl),
		}))),
		heading: period === "month" ? "of the last 30 days" : "of all time",
		within: period === "month" ? "in the last 30 days" : "in all",
		totals: { plays: count(summary[period]?.totalPlays), artists: count(summary[period]?.uniqueArtists) },
		albums: await Promise.all((topAlbums[period] ?? []).filter(({ title }) => title).slice(0, 6).map(async (album) => ({
			title: album.title, artist: album.artist, plays: count(album.playCount), cover: await cover(album.coverUrl),
		}))),
		artists: artists.map(({ name, playCount }) => ({ name, plays: count(playCount), percent: Math.round((100 * playCount) / artists[0].playCount) })),
	};
}
