// MOCKUP DATA
const v = (id, title, image, published, duration, views) => ({ id, title, url: "https://www.youtube.com/watch?v=" + id, image, published, duration, views });
const m = "http://127.0.0.1:4730/";
export default {
	name: "Ada Explains", url: "https://www.youtube.com/@ada", description: "Short films about looms, engines and the people who keep them running.", subscribers: "18,420", count: "64",
	live: { isLive: false, title: "Threading a loom, start to finish", url: "https://www.youtube.com/watch?v=live", start: "2026-12-30T18:00:00Z" },
	videos: [
		v("a", "How a loom remembers a pattern", m + "camera.jpg", "2026-12-26T17:00:00Z", "14:32", "12,804"),
		v("b", "Writing the first program, one card at a time", m + "canal.jpg", "2026-12-12T17:00:00Z", "22:10", "48,115"),
		v("c", "Why I annotate everything, including letters I never meant to send", m + "clock.jpg", "2026-11-28T17:00:00Z", "8:04", "6,230"),
		v("d", "A long walk to see an engine that was never finished", m + "hills.jpg", "2026-11-14T17:00:00Z", "1:02:45", "9,871"),
		v("e", "Questions from the post", m + "letters.jpg", "2026-10-31T17:00:00Z", "11:58", "4,402"),
	],
};
