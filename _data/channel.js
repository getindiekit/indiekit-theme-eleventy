// The owner's YouTube channel, collected by @rmdes/indiekit-endpoint-youtube.
import { read, readable, webUrl } from "../_11ty/indiekitData.js";
import { loadSiteConfig } from "../_11ty/siteConfig.js";
import { sitePages } from "../_11ty/sitePages.js";

const site = loadSiteConfig();
const count = (number) => (number ?? 0).toLocaleString(site.locale);

export default async function () {
	if (!sitePages(site).defaults.has("/channel/")) return {};

	const [{ channel, channels = channel ? [channel] : [] }, live, { videos = [] }] = await Promise.all(
		["channel", "live", "videos?limit=20"].map((path) => read(`youtube/api/${path}`, "json")),
	);
	return {
		channels: channels.map(({ id, title, description, subscriberCount, videoCount }) => ({
			title, description, url: `https://www.youtube.com/channel/${id}`, subscribers: count(subscriberCount), videos: count(videoCount),
		})),
		live: (live.isLive || live.isUpcoming) && { ...live.stream, isLive: live.isLive, start: live.stream.scheduledStart },
		// The newest is large and the rest go two by two: nine leaves none alone.
		videos: await Promise.all(videos
			.filter(({ isLive, isUpcoming }) => !isLive && !isUpcoming)
			.slice(0, 9)
			.map(async (video) => ({
				title: video.title,
				url: webUrl(video.url),
				published: video.publishedAt,
				duration: video.durationFormatted,
				views: count(video.viewCount),
				image: await readable(webUrl(video.thumbnailHigh ?? video.thumbnail)),
			}))),
	};
}
