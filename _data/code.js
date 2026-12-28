// Projects and work on GitHub, collected by @rmdes/indiekit-endpoint-github.
import { read, webUrl } from "../_11ty/indiekitData.js";
import { loadSiteConfig } from "../_11ty/siteConfig.js";
import { sitePages } from "../_11ty/sitePages.js";

export default async function () {
	if (!sitePages(loadSiteConfig()).defaults.has("/code/")) return {};

	const [{ featured = [] }, { repos = [] }, { commits = [] }, { contributions = [] }] = await Promise.all(
		["featured", "repos", "commits", "contributions"].map((name) => read(`github/api/${name}`, "json")),
	);
	return {
		projects: featured.length > 0
			? featured.map((repo) => ({ ...repo, url: webUrl(repo.url), updated: repo.pushedAt }))
			: repos.map((repo) => ({ ...repo, url: webUrl(repo.html_url), stars: repo.stargazers_count, updated: repo.updated_at })),
		activity: [
			...commits.map((commit) => ({ ...commit, kind: "commit", title: commit.message, ref: commit.sha })),
			...contributions.map((item) => ({ ...item, kind: item.type, ref: `#${item.number}` })),
		]
			.map((item) => ({ ...item, url: webUrl(item.url), date: new Date(item.date) }))
			.filter(({ date }) => !Number.isNaN(date.valueOf()))
			.sort((a, b) => b.date - a.date),
	};
}
