// MOCKUP DATA
const d = (s) => ({ published: s, date: new Date(s) });
const entry = (kind, title, repo, ref, s) => ({ kind, title, repo, ref, url: "https://example.com/", ...d(s) });
export default {
	projects: [
		{ name: "note-g", url: "https://example.com/", description: "Bernoulli numbers on the Analytical Engine, one card at a time.", language: "Cards", stars: 1842, updated: "2026-12-27T16:20:00Z", commits: [] },
		{ name: "loom", url: "https://example.com/", description: "Turns a drawing into punched cards for a Jacquard loom.", language: "JavaScript", stars: 64, updated: "2026-12-26T09:12:00Z" },
		{ name: "tables", url: "https://example.com/", description: "Logarithms you can trust. Checked twice.", language: "Python", stars: 12, updated: "2026-12-11T09:12:00Z" },
		{ name: "flyology", url: "https://example.com/", description: "", language: "", stars: 1, updated: "2025-03-01T09:12:00Z" },
	],
	activity: [
		entry("commit", "Carry the one in the seventh variable", "ada/note-g", "a93f1c2", "2026-12-27T16:20:00Z"),
		entry("commit", "Name every variable card in the table of operations", "ada/note-g", "77b02de", "2026-12-27T14:02:00Z"),
		entry("pr", "Explain what the store is for, before the mill", "society/engine-docs", "#118", "2026-12-27T10:40:00Z"),
		entry("commit", "Read drawings wider than 400 threads", "ada/loom", "0c4be11", "2026-12-26T09:12:00Z"),
		entry("issue", "Cards jam when the pattern repeats an odd number of times", "society/jacquard", "#42", "2026-12-24T18:30:00Z"),
		entry("commit", "Round the last digit, not the one before it", "ada/tables", "e51aa07", "2026-12-24T08:05:00Z"),
	],
};
