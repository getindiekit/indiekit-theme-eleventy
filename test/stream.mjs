import { strict as assert } from "node:assert";
import { groupByDay, latestPerType, postActivity, profileLink, topTags } from "../_11ty/streamPlugin.js";
import { latestReplies } from "../_11ty/webmentionsPlugin.js";

let failed = 0;
let total = 0;
const check = (name, fn) => {
	total++;
	try {
		fn();
		console.log(`ok   ${name}`);
	} catch (error) {
		failed++;
		console.log(`FAIL ${name} — ${error.message}`);
	}
};

const post = (date, postType = "note", data = {}) => ({
	url: `/${postType}s/${date}/`,
	date: new Date(date),
	data: { postType, ...data },
});
const brussels = { zone: "Europe/Brussels", locale: "en" };

check("days follow the site's time zone, not UTC", () => {
	const days = groupByDay([post("2026-12-24T09:00:00Z"), post("2026-12-23T23:30:00Z"), post("2026-12-23T12:00:00Z")], brussels);
	assert.deepEqual(days.map((d) => [d.iso, d.posts.length]), [["2026-12-24", 2], ["2026-12-23", 1]]);
	assert.equal(days[0].weekday, "Thursday");
});

check("no posts make no days", () => assert.deepEqual(groupByDay([], brussels), []));

check("activity has the last twelve months, empty ones included", () => {
	const now = new Date("2026-12-24T12:00:00Z");
	const { months, recent, total } = postActivity([post("2024-01-01T00:00:00Z"), post("2026-03-31T22:30:00Z"), post("2026-12-01T10:00:00Z")], { ...brussels, now });
	assert.equal(months.length, 12);
	assert.equal(months[0].name, "January 2026");
	assert.equal(months.at(-1).name, "December 2026");
	// 22:30 UTC on 31 March is already April in Brussels.
	assert.deepEqual(months.map((m) => m.count), [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1]);
	assert.equal(recent, 2);
	assert.equal(total, 3);
});

check("types are ordered by use, six at most", () => {
	const types = ["note", "note", "photo", "article", "jam", "like", "reply", "event"];
	const result = postActivity(types.map((t, i) => post(`2026-12-0${i + 1}T10:00:00Z`, t)), { ...brussels, now: new Date("2026-12-24") }).types;
	assert.equal(result.length, 6);
	assert.deepEqual([result[0].segment, result[0].count], ["notes", 2]);
});

check("the newest post of each asked-for type, newest first", () => {
	const posts = [post("2026-01-01", "photo"), post("2026-01-02"), post("2026-01-03"), post("2026-01-04", "like")];
	assert.deepEqual(latestPerType(posts, "note,photo,article").map((p) => p.url), ["/notes/2026-01-03/", "/photos/2026-01-01/"]);
});

check("top tags count recent posts only, one per slug", () => {
	const now = new Date("2026-12-24");
	const posts = [
		post("2026-01-01", "note", { category: ["old", "old2"] }),
		post("2026-12-01", "note", { category: ["Web", "tea"] }),
		post("2026-12-02", "note", { category: ["web"] }),
	];
	assert.deepEqual(topTags(posts, 5, 90, { slug: (s) => s.toLowerCase(), now }).map((t) => [t.name, t.count]), [["Web", 2], ["tea", 1]]);
});

check("a profile link has an icon only for a site it knows", () => {
	assert.deepEqual(profileLink("https://www.github.com/ada"), { url: "https://www.github.com/ada", label: "GitHub", icon: "fab:github" });
	assert.deepEqual(profileLink("https://example.social/@ada"), { url: "https://example.social/@ada", label: "example.social", icon: "fab:mastodon" });
	assert.deepEqual(profileLink("https://ada.example/"), { url: "https://ada.example/", label: "ada.example", icon: "fas:link" });
	assert.equal(profileLink("not a url").label, "not a url");
});

check("latest replies: newest first, replies only, blocked and wordless ones left out", () => {
	const mention = (id, published, extra = {}) => ({
		"wm-id": id, "wm-property": "in-reply-to", "wm-target": "http://localhost:8080/notes/a/",
		published, url: `https://x.example/${id}`, content: { text: "Hello" }, ...extra,
	});
	const mentions = { "/a": [mention(1, "2026-01-01"), mention(2, "2026-03-01"), mention(3, "2026-04-01", { "wm-property": "like-of" })],
		"/b": [mention(4, "2026-02-01"), mention(5, "2026-05-01", { content: undefined }), mention(6, "2026-06-01", { url: "https://spam.example/6" })] };
	assert.deepEqual(latestReplies({ mentions }, 2, ["https://spam.example"]).map((m) => m["wm-id"]), [2, 4]);
	assert.deepEqual(latestReplies({ mentions: {} }, 3), []);
});

console.log(`\n${total - failed}/${total} stream checks passed`);
if (failed) process.exit(1);
